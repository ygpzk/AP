// Diretta OS: l'aiutante delle immagini caricate dalla regia (immagini.mjs, il pezzo «volantino»).
// Apre un'immagine con i codec di Windows (WIC, dalle API WinRT): JPEG, PNG, GIF, BMP, TIFF, ICO, JPEG XR, DDS, e
// quelli che arrivano dallo Store (HEIF e HEIC, AVIF, WebP, i RAW delle fotocamere). La gira come dice l'EXIF, la
// porta in sRGB, la rimpicciolisce se serve e la riscrive: PNG se ha la trasparenza, JPEG se no. Accanto scrive la
// stessa immagine piccola in RGBA grezzo (<uscita>.rgba), che immagini.mjs studia per dire se è trasparente.
//
//   immagini.exe <entrata> <uscita senza estensione> <lato massimo> [orientamento 1..8 da imporre]
//
// L'orientamento si impone per il JPEG tirato fuori da un RAW: dentro non ha l'EXIF, il verso lo dice il RAW.
// Risponde con una riga JSON. Si compila una volta sola con csc, come gli altri aiutanti (cache/immagini.exe).
using System;
using System.Globalization;
using System.IO;
using System.Threading;
using Windows.Foundation;
using Windows.Graphics.Imaging;
using Windows.Storage.Streams;

static class Immagini {
  const int PICCOLA = 320; // il lato lungo dell'immagine da studiare

  static int Main(string[] a) {
    try { return Fai(a); }
    catch (Exception e) {
      var x = e is AggregateException && e.InnerException != null ? e.InnerException : e;
      Console.WriteLine("{\"ok\":false,\"dice\":" + Js(x.Message) + "}");
      return 1;
    }
  }

  static int Fai(string[] a) {
    if (a.Length < 3) { Console.WriteLine("{\"ok\":false,\"dice\":\"uso: immagini.exe entrata uscita lato [orientamento]\"}"); return 2; }
    string entrata = a[0], uscita = a[1];
    int massimo = Math.Max(16, int.Parse(a[2], CultureInfo.InvariantCulture));
    int imposto = a.Length > 3 ? int.Parse(a[3], CultureInfo.InvariantCulture) : 0;

    byte[] dati = File.ReadAllBytes(entrata);
    var dentro = new InMemoryRandomAccessStream();
    using (var w = new DataWriter(dentro)) {
      w.WriteBytes(dati);
      Aspetta(w.StoreAsync());
      Aspetta(w.FlushAsync());
      w.DetachStream();
    }
    dentro.Seek(0);
    var dec = Aspetta(BitmapDecoder.CreateAsync(dentro));
    uint fotogrammi = dec.FrameCount;

    // il verso: quello dell'EXIF, oppure quello imposto (allora l'EXIF del file si ignora)
    bool gira = imposto >= 5 && imposto <= 8; // (5…8: larghezza e altezza si scambiano)
    uint pw = dec.PixelWidth, ph = dec.PixelHeight;
    uint ow = imposto > 0 ? (gira ? ph : pw) : dec.OrientedPixelWidth;
    uint oh = imposto > 0 ? (gira ? pw : ph) : dec.OrientedPixelHeight;
    double k = Math.Min(1.0, (double)massimo / Math.Max(ow, oh));
    var t = new BitmapTransform {
      ScaledWidth = (uint)Math.Max(1, Math.Round(pw * k)),
      ScaledHeight = (uint)Math.Max(1, Math.Round(ph * k)),
      InterpolationMode = BitmapInterpolationMode.Fant,
    };
    if (imposto > 0) Verso(t, imposto);
    var modo = imposto > 0 ? ExifOrientationMode.IgnoreExifOrientation : ExifOrientationMode.RespectExifOrientation;

    PixelDataProvider pd;
    try { pd = Aspetta(dec.GetPixelDataAsync(BitmapPixelFormat.Bgra8, BitmapAlphaMode.Straight, t, modo, ColorManagementMode.ColorManageToSRgb)); }
    catch { pd = Aspetta(dec.GetPixelDataAsync(BitmapPixelFormat.Bgra8, BitmapAlphaMode.Straight, t, modo, ColorManagementMode.DoNotColorManage)); }
    byte[] px = pd.DetachPixelData();

    // quanto è grande davvero quello che è uscito (girato o no): i pixel sono w × h × 4
    uint w0 = (uint)Math.Max(1, Math.Round(ow * k)), h0 = (uint)Math.Max(1, Math.Round(oh * k));
    if ((long)w0 * h0 * 4 != px.Length) { uint s = w0; w0 = h0; h0 = s; }
    if ((long)w0 * h0 * 4 != px.Length) throw new Exception("i pixel non tornano (" + px.Length + " byte per " + w0 + " × " + h0 + ")");

    bool alfa = false;
    for (int i = 3; i < px.Length; i += 4) if (px[i] < 255) { alfa = true; break; }

    var fuori = new InMemoryRandomAccessStream();
    BitmapEncoder enc;
    if (alfa) enc = Aspetta(BitmapEncoder.CreateAsync(BitmapEncoder.PngEncoderId, fuori));
    else {
      var q = new BitmapPropertySet();
      q.Add("ImageQuality", new BitmapTypedValue(0.9, PropertyType.Single));
      enc = Aspetta(BitmapEncoder.CreateAsync(BitmapEncoder.JpegEncoderId, fuori, q));
    }
    enc.SetPixelData(BitmapPixelFormat.Bgra8, alfa ? BitmapAlphaMode.Straight : BitmapAlphaMode.Ignore, w0, h0, 96, 96, px);
    Aspetta(enc.FlushAsync());
    string ext = alfa ? "png" : "jpg";
    File.WriteAllBytes(uscita + "." + ext, Leggi(fuori));

    // la piccola, in RGBA grezzo: la media di ogni quadretto (per dire se è trasparente basta e avanza)
    double kp = Math.Min(1.0, (double)PICCOLA / Math.Max(w0, h0));
    int mw = Math.Max(1, (int)Math.Round(w0 * kp)), mh = Math.Max(1, (int)Math.Round(h0 * kp));
    var mini = new byte[mw * mh * 4];
    for (int y = 0; y < mh; y++) {
      int y0 = (int)((long)y * h0 / mh), y1 = Math.Max(y0 + 1, (int)((long)(y + 1) * h0 / mh));
      for (int x = 0; x < mw; x++) {
        int x0 = (int)((long)x * w0 / mw), x1 = Math.Max(x0 + 1, (int)((long)(x + 1) * w0 / mw));
        long r = 0, g = 0, b = 0, al = 0, n = 0;
        for (int yy = y0; yy < y1; yy++) for (int xx = x0; xx < x1; xx++) {
          int j = (int)(((long)yy * w0 + xx) * 4);
          b += px[j]; g += px[j + 1]; r += px[j + 2]; al += px[j + 3]; n++;
        }
        int o = (y * mw + x) * 4;
        mini[o] = (byte)(r / n); mini[o + 1] = (byte)(g / n); mini[o + 2] = (byte)(b / n); mini[o + 3] = (byte)(al / n);
      }
    }
    File.WriteAllBytes(uscita + ".rgba", mini);

    string codec = "";
    try { codec = dec.DecoderInformation.FriendlyName; } catch { }
    Console.WriteLine("{\"ok\":true,\"w\":" + w0 + ",\"h\":" + h0 + ",\"ow\":" + ow + ",\"oh\":" + oh + ",\"ext\":\"" + ext
      + "\",\"mw\":" + mw + ",\"mh\":" + mh + ",\"fotogrammi\":" + fotogrammi + ",\"codec\":" + Js(codec) + "}");
    return 0;
  }

