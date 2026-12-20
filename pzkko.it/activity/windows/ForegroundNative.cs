using System;
using System.Runtime.InteropServices;
using System.Text;

public static class ForegroundNative
{
    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    [DllImport("user32.dll")]
    public static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

    [DllImport("user32.dll")]
    private static extern bool EnumChildWindows(IntPtr hWnd, EnumWindowsProc callback, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetClassName(IntPtr hWnd, StringBuilder className, int maxCount);

    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr hWnd);

    private static string ClassName(IntPtr hWnd)
    {
        var className = new StringBuilder(256);
        GetClassName(hWnd, className, className.Capacity);
        return className.ToString();
    }

    // ApplicationFrameHost owns the frame, while the UWP app owns its CoreWindow.
    // Prefer that window; the visible cross-process child is a fallback for hosts
    // that use a different class name. No window title is read here.
    public static uint FindHostedProcessId(IntPtr hWnd, uint hostProcessId)
    {
        uint visibleCoreProcessId = 0;
        uint hiddenCoreProcessId = 0;
        uint fallbackProcessId = 0;
        EnumWindowsProc callback = delegate(IntPtr child, IntPtr lParam)
        {
            uint processId = 0;
            GetWindowThreadProcessId(child, out processId);
            if (processId == 0 || processId == hostProcessId) return true;

            string className = ClassName(child);
            if (string.Equals(className, "Windows.UI.Core.CoreWindow", StringComparison.OrdinalIgnoreCase))
            {
                if (IsWindowVisible(child))
                {
                    visibleCoreProcessId = processId;
                    return false;
                }
                if (hiddenCoreProcessId == 0) hiddenCoreProcessId = processId;
                return true;
            }

            if (fallbackProcessId == 0 && IsWindowVisible(child) &&
                !className.StartsWith("ApplicationFrame", StringComparison.OrdinalIgnoreCase))
            {
                fallbackProcessId = processId;
            }
            return true;
        };
        EnumChildWindows(hWnd, callback, IntPtr.Zero);
        GC.KeepAlive(callback);

        if (visibleCoreProcessId != 0) return visibleCoreProcessId;
        if (hiddenCoreProcessId != 0) return hiddenCoreProcessId;
        return fallbackProcessId;
    }
}
