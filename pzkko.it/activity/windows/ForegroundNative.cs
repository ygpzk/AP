using System;
using System.Collections.Generic;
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
    private static extern bool EnumWindows(EnumWindowsProc callback, IntPtr lParam);

    [DllImport("user32.dll")]
    private static extern bool EnumChildWindows(IntPtr hWnd, EnumWindowsProc callback, IntPtr lParam);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetClassName(IntPtr hWnd, StringBuilder className, int maxCount);

    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr hWnd);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetWindowTextLength(IntPtr hWnd);

    [DllImport("user32.dll", EntryPoint = "GetWindowLongPtrW")]
    private static extern IntPtr GetWindowLongPtr(IntPtr hWnd, int nIndex);

    [DllImport("dwmapi.dll")]
    private static extern int DwmGetWindowAttribute(IntPtr hwnd, int dwAttribute, out int value, int size);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern uint PrivateExtractIcons(string file, int index, int cx, int cy, IntPtr[] icons, uint[] ids, uint count, uint flags);

    [DllImport("user32.dll")]
    private static extern bool DestroyIcon(IntPtr hIcon);

    private static string ClassName(IntPtr hWnd)
    {
        var className = new StringBuilder(256);
        GetClassName(hWnd, className, className.Capacity);
        return className.ToString();
    }

    private static bool IsShellClass(string className)
    {
        return string.Equals(className, "Progman", StringComparison.OrdinalIgnoreCase)
            || string.Equals(className, "WorkerW", StringComparison.OrdinalIgnoreCase)
            || string.Equals(className, "Shell_TrayWnd", StringComparison.OrdinalIgnoreCase)
            || string.Equals(className, "Shell_SecondaryTrayWnd", StringComparison.OrdinalIgnoreCase)
            || string.Equals(className, "ApplicationManager_DesktopShellWindow", StringComparison.OrdinalIgnoreCase);
    }

    // Visible top-level application windows in Z-order (Alt+Tab order). Only
    // handles are returned; window titles are never read, only their length is
    // checked to skip untitled helper windows.
    public static IntPtr[] VisibleAppWindows()
    {
        var windows = new List<IntPtr>();
        EnumWindowsProc callback = delegate(IntPtr hWnd, IntPtr lParam)
        {
            if (!IsWindowVisible(hWnd)) return true;
            if (GetWindowTextLength(hWnd) <= 0) return true;
            long extendedStyle = GetWindowLongPtr(hWnd, -20).ToInt64();
            if ((extendedStyle & 0x00000080L) != 0) return true;
            int cloaked = 0;
            try
            {
                if (DwmGetWindowAttribute(hWnd, 14, out cloaked, 4) == 0 && cloaked != 0) return true;
            }
            catch { }
            if (IsShellClass(ClassName(hWnd))) return true;
            windows.Add(hWnd);
            return true;
        };
        EnumWindows(callback, IntPtr.Zero);
        GC.KeepAlive(callback);
        return windows.ToArray();
    }

    // Extracts the real application icon at the requested size. The caller
    // must release the returned handle with ReleaseIcon.
    public static IntPtr ExtractIcon(string file, int size)
    {
        if (string.IsNullOrEmpty(file) || size <= 0) return IntPtr.Zero;
        var icons = new IntPtr[1];
        var ids = new uint[1];
        uint count = PrivateExtractIcons(file, 0, size, size, icons, ids, 1, 0);
        return count > 0 ? icons[0] : IntPtr.Zero;
    }

    public static void ReleaseIcon(IntPtr hIcon)
    {
        if (hIcon != IntPtr.Zero) DestroyIcon(hIcon);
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