  // l'orientamento EXIF (1…8) come lo fa BitmapTransform: prima lo specchio, poi il giro in senso orario
  static void Verso(BitmapTransform t, int o) {
    switch (o) {
      case 2: t.Flip = BitmapFlip.Horizontal; break;
      case 3: t.Rotation = BitmapRotation.Clockwise180Degrees; break;
      case 4: t.Flip = BitmapFlip.Vertical; break;
      case 5: t.Flip = BitmapFlip.Horizontal; t.Rotation = BitmapRotation.Clockwise270Degrees; break;
      case 6: t.Rotation = BitmapRotation.Clockwise90Degrees; break;
      case 7: t.Flip = BitmapFlip.Horizontal; t.Rotation = BitmapRotation.Clockwise90Degrees; break;
      case 8: t.Rotation = BitmapRotation.Clockwise270Degrees; break;
    }
  }

  // le operazioni di WinRT si aspettano a mano: il csc del .NET Framework non sa farci await sopra
  static T Aspetta<T>(IAsyncOperation<T> op) {
    using (var fatto = new ManualResetEvent(false)) {
      op.Completed = (o, st) => fatto.Set();
      fatto.WaitOne();
    }
    if (op.Status == AsyncStatus.Error) throw op.ErrorCode;
    if (op.Status != AsyncStatus.Completed) throw new Exception("operazione annullata");
    return op.GetResults();
  }
  static void Aspetta(IAsyncAction op) {
    using (var fatto = new ManualResetEvent(false)) {
      op.Completed = (o, st) => fatto.Set();
      fatto.WaitOne();
    }
    if (op.Status == AsyncStatus.Error) throw op.ErrorCode;
    if (op.Status != AsyncStatus.Completed) throw new Exception("operazione annullata");
  }

  static byte[] Leggi(IRandomAccessStream s) {
    s.Seek(0);
    var b = new byte[s.Size];
    using (var r = new DataReader(s.GetInputStreamAt(0))) {
      Aspetta(r.LoadAsync((uint)s.Size));
      r.ReadBytes(b);
    }
    return b;
  }

  static string Js(string s) {
    var o = new System.Text.StringBuilder("\"");
    foreach (char c in s ?? "") {
      if (c == '"' || c == '\\') o.Append('\\').Append(c);
      else if (c < 32) o.Append("\\u").Append(((int)c).ToString("x4"));
      else o.Append(c);
    }
    return o.Append('"').ToString();
  }
}
