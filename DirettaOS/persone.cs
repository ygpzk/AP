// Diretta OS: le persone. Segmenta chi sta davanti alla webcam con PP-HumanSeg Mobile (Apache 2.0,
// modelli/persone/pphumanseg-192.onnx): 192 x 192, due classi (fondo, persona), pensato per il ritaglio
// video in tempo reale. Rimpiazza il vecchio MediaPipe Selfie Segmentation e il confronto di colore
// attorno ai pezzi: qui non si indovina dal bordo, si vede la sagoma intera.
//
// Protocollo (binario, little endian, su stdin/stdout):
//   entra   uint32 numero del fotogramma, poi 640 x 360 x 3 byte RGB
//   esce    uint32 numero del fotogramma, poi 192 x 192 byte (0 = fondo, 255 = persona)
// All'avvio scrive una riga: «PRONTO gpu» oppure «PRONTO cpu»; se il modello non si carica, «NO ...».
// Una foto alla volta: l'occhio manda la nuova solo quando è arrivata la risposta della precedente.
// La GPU (DirectX) fa una foto in circa 10 ms; se non c'è, la CPU impiega circa 130 ms e l'occhio
// salta qualche fotogramma invece di accodarli.
using System;
using System.IO;
using Windows.AI.MachineLearning;

static class Persone
{
  const int W = 640, H = 360;
  const int MW = 192, MH = 192, MN = MW * MH;
  const int FOTO = W * H * 3, TESTA = 4;
  static readonly long[] Forma = { 1, 3, MH, MW };
  static readonly long[] FormaUscita = { 1, 2, MH, MW };

  static bool Leggi(Stream s, byte[] b, int n)
  {
    int letti = 0;
    while (letti < n)
    {
      int r = s.Read(b, letti, n - letti);
      if (r <= 0) return false;
      letti += r;
    }
    return true;
  }

  // 640 x 360 RGB -> 192 x 192 RGB a piani (NCHW), normalizzato come vuole PP-HumanSeg: (x / 255 - 0,5) / 0,5
  static void Prepara(byte[] foto, float[] f)
  {
    for (int y = 0; y < MH; y++)
    {
      double sy = (y + 0.5) * H / MH - 0.5;
      int y0 = (int)Math.Floor(sy);
      double ty = sy - y0;
      int ya = Math.Max(0, Math.Min(H - 1, y0));
      int yb = Math.Max(0, Math.Min(H - 1, y0 + 1));
      for (int x = 0; x < MW; x++)
      {
        double sx = (x + 0.5) * W / MW - 0.5;
        int x0 = (int)Math.Floor(sx);
        double tx = sx - x0;
        int xa = Math.Max(0, Math.Min(W - 1, x0));
        int xb = Math.Max(0, Math.Min(W - 1, x0 + 1));
        int i00 = (ya * W + xa) * 3, i10 = (ya * W + xb) * 3;
        int i01 = (yb * W + xa) * 3, i11 = (yb * W + xb) * 3;
        double r = (foto[i00] * (1 - tx) + foto[i10] * tx) * (1 - ty) + (foto[i01] * (1 - tx) + foto[i11] * tx) * ty;
        double g = (foto[i00 + 1] * (1 - tx) + foto[i10 + 1] * tx) * (1 - ty) + (foto[i01 + 1] * (1 - tx) + foto[i11 + 1] * tx) * ty;
        double b = (foto[i00 + 2] * (1 - tx) + foto[i10 + 2] * tx) * (1 - ty) + (foto[i01 + 2] * (1 - tx) + foto[i11 + 2] * tx) * ty;
        int p = y * MW + x;
        f[p] = (float)((r / 255.0 - 0.5) / 0.5);
        f[MN + p] = (float)((g / 255.0 - 0.5) / 0.5);
        f[2 * MN + p] = (float)((b / 255.0 - 0.5) / 0.5);
      }
    }
  }

