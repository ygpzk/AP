using System;
using System.Runtime.InteropServices;
using System.Text;

// Trova il titolo della finestra di Spotify. È l'unica finestra letta: il
// titolo di Spotify è solo «Artista - Brano» quando suona, «Spotify» quando
// è in pausa o fermo. Nessun altro titolo finestra viene letto.
public static class SpotifyWindowNative
{
    [DllImport("user32.dll")]
    private static extern bool EnumWindows(EnumWindowsProc callback, IntPtr lParam);

    [DllImport("user32.dll")]
    private static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);

    [DllImport("user32.dll", CharSet = CharSet.Unicode)]
    private static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int maxCount);

    [DllImport("user32.dll")]
    private static extern bool IsWindowVisible(IntPtr hWnd);

    public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

    // Tra le finestre visibili del processo prende il titolo più lungo: è
    // quello della finestra principale, non dei pannelli secondari.
    public static string FindTitle(int processId)
    {
        string longest = null;
        EnumWindowsProc callback = delegate(IntPtr hWnd, IntPtr lParam)
        {
            if (!IsWindowVisible(hWnd)) return true;
            uint pid = 0;
            GetWindowThreadProcessId(hWnd, out pid);
            if (pid != (uint)processId) return true;
            var text = new StringBuilder(512);
            if (GetWindowText(hWnd, text, text.Capacity) <= 0) return true;
            var title = text.ToString();
            if (longest == null || title.Length > longest.Length) longest = title;
            return true;
        };
        EnumWindows(callback, IntPtr.Zero);
        GC.KeepAlive(callback);
        return longest;
    }
}
