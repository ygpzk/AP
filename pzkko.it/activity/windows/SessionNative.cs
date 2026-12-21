using System;
using System.Runtime.InteropServices;

// Dal processo escono solo stati aggregati: nessun tasto, titolo o ID.
public static class SessionNative
{
    [StructLayout(LayoutKind.Sequential)] struct LastInput { public uint size, time; }
    [StructLayout(LayoutKind.Sequential)] struct Rect { public int left, top, right, bottom; }
    [StructLayout(LayoutKind.Sequential)] struct Monitor { public int size; public Rect bounds, work; public uint flags; }
    [DllImport("user32.dll")] static extern bool GetLastInputInfo(ref LastInput input);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern IntPtr GetShellWindow();
    [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr window, uint flags);
    [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr handle, ref Monitor info);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr window, out Rect rect);
    [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr window);

    public static bool? Away()
    {
        LastInput input = new LastInput { size = (uint)Marshal.SizeOf(typeof(LastInput)) };
        if (!GetLastInputInfo(ref input)) return null;
        return unchecked((uint)Environment.TickCount - input.time) >= 300000u;
    }

    public static bool? Fullscreen()
    {
        IntPtr window = GetForegroundWindow();
        if (window == IntPtr.Zero || window == GetShellWindow()) return null;
        Rect r;
        Monitor m = new Monitor { size = Marshal.SizeOf(typeof(Monitor)) };
        if (!GetWindowRect(window, out r) || !GetMonitorInfo(MonitorFromWindow(window, 2), ref m)) return null;
        if (IsZoomed(window) && (r.left < m.bounds.left || r.top < m.bounds.top)) return false;
        return r.left <= m.bounds.left && r.top <= m.bounds.top
            && r.right >= m.bounds.right && r.bottom >= m.bounds.bottom;
    }
}