  static int Main(string[] args)
  {
    if (args.Length < 1) { Console.WriteLine("NO modello"); return 1; }
    LearningModel rete;
    try { rete = LearningModel.LoadFromFilePath(args[0]); }
    catch (Exception e) { Console.WriteLine("NO " + e.Message); return 1; }

    string nomeEntra = null, nomeEsce = null;
    foreach (var car in rete.InputFeatures) nomeEntra = car.Name;
    foreach (var car in rete.OutputFeatures) nomeEsce = car.Name;
    if (nomeEntra == null || nomeEsce == null) { Console.WriteLine("NO modello senza ingressi o uscite"); return 1; }

    var entra = Console.OpenStandardInput();
    var esce = Console.OpenStandardOutput();
    var testa = new byte[TESTA];
    var foto = new byte[FOTO];
    var f = new float[3 * MN];
    var maschera = new byte[MN];
    LearningModelSession sessione = null;
    LearningModelBinding leg = null;
    TensorFloat alphas = null;
    string dove = null;
    var tipi = new[] { LearningModelDeviceKind.DirectXHighPerformance, LearningModelDeviceKind.Cpu };
    var nomi = new[] { "gpu", "cpu" };
    for (int i = 0; i < tipi.Length && sessione == null; i++)
    {
      try
      {
        var s = new LearningModelSession(rete, new LearningModelDevice(tipi[i]));
        var l = new LearningModelBinding(s);
        var a = TensorFloat.Create(FormaUscita);
        l.Bind(nomeEsce, a);
        // una prova a vuoto: se la GPU non regge questo modello, si passa alla CPU prima di dire PRONTO
        var prova = TensorFloat.CreateFromArray(Forma, f);
        l.Bind(nomeEntra, prova);
        s.Evaluate(l, "prova");
        prova.Dispose();
        sessione = s; leg = l; alphas = a; dove = nomi[i];
      }
      catch
      {
        try { if (sessione != null) sessione.Dispose(); } catch {}
        sessione = null; leg = null; alphas = null;
      }
    }
    if (sessione == null) { Console.WriteLine("NO il modello non parte né su GPU né su CPU"); return 1; }
    TensorFloat prima = null;
    Console.WriteLine("PRONTO " + dove);
    Console.Out.Flush();
    int giro = 0;
    try
    {
      while (true)
      {
        if (!Leggi(entra, testa, TESTA)) return 0;
        if (!Leggi(entra, foto, FOTO)) return 0;
        int seq = (int)BitConverter.ToUInt32(testa, 0);
        TensorFloat ora = null;
        try
        {
          Prepara(foto, f);
          ora = TensorFloat.CreateFromArray(Forma, f);
          leg.Bind(nomeEntra, ora);
          if (prima != null) prima.Dispose();
          prima = ora;
          sessione.Evaluate(leg, "v");
          // (la vista del tensore è WinRT: la si copia una volta, pixel per pixel costava secondi)
          var vista = alphas.GetAsVectorView();
          for (int i = 0; i < MN; i++)
          {
            double a = vista[i], b = vista[MN + i];
            double p = 1.0 / (1.0 + Math.Exp(a - b));
            int v = (int)Math.Round(p * 255.0);
            maschera[i] = (byte)(v < 0 ? 0 : v > 255 ? 255 : v);
          }
          // (una foto andata storta non deve fermare l'occhio: maschera vuota)
          esce.Write(testa, 0, TESTA);
          esce.Write(maschera, 0, MN);
          esce.Flush();
        }
        catch (Exception e)
        {
          Console.Error.WriteLine("ERR " + e.GetType().Name + " " + e.Message);
          if (ora != null) ora.Dispose();
          Array.Clear(maschera, 0, MN);
          try { esce.Write(testa, 0, TESTA); esce.Write(maschera, 0, MN); esce.Flush(); } catch { return 0; }
        }
        if ((++giro % 300) == 0) { GC.Collect(); GC.WaitForPendingFinalizers(); }
      }
    }
    finally
    {
      if (prima != null) prima.Dispose();
      alphas.Dispose();
      sessione.Dispose();
    }
  }
}
