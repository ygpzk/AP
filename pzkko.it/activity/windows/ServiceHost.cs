using System;
using System.Diagnostics;
using System.IO;
using System.ServiceProcess;

// Host minimo per avviare lo stesso collector Node come servizio Windows.
// Non contiene credenziali e non apre porte pubbliche.
public sealed class ActivityService : ServiceBase
{
    private readonly string nodePath;
    private readonly string scriptPath;
    private readonly string configPath;
    private Process child;

    public ActivityService(string node, string script, string config)
    {
        nodePath = node;
        scriptPath = script;
        configPath = config;
        ServiceName = "pzkko-activity";
        CanStop = true;
        CanShutdown = true;
        AutoLog = true;
    }

    private static string LogFile
    {
        get
        {
            return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.CommonApplicationData), "pzkko", "activity", "service.log");
        }
    }

    private static void Log(string message)
    {
        try
        {
            Directory.CreateDirectory(Path.GetDirectoryName(LogFile));
            File.AppendAllText(LogFile, DateTime.UtcNow.ToString("o") + " " + message + Environment.NewLine);
        }
        catch { }
    }

    protected override void OnStart(string[] args)
    {
        var start = new ProcessStartInfo
        {
            FileName = nodePath,
            Arguments = "\"" + scriptPath + "\" --mode service --config \"" + configPath + "\"",
            UseShellExecute = false,
            CreateNoWindow = true,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        child = new Process { StartInfo = start, EnableRaisingEvents = true };
        child.OutputDataReceived += (_, e) => { if (e.Data != null) Log(e.Data); };
        child.ErrorDataReceived += (_, e) => { if (e.Data != null) Log(e.Data); };
        child.Exited += (_, __) => { Log("Il collector si è fermato"); try { Stop(); } catch { } };
        child.Start();
        child.BeginOutputReadLine();
        child.BeginErrorReadLine();
        Log("Collector servizio avviato");
    }

    private void StopChild()
    {
        if (child == null) return;
        try { if (!child.HasExited) child.Kill(); } catch { }
        child.Dispose();
        child = null;
        Log("Collector servizio fermato");
    }

    protected override void OnStop() { StopChild(); }
    protected override void OnShutdown() { StopChild(); }

    public static int Main(string[] args)
    {
        if (args.Length != 3)
        {
            Console.Error.WriteLine("Uso: ActivityService.exe node.exe collector.mjs config.json");
            return 2;
        }
        ServiceBase.Run(new ActivityService(args[0], args[1], args[2]));
        return 0;
    }
}
