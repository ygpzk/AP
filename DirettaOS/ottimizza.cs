// Diretta OS · l'ottimizzatore, il tasto «ottimizza» della regia: quando la diretta lagga fa posto a quello che va in onda.
// Lo compila ottimizza.mjs con csc in cache/ottimizza.exe; gira una volta, scrive una riga JSON ed esce.
//
//   ottimizza.exe applica <pid del server> <cartella di Diretta OS> <file dei cambiati> <principale 1|0> [nomi in più]
//   ottimizza.exe prova   (gli stessi argomenti: dice cosa farebbe, senza toccare niente)
//   ottimizza.exe ripristina <file dei cambiati>
//
// applica lavora solo sui programmi di questo utente (quelli di sistema e quelli aperti da amministratore non si aprono,
// e restano come sono):
// - la diretta (Camo Studio col suo livello web, Discord, OBS) passa a priorità «sopra il normale» e Windows la tiene sui
//   core veloci (niente EcoQoS); il server di Diretta OS e i suoi aiutanti restano alla loro priorità, sui core veloci;
// - quello che pesa e non va in onda (almeno il 3% di un core o 300 MB) passa in «efficienza», come in Gestione attività:
//   priorità sotto il normale ed EcoQoS, cioè i core piccoli del processore. Non tocca la finestra in primo piano, i
//   giochi e quello che sta a tutto schermo, la regia, Windows, i programmi dell'audio e delle periferiche;
// - con poca RAM libera (meno di un quarto) svuota la memoria di lavoro dei programmi in sottofondo;
// - chiude i Chromium senza finestra accesi da più di dieci minuti (gli scatti delle pagine rimasti appesi) e gli aiutanti
//   di Diretta OS rimasti senza il loro server;
// - dice quali copie di Diretta OS sono accese (solo dal server principale: una copia non tocca mai quello vero) e quanto
//   pesa l'ffmpeg del lettore. Quelle le chiude il server, con le buone: chi legge la webcam di Camo non si chiude mai
//   di forza (il driver di Camo mandava il pc in schermata blu).
// ripristina rimette priorità ed EcoQoS com'erano, solo ai processi che ha cambiato lui (stesso pid, stessa ora di nascita).
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;

static class Ottimizza {
    const uint QUERY_LIMITED = 0x1000, SET_INFO = 0x0200, SET_QUOTA = 0x0100, TERMINATE = 0x0001;
    const uint NORMALE = 0x20, SOTTO = 0x4000, SOPRA = 0x8000;
    const int POWER_THROTTLING = 4, RIGA_DI_COMANDO = 60;

    [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, int pid);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    [DllImport("kernel32.dll")] static extern uint GetPriorityClass(IntPtr h);
    [DllImport("kernel32.dll")] static extern bool SetPriorityClass(IntPtr h, uint c);
    [DllImport("kernel32.dll")] static extern bool GetProcessTimes(IntPtr h, out long nato, out long fine, out long kernel, out long utente);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageNameW(IntPtr h, uint flags, StringBuilder nome, ref uint quanto);
    [DllImport("kernel32.dll")] static extern bool SetProcessInformation(IntPtr h, int cls, ref FRENO info, uint quanto);
    [DllImport("kernel32.dll")] static extern bool TerminateProcess(IntPtr h, uint codice);
    [DllImport("kernel32.dll")] static extern bool K32EmptyWorkingSet(IntPtr h);
    [DllImport("kernel32.dll")] static extern bool GlobalMemoryStatusEx([In, Out] MEM m);
    [DllImport("kernel32.dll")] static extern IntPtr CreateToolhelp32Snapshot(uint flags, uint pid);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool Process32FirstW(IntPtr s, ref PE e);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool Process32NextW(IntPtr s, ref PE e);
    [DllImport("ntdll.dll")] static extern int NtQueryInformationProcess(IntPtr h, int cls, IntPtr buf, int quanto, out int serve);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr w, out int pid);
    [DllImport("user32.dll")] static extern bool EnumWindows(Finestra f, IntPtr l);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RETT r);
    [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, uint flags);
    [DllImport("user32.dll")] static extern bool GetMonitorInfoW(IntPtr m, ref SCHERMO i);
    delegate bool Finestra(IntPtr h, IntPtr l);

    [StructLayout(LayoutKind.Sequential)] struct FRENO { public uint Version, ControlMask, StateMask; }
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct PE {
        public uint dwSize, cntUsage, th32ProcessID; public IntPtr th32DefaultHeapID; public uint th32ModuleID, cntThreads, th32ParentProcessID;
        public int pcPriClassBase; public uint dwFlags; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] public string szExeFile;
    }
    [StructLayout(LayoutKind.Sequential)] class MEM { public uint dwLength = 64, dwMemoryLoad; public ulong totale, libera, totPag, libPag, totVirt, libVirt, libEst; }
    [StructLayout(LayoutKind.Sequential)] struct RETT { public int l, t, r, b; }
    [StructLayout(LayoutKind.Sequential)] struct SCHERMO { public uint size; public RETT mon, lavoro; public uint flags; }

    class P {
        public int pid, padre, sessione = -1; public string nome = "", n = "", exe = "", cmd = "";
        public long nato, cpu0, ws, priv; public double cpu; public uint prio; public IntPtr h = IntPtr.Zero;
        public string ruolo = ""; // diretta, server, proteggi, sottofondo, copia, chiudi
    }

    // i nomi della diretta (con i loro figli: il livello web di Camo è un WebView2 figlio di Camo Studio)
    static readonly Regex DIRETTA = new Regex(@"^(camostudio|camo|discord|discordptb|discordcanary|obs64|obs32|obs|streamlabs obs|xsplit\.core)$", RegexOptions.IgnoreCase);
    // Windows e quello che tiene in piedi il desktop: non si rallentano
    static readonly Regex WINDOWS = new Regex(@"^(system|idle|registry|smss|csrss|wininit|winlogon|services|lsass|svchost|dwm|explorer|fontdrvhost|sihost|taskhostw|ctfmon|textinputhost|startmenuexperiencehost|shellexperiencehost|searchhost|searchapp|searchui|runtimebroker|applicationframehost|systemsettings|lockapp|securityhealthsystray|securityhealthservice|audiodg|dllhost|conhost|smartscreen|widgets|widgetservice|phoneexperiencehost|useroobebroker|ottimizza)$", RegexOptions.IgnoreCase);
    // l'audio e le periferiche (il microfono passa anche da lì): non si rallentano
    static readonly Regex AUDIO = new Regex(@"audio|sound|voice|voicemeeter|lghub|g ?hub|nvidia|^nv|broadcast|krisp|wave ?link|elgato|stream ?deck|steelseries|razer|^rz|icue|corsair|swarm|turtle|nahimic|realtek|^rtk|asio|focusrite|yeti|logi|camo|discord", RegexOptions.IgnoreCase);
    // i giochi (anche in sottofondo: la regia in primo piano non deve rallentare il gioco che va in diretta)
    static readonly Regex GIOCHI = new Regex(@"\\steamapps\\common\\|\\epic games\\|\\riot games\\|\\battle\.net\\|\\ea games\\|\\electronic arts\\|\\xboxgames\\|\\gog galaxy\\games\\|\\ubisoft game launcher\\games\\|\\rockstar games\\|\\minecraft|\\javaw\.exe$", RegexOptions.IgnoreCase);
    static readonly Regex BROWSER = new Regex(@"^(chrome|msedge|chromium|brave|opera|vivaldi)$", RegexOptions.IgnoreCase);

    static string J(string s) {
        var b = new StringBuilder("\"");
        foreach (var c in s ?? "") { if (c == '"' || c == '\\') b.Append('\\').Append(c); else if (c < 32) b.AppendFormat("\\u{0:x4}", (int)c); else b.Append(c); }
        return b.Append('"').ToString();
    }
    static string N(double x) { return x.ToString("0.#", CultureInfo.InvariantCulture); }
    static long MB(long b) { return b / (1024 * 1024); }
    static MEM Memoria() { var m = new MEM(); GlobalMemoryStatusEx(m); return m; }

    static string Riga(IntPtr h) {
        int serve;
        NtQueryInformationProcess(h, RIGA_DI_COMANDO, IntPtr.Zero, 0, out serve);
        if (serve <= 0 || serve > (1 << 20)) return "";
        IntPtr b = Marshal.AllocHGlobal(serve);
        try {
            if (NtQueryInformationProcess(h, RIGA_DI_COMANDO, b, serve, out serve) != 0) return "";
            int lungo = (ushort)Marshal.ReadInt16(b);
            IntPtr testo = Marshal.ReadIntPtr(b, IntPtr.Size);
            return lungo > 0 && testo != IntPtr.Zero ? Marshal.PtrToStringUni(testo, lungo / 2) : "";
        } finally { Marshal.FreeHGlobal(b); }
    }
    static long Cpu(IntPtr h) { long a, b, k, u; return GetProcessTimes(h, out a, out b, out k, out u) ? k + u : 0; }

    // tutti i processi: chi è figlio di chi, quanta memoria (Process.GetProcesses la legge tutta insieme, senza aprirli)
    static Dictionary<int, P> Fotografa(int mia) {
        var tutti = new Dictionary<int, P>();
        IntPtr s = CreateToolhelp32Snapshot(2, 0);
        if (s != new IntPtr(-1)) {
            var e = new PE(); e.dwSize = (uint)Marshal.SizeOf(typeof(PE));
            if (Process32FirstW(s, ref e)) do {
                string nome = e.szExeFile ?? "";
                tutti[(int)e.th32ProcessID] = new P { pid = (int)e.th32ProcessID, padre = (int)e.th32ParentProcessID, nome = nome, n = nome.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) ? nome.Substring(0, nome.Length - 4).ToLowerInvariant() : nome.ToLowerInvariant() };
            } while (Process32NextW(s, ref e));
            CloseHandle(s);
        }
        foreach (var pr in Process.GetProcesses()) {
            P p;
            try { if (tutti.TryGetValue(pr.Id, out p)) { p.ws = pr.WorkingSet64; p.priv = pr.PrivateMemorySize64; p.sessione = pr.SessionId; } } catch { }
            pr.Dispose();
        }
        // i processi di questa sessione: dove sta il programma, la riga di comando, quando è nato, la priorità
        foreach (var p in tutti.Values) {
            if (p.sessione != mia || p.pid == 0 || p.pid == 4) continue;
            IntPtr h = OpenProcess(QUERY_LIMITED, false, p.pid);
            if (h == IntPtr.Zero) continue;
            p.h = h;
            var sb = new StringBuilder(1024); uint q = 1024;
            if (QueryFullProcessImageNameW(h, 0, sb, ref q)) p.exe = sb.ToString();
            try { p.cmd = Riga(h); } catch { }
            long a, b, k, u;
            if (GetProcessTimes(h, out a, out b, out k, out u)) { p.nato = a; p.cpu0 = k + u; }
            p.prio = GetPriorityClass(h);
        }
        return tutti;
    }

    static Dictionary<int, List<int>> Figli(Dictionary<int, P> tutti) {
        var f = new Dictionary<int, List<int>>();
        foreach (var p in tutti.Values) {
            P pa;
            // (un pid riusato: il figlio non può essere nato prima del padre)
            if (!tutti.TryGetValue(p.padre, out pa) || p.padre == p.pid || (pa.nato != 0 && p.nato != 0 && p.nato < pa.nato)) continue;
            List<int> l; if (!f.TryGetValue(p.padre, out l)) f[p.padre] = l = new List<int>();
            l.Add(p.pid);
        }
        return f;
    }
    static HashSet<int> Albero(int radice, Dictionary<int, List<int>> figli) {
        var dentro = new HashSet<int>(); var coda = new Queue<int>(); coda.Enqueue(radice);
        while (coda.Count > 0) { int x = coda.Dequeue(); if (!dentro.Add(x)) continue; List<int> l; if (figli.TryGetValue(x, out l)) foreach (var c in l) coda.Enqueue(c); }
        return dentro;
    }

    // chi ha una finestra a tutto schermo (un gioco, un video): non si tocca
    static HashSet<int> TuttoSchermo() {
        var chi = new HashSet<int>();
        EnumWindows((w, l) => {
            if (!IsWindowVisible(w) || IsIconic(w)) return true;
            RETT r; if (!GetWindowRect(w, out r)) return true;
            var s = new SCHERMO { size = (uint)Marshal.SizeOf(typeof(SCHERMO)) };
            if (!GetMonitorInfoW(MonitorFromWindow(w, 2), ref s)) return true;
            if (r.l <= s.mon.l && r.t <= s.mon.t && r.r >= s.mon.r && r.b >= s.mon.b) { int pid; GetWindowThreadProcessId(w, out pid); chi.Add(pid); }
            return true;
        }, IntPtr.Zero);
        return chi;
    }

    static void Qos(IntPtr h, bool eco, bool via = false) {
        var f = new FRENO { Version = 1, ControlMask = via ? 0u : 1u, StateMask = eco ? 1u : 0u };
        SetProcessInformation(h, POWER_THROTTLING, ref f, (uint)Marshal.SizeOf(typeof(FRENO)));
    }

    // il file dei cambiati: «pid nato priorità» per riga. Chi c'era già tiene la priorità di prima (premuto due volte)
    static Dictionary<string, string> Cambiati(string file) {
        var d = new Dictionary<string, string>();
        try { foreach (var r in File.ReadAllLines(file)) { var x = r.Trim().Split(' '); if (x.Length == 3) d[x[0] + " " + x[1]] = x[2]; } } catch { }
        return d;
    }

    static string Cartella(string exe) { try { return exe.Length > 0 ? Path.GetFileName(Path.GetDirectoryName(exe)) ?? "" : ""; } catch { return ""; } }

    static int Applica(string[] a) {
        bool fai = a[0] == "applica"; // («prova»: dice cosa farebbe e basta)
        int server = int.Parse(a[1]); string qui = Path.GetFullPath(a[2]).TrimEnd('\\') + "\\", file = a[3];
        bool principale = a.Length > 4 && a[4] == "1";
        var inPiu = a.Length > 5 ? new HashSet<string>(a[5].Split(',').Select(x => x.Trim().ToLowerInvariant()).Where(x => x.Length > 0)) : new HashSet<string>();
        string cache = qui + "cache\\";
        int mia = Process.GetCurrentProcess().SessionId, io = Process.GetCurrentProcess().Id;
        var ram0 = Memoria();

        var tutti = Fotografa(mia);
        var figli = Figli(tutti);
        // un secondo per vedere chi lavora
        long t0 = Stopwatch.GetTimestamp();
        Thread.Sleep(1000);
        double secondi = (Stopwatch.GetTimestamp() - t0) / (double)Stopwatch.Frequency;
        foreach (var p in tutti.Values) if (p.h != IntPtr.Zero) p.cpu = Math.Max(0, (Cpu(p.h) - p.cpu0) / 1e7 / secondi * 100);
        long adesso = DateTime.Now.ToFileTime();

        // ── chi è chi ──
        var serverAlbero = tutti.ContainsKey(server) ? Albero(server, figli) : new HashSet<int>();
        int primo; GetWindowThreadProcessId(GetForegroundWindow(), out primo);
        var proteggi = new HashSet<int>();
        if (primo > 0) proteggi.UnionWith(Albero(primo, figli));
        foreach (var x in TuttoSchermo()) if (tutti.ContainsKey(x) && !WINDOWS.IsMatch(tutti[x].n)) proteggi.UnionWith(Albero(x, figli));
        var diretta = new HashSet<int>();
        foreach (var p in tutti.Values) {
            if (p.sessione != mia) continue;
            if (DIRETTA.IsMatch(p.n) || inPiu.Contains(p.n)) diretta.UnionWith(Albero(p.pid, figli));
            if (p.cmd.IndexOf("chromium-profilo", StringComparison.OrdinalIgnoreCase) >= 0) proteggi.UnionWith(Albero(p.pid, figli)); // (la regia)
            if (GIOCHI.IsMatch(p.exe)) proteggi.UnionWith(Albero(p.pid, figli));
        }
        // le copie di Diretta OS: un node che non è il server, con un aiutante di Diretta OS fra i figli
        var copie = new List<P>(); var copiaDi = new Dictionary<int, P>();
        foreach (var p in tutti.Values) {
            if (p.n != "node" || p.pid == server || serverAlbero.Contains(p.pid) || p.sessione != mia) continue;
            var al = Albero(p.pid, figli);
            if (!al.Any(x => x != p.pid && tutti[x].exe.StartsWith(cache, StringComparison.OrdinalIgnoreCase))) continue;
            copie.Add(p); foreach (var x in al) copiaDi[x] = p;
        }
        var chiusi = new List<string>();
        var giaChiusi = new HashSet<int>();
        Action<HashSet<int>> chiudi = (al) => {
            if (!fai) return;
            foreach (var x in al) {
                if (giaChiusi.Contains(x)) continue;
                IntPtr h = OpenProcess(TERMINATE, false, x);
                if (h == IntPtr.Zero) continue;
                if (TerminateProcess(h, 1)) giaChiusi.Add(x);
                CloseHandle(h);
            }
        };
        // i Chromium senza finestra accesi da più di dieci minuti (la radice: quelli con --type= sono i suoi figli)
        foreach (var p in tutti.Values) {
            if (p.sessione != mia || !BROWSER.IsMatch(p.n) || p.cmd.IndexOf("--headless", StringComparison.OrdinalIgnoreCase) < 0 || p.cmd.IndexOf("--type=", StringComparison.OrdinalIgnoreCase) >= 0) continue;
            double minuti = p.nato > 0 ? (adesso - p.nato) / 1e7 / 60 : 0;
            if (minuti < 10 || serverAlbero.Contains(p.pid)) continue;
            var al = Albero(p.pid, figli);
            if (al.Any(x => tutti[x].cmd.IndexOf("chromium-profilo", StringComparison.OrdinalIgnoreCase) >= 0)) continue;
            long mb = al.Sum(x => tutti[x].ws);
            chiudi(al);
            chiusi.Add("{\"cosa\":\"chromium senza finestra\",\"nome\":" + J(p.nome) + ",\"minuti\":" + (int)minuti + ",\"mb\":" + MB(mb) + "}");
        }
        // gli aiutanti di Diretta OS rimasti senza server (il padre non c'è più, o non è un node)
        foreach (var p in tutti.Values) {
            if (p.pid == io || p.sessione != mia || !p.exe.StartsWith(cache, StringComparison.OrdinalIgnoreCase) || serverAlbero.Contains(p.pid) || copiaDi.ContainsKey(p.pid)) continue;
            P pa; bool orfano = !tutti.TryGetValue(p.padre, out pa) || pa.n != "node" || (pa.nato != 0 && p.nato != 0 && p.nato < pa.nato);
            if (!orfano) continue;
            chiudi(new HashSet<int> { p.pid });
            chiusi.Add("{\"cosa\":\"aiutante rimasto senza server\",\"nome\":" + J(p.nome) + ",\"mb\":" + MB(p.ws) + "}");
        }

        // ── priorità ed EcoQoS ──
        var prima = Cambiati(file);
        var nuovi = new List<string>();
        var nomiDiretta = new SortedSet<string>(StringComparer.OrdinalIgnoreCase);
        var pesanti = new List<P>();
        int inEfficienza = 0, svuotati = 0;
        bool pocaRam = ram0.libera < ram0.totale / 4;
        Action<P, uint> ricorda = (p, prio) => { string k = p.pid + " " + p.nato; if (!prima.ContainsKey(k)) prima[k] = prio.ToString(CultureInfo.InvariantCulture); };
        foreach (var p in tutti.Values) {
            if (p.h == IntPtr.Zero || p.pid == io || giaChiusi.Contains(p.pid)) continue;
            bool eServer = serverAlbero.Contains(p.pid), eDiretta = diretta.Contains(p.pid), eCopia = principale && copiaDi.ContainsKey(p.pid);
            bool lascia = !eServer && !eDiretta && !eCopia && (proteggi.Contains(p.pid) || WINDOWS.IsMatch(p.n) || AUDIO.IsMatch(p.n) || AUDIO.IsMatch(Cartella(p.exe)) || (!principale && copiaDi.ContainsKey(p.pid)));
            if (lascia) continue;
            bool pesa = eCopia || p.cpu >= 3 || p.ws >= 300L * 1024 * 1024;
            if (!fai) {
                if (eDiretta) nomiDiretta.Add(p.nome.Replace(".exe", ""));
                else if (!eServer && pesa) { inEfficienza++; if (!eCopia) pesanti.Add(p); }
                continue;
            }
            IntPtr h = OpenProcess(QUERY_LIMITED | SET_INFO | SET_QUOTA, false, p.pid);
            if (h == IntPtr.Zero) continue; // (da amministratore, o protetto: si lascia)
            try {
                if (eDiretta || eServer) {
                    ricorda(p, p.prio);
                    if (eDiretta && p.prio == NORMALE) SetPriorityClass(h, SOPRA);
                    Qos(h, false);
                    if (eDiretta) nomiDiretta.Add(p.nome.Replace(".exe", ""));
                    continue;
                }
                if (pesa) {
                    ricorda(p, p.prio);
                    if (p.prio == NORMALE || p.prio == SOPRA) SetPriorityClass(h, SOTTO);
                    Qos(h, true);
                    inEfficienza++;
                    if (!eCopia) pesanti.Add(p);
                }
                if (pocaRam && K32EmptyWorkingSet(h)) svuotati++;
            } finally { CloseHandle(h); }
        }
        foreach (var p in tutti.Values) if (p.h != IntPtr.Zero) CloseHandle(p.h);
        // (si tengono solo i processi ancora vivi)
        var vivi = new HashSet<string>(tutti.Values.Where(p => !giaChiusi.Contains(p.pid)).Select(p => p.pid + " " + p.nato));
        if (fai) try { File.WriteAllLines(file, prima.Where(kv => vivi.Contains(kv.Key)).Select(kv => kv.Key + " " + kv.Value).ToArray()); } catch { }

        if (fai) Thread.Sleep(400);
        var ram1 = Memoria();
        // il lettore: l'ffmpeg del server che legge la webcam
        string lettore = "null";
        foreach (var x in serverAlbero) {
            var p = tutti[x];
            if (p.n != "ffmpeg") continue;
            lettore = "{\"pid\":" + p.pid + ",\"mb\":" + MB(p.ws) + ",\"privata\":" + MB(p.priv) + ",\"cpu\":" + N(p.cpu) + ",\"camo\":" + (p.cmd.IndexOf("dshow", StringComparison.OrdinalIgnoreCase) >= 0 ? "true" : "false") + "}";
        }
        var out_ = new StringBuilder();
        out_.Append("{\"ok\":true,\"prova\":").Append(fai ? "false" : "true").Append(",\"pocaRam\":").Append(pocaRam ? "true" : "false").Append(",\"ram\":{\"prima\":").Append(MB((long)ram0.libera)).Append(",\"dopo\":").Append(MB((long)ram1.libera)).Append(",\"totale\":").Append(MB((long)ram0.totale)).Append("}");
        out_.Append(",\"diretta\":[").Append(string.Join(",", nomiDiretta.Select(J))).Append("]");
        out_.Append(",\"efficienza\":").Append(inEfficienza).Append(",\"svuotati\":").Append(svuotati);
        out_.Append(",\"pesanti\":[").Append(string.Join(",", pesanti.GroupBy(p => p.nome.Replace(".exe", ""), StringComparer.OrdinalIgnoreCase).Select(g => new { nome = g.Key, cpu = g.Sum(p => p.cpu), mb = MB(g.Sum(p => p.ws)) }).OrderByDescending(g => g.cpu * 20 + g.mb).Take(6).Select(g => "{\"nome\":" + J(g.nome) + ",\"cpu\":" + N(g.cpu) + ",\"mb\":" + g.mb + "}"))).Append("]");
        out_.Append(",\"chiusi\":[").Append(string.Join(",", chiusi)).Append("]");
        out_.Append(",\"copie\":[").Append(string.Join(",", (principale ? copie : new List<P>()).Select(c => {
            var al = Albero(c.pid, figli);
            bool camo = al.Any(x => tutti[x].n == "ffmpeg" && tutti[x].cmd.IndexOf("dshow", StringComparison.OrdinalIgnoreCase) >= 0);
            return "{\"pid\":" + c.pid + ",\"albero\":[" + string.Join(",", al) + "],\"camo\":" + (camo ? "true" : "false") + ",\"mb\":" + MB(al.Sum(x => tutti[x].ws)) + ",\"cpu\":" + N(al.Sum(x => tutti[x].cpu)) + "}";
        }))).Append("]");
        out_.Append(",\"lettore\":").Append(lettore).Append("}");
        Console.Out.Write(out_.ToString());
        return 0;
    }

    static int Ripristina(string[] a) {
        var d = Cambiati(a[1]); int n = 0;
        foreach (var kv in d) {
            var x = kv.Key.Split(' '); int pid; long nato; uint prio;
            if (!int.TryParse(x[0], out pid) || !long.TryParse(x[1], out nato) || !uint.TryParse(kv.Value, out prio)) continue;
            IntPtr h = OpenProcess(QUERY_LIMITED | SET_INFO, false, pid);
            if (h == IntPtr.Zero) continue;
            try {
                long a1, b, k, u;
                if (!GetProcessTimes(h, out a1, out b, out k, out u) || a1 != nato) continue; // (un altro processo col pid di uno chiuso)
                SetPriorityClass(h, prio); Qos(h, false, true); n++;
            } finally { CloseHandle(h); }
        }
        try { File.Delete(a[1]); } catch { }
        Console.Out.Write("{\"ok\":true,\"rimessi\":" + n + "}");
        return 0;
    }

    static int Main(string[] a) {
        try {
            if (a.Length >= 5 && (a[0] == "applica" || a[0] == "prova")) return Applica(a);
            if (a.Length >= 2 && a[0] == "ripristina") return Ripristina(a);
            Console.Out.Write("{\"ok\":false,\"dice\":\"uso: applica <pid> <cartella> <file> <principale> | ripristina <file>\"}");
            return 2;
        } catch (Exception e) {
            Console.Out.Write("{\"ok\":false,\"dice\":" + J(e.Message) + "}");
            return 1;
        }
    }
}
