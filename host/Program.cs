// Estudio LT e Estudio GP-200 (nao oficiais): o mesmo programa, compilado com ou sem GP200. Serve a tela embutida so em 127.0.0.1 e abre o Edge em janela de aplicativo.
using System; using System.Collections.Generic; using System.Diagnostics; using System.IO; using System.Net; using System.Net.Sockets; using System.Reflection;
using System.IO.Compression; using System.Runtime.InteropServices; using System.Security.Cryptography; using System.Text; using System.Threading; using System.Windows.Forms; using Microsoft.Win32;
[assembly: AssemblyVersion("2.33.0.0")]
#if GP200
[assembly: AssemblyTitle("Estudio GP-200 (nao oficial)")] [assembly: AssemblyProduct("Estudio GP-200")] [assembly: AssemblyDescription("Editor independente para a GP-200")]
#else
[assembly: AssemblyTitle("Estudio LT (nao oficial)")] [assembly: AssemblyProduct("Estudio LT")] [assembly: AssemblyDescription("Editor independente para GP-200LT")]
#endif
static class Program {
#if GP200
  const string Title = "Estúdio GP-200 (não oficial)", Key = "EstudioGP200", Arq = "EstudioGP200", Feed = "gp200-win.txt", PortsTxt = "47210 a 47213"; static readonly int[] Ports = { 47210, 47211, 47212, 47213 };
#else
  const string Title = "Estúdio LT (não oficial)", Key = "EstudioLT", Arq = "EstudioLT", Feed = "lt-win.txt", PortsTxt = "47200 a 47203"; static readonly int[] Ports = { 47200, 47201, 47202, 47203 };
#endif
  static readonly Dictionary<string, string> Mime = new Dictionary<string, string> { {".html","text/html; charset=utf-8"},{".js","text/javascript; charset=utf-8"},{".css","text/css; charset=utf-8"},{".json","application/json; charset=utf-8"},{".txt","text/plain"},{".png","image/png"} };
  static volatile Dictionary<string, byte[]> Files; static volatile string conn = ""; static volatile Dictionary<string, string> Art = new Dictionary<string, string>();
  static string data, valeton, token, host; static int port, live; static long lastLive; static Process edge; static Form ui; static volatile bool quit; static bool noEdge;
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h); [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int n); [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);

  [STAThread] static int Main(string[] a) {
    if (a.Length >= 3 && (a[0] == "--vst" || (a[0] == "--vst-teste" && a.Length >= 4))) return Vst.Roda(a);
    args = a; int esp = Array.IndexOf(a, "--espera"), pid; if (esp >= 0 && esp + 1 < a.Length && int.TryParse(a[esp + 1], out pid)) try { using (var v = Process.GetProcessById(pid)) v.WaitForExit(15000); } catch { }   // o programa antigo, que acabou de ser trocado, ainda esta fechando
    data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), Key); string force = null; bool dry = false;
    for (int i = 0; i < a.Length; i++) { if (a[i] == "--data" && i + 1 < a.Length) data = Path.GetFullPath(a[++i]); else if (a[i] == "--valeton" && i + 1 < a.Length) force = a[++i]; else if (a[i] == "--atualizacoes" && i + 1 < a.Length) { string u = a[++i]; if (u.StartsWith("http://127.0.0.1:", StringComparison.Ordinal)) Base = u; /* so para os testes */ } else if (a[i] == "--no-window") noEdge = true; else if (a[i] == "--som-teste" && i + 1 < a.Length) Som.Teste = Path.GetFullPath(a[++i]); else if (a[i] == "--quiet") dry = true; }
    string id; using (var m5 = SHA256.Create()) id = BitConverter.ToString(m5.ComputeHash(Encoding.UTF8.GetBytes(data.ToLowerInvariant())), 0, 6).Replace("-", "");
    bool first; using (var mx = new Mutex(true, "Local\\" + Key + "_" + id, out first)) using (var ev = new EventWaitHandle(false, EventResetMode.AutoReset, "Local\\" + Key + "_show_" + id)) {
      if (!first) { ev.Set(); return 2; }
      try {
        Directory.CreateDirectory(data); LoadFiles(); UsePack(); valeton = force ?? FindValeton(); ScanArt();
        var rnd = new byte[24]; using (var g = RandomNumberGenerator.Create()) g.GetBytes(rnd); token = BitConverter.ToString(rnd).Replace("-", "");
        TcpListener l = null; foreach (int p in Ports) { try { l = new TcpListener(IPAddress.Loopback, p); l.ExclusiveAddressUse = true; l.Start(64); port = p; break; } catch (SocketException) { l = null; } }
        if (l == null) { Say("As portas internas " + PortsTxt + " estão em uso por outro programa. Feche outras janelas do Estúdio e tente novamente. Se persistir, reinicie o Windows.", dry); return 3; }
        host = "127.0.0.1:" + port; File.WriteAllText(Path.Combine(data, "port.txt"), port.ToString());
        new Thread(() => { while (!quit) { try { var c = l.AcceptTcpClient(); ThreadPool.QueueUserWorkItem(_ => Serve(c)); } catch { if (!quit) Thread.Sleep(50); } } }) { IsBackground = true }.Start();
        ThreadPool.SetMinThreads(24, 24);
        if (!noEdge && !OpenEdge()) { Say("Não consegui abrir a janela. Instale ou atualize o Microsoft Edge ou o Google Chrome pelo site oficial e abra o Estúdio novamente.", dry); return 4; }
        ui = new Form { ShowInTaskbar = false, FormBorderStyle = FormBorderStyle.None, Opacity = 0, Size = new System.Drawing.Size(1, 1), StartPosition = FormStartPosition.Manual, Location = new System.Drawing.Point(-3000, -3000) }; var hnd = ui.Handle;
        new Thread(() => { while (!quit) if (ev.WaitOne(500)) Front(); }) { IsBackground = true }.Start();
        long t0 = Environment.TickCount; lastLive = t0;
        var t = new System.Windows.Forms.Timer { Interval = 500 }; t.Tick += (s, e) => { if (Volatile.Read(ref live) > 0) { lastLive = Environment.TickCount; return; } bool gone = noEdge || edge == null || edge.HasExited; long idle = unchecked((int)(Environment.TickCount - (int)Interlocked.Read(ref lastLive))); if (!everLive && !noEdge && idle > 90000) { t.Stop(); Say("A janela não respondeu. Feche o Estúdio, atualize o Edge ou Chrome e abra novamente. Se persistir, informe a versão do Windows e do navegador.", dry); Application.ExitThread(); } else if (gone && idle > (everLive ? 4000 : 90000)) Application.ExitThread(); }; t.Start();
        Application.Run(); quit = true; l.Stop(); return 0;
      } catch (Exception e) { Say("Falha ao iniciar: " + e.Message + Environment.NewLine + (e is IOException || e is UnauthorizedAccessException ? "Confira o espaço e a permissão de escrita em " + data : "Abra o Edge ou Chrome uma vez, feche e tente novamente. Se persistir, envie esta mensagem ao suporte."), dry); return 1; } finally { quit = true; mx.ReleaseMutex(); }
    }
  }
  static volatile bool everLive; static string[] args;
  static void Say(string t, bool dry) { if (dry) Console.Error.WriteLine(t); else MessageBox.Show(t, Title, MessageBoxButtons.OK, MessageBoxIcon.Warning); }
  // ---- atualizacao: o .exe inteiro (Programa) ou, se a pasta nao deixar, so o conteudo (Update). Vem do nosso GitHub quando a pessoa clica, conferido por SHA-256.
  const int Level = 2; const string Site = "https://github.com/megpietro3-blip/estudio-gp200lt/releases/latest"; static string Base = "https://raw.githubusercontent.com/megpietro3-blip/estudio-gp200lt/atualizacoes/";
  static readonly string BuiltIn = Assembly.GetExecutingAssembly().GetName().Version.ToString(2); static volatile string ver = BuiltIn; static readonly object upLock = new object();
  static string PackDir { get { return Path.Combine(data, "versao"); } }
  static string Sha(byte[] b) { using (var h = SHA256.Create()) return BitConverter.ToString(h.ComputeHash(b)).Replace("-", "").ToLowerInvariant(); }
  /** "versao nivel arquivo sha256" */
  static string[] Line(string t) { var p = (t ?? "").Trim().Split(' '); Version v; int n; if (p.Length != 4 || !Version.TryParse(p[0], out v) || !int.TryParse(p[1], out n) || p[3].Length != 64 || p[2].IndexOfAny(new[] { '/', '\\', ':', '?', '#', '%' }) >= 0 || !p[2].EndsWith(".zip", StringComparison.Ordinal)) return null; return p; }
  static bool Newer(string a, string b) { return Version.Parse(a) > Version.Parse(b); }
  static byte[] Fetch(string name, int max, int ms) { ServicePointManager.SecurityProtocol = (SecurityProtocolType)3072; var q = (HttpWebRequest)WebRequest.Create(Base + name); q.UserAgent = "Estudio"; q.Timeout = ms; q.ReadWriteTimeout = ms; q.CachePolicy = new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.NoCacheNoStore);
    using (var r = q.GetResponse()) using (var s = r.GetResponseStream()) using (var m = new MemoryStream()) { var b = new byte[65536]; int n; while ((n = s.Read(b, 0, b.Length)) > 0) { m.Write(b, 0, n); if (m.Length > max) throw new InvalidDataException("arquivo grande demais"); } return m.ToArray(); } }
  static Dictionary<string, byte[]> Unpack(byte[] zip) { var d = new Dictionary<string, byte[]>(); long sum = 0;
    using (var z = new ZipArchive(new MemoryStream(zip), ZipArchiveMode.Read)) foreach (var e in z.Entries) { if (e.Name.Length == 0 || e.Name != e.FullName || !Mime.ContainsKey(Path.GetExtension(e.Name))) throw new InvalidDataException("conteúdo inesperado"); sum += e.Length; if (sum > 60000000) throw new InvalidDataException("arquivo grande demais"); using (var s = e.Open()) using (var m = new MemoryStream()) { s.CopyTo(m); d["/" + e.Name] = m.ToArray(); } }
    foreach (string n in new[] { "/index.html", "/app.js", "/app.css", "/core.js", "/guard.js", "/catalog.json", "/drums.json" }) if (!d.ContainsKey(n)) throw new InvalidDataException("faltam arquivos"); return d; }
  static void DropPack() { try { if (Directory.Exists(PackDir)) foreach (string n in new[] { "pacote.txt", "pacote.zip", "tentando.txt" }) File.Delete(Path.Combine(PackDir, n)); } catch { } }
  /** Usa a versao baixada, se for mais nova que a do .exe e inteira. Se ela nao abriu duas vezes seguidas, volta para a do .exe. */
  static void UsePack() { try { string t = Path.Combine(PackDir, "pacote.txt"), y = Path.Combine(PackDir, "tentando.txt"); if (!File.Exists(t)) return; var p = Line(File.ReadAllText(t)); byte[] z = File.ReadAllBytes(Path.Combine(PackDir, "pacote.zip"));
      int tries = File.Exists(y) ? File.ReadAllText(y).Length : 0; if (p == null || int.Parse(p[1]) > Level || !Newer(p[0], BuiltIn) || Sha(z) != p[3] || tries >= 2) { DropPack(); return; } var f = Finish(Unpack(z)); File.WriteAllText(y, new string('x', tries + 1)); Files = f; conn = Conn(f); ver = p[0]; } catch { DropPack(); } }
  /** Enderecos de internet que a tela pode usar: vem no index.html de cada versao, para uma versao nova nao precisar de outro .exe. So https://nome (e a IA local em http://localhost:* ou http://127.0.0.1:*), no maximo 12. */
  static string Conn(Dictionary<string, byte[]> f) { var o = new StringBuilder(); var m = System.Text.RegularExpressions.Regex.Match(Encoding.UTF8.GetString(f["/index.html"]), "<meta name=\"conexoes\" content=\"([^\"]*)\">"); if (m.Success) { int k = 0; foreach (string u in m.Groups[1].Value.Split(' ')) if (k < 12 && (System.Text.RegularExpressions.Regex.IsMatch(u, @"\Ahttps://[a-z0-9-]+(\.[a-z0-9-]+)+\z") || u == "http://localhost:*" || u == "http://127.0.0.1:*")) { o.Append(' ').Append(u); k++; } } return o.ToString(); }
  static byte[] Look() { string e; try { var p = Line(Encoding.ASCII.GetString(Fetch(Feed, 1000, 8000))); if (p == null) e = "resposta estranha"; else { bool n = Newer(p[0], ver); return Encoding.UTF8.GetBytes("{\"exe\":" + Js(BuiltIn) + ",\"atual\":" + Js(ver) + ",\"nova\":" + (n ? Js(p[0]) : "null") + ",\"pode\":" + (int.Parse(p[1]) <= Level ? "true" : "false") + "}"); } } catch { e = "sem internet"; } return Encoding.UTF8.GetBytes("{\"exe\":" + Js(BuiltIn) + ",\"atual\":" + Js(ver) + ",\"nova\":null,\"err\":" + Js(e) + "}"); }
  static byte[] Update() { lock (upLock) try { string t = Encoding.ASCII.GetString(Fetch(Feed, 1000, 8000)).Trim(); var p = Line(t); if (p == null || int.Parse(p[1]) > Level || !Newer(p[0], ver)) throw new InvalidDataException("não há versão nova para este programa"); byte[] z = Fetch(p[2], 30000000, 30000); if (Sha(z) != p[3]) throw new InvalidDataException("o arquivo chegou diferente do esperado"); var f = Finish(Unpack(z));
      Directory.CreateDirectory(PackDir); DropPack(); File.WriteAllBytes(Path.Combine(PackDir, "pacote.zip"), z); File.WriteAllText(Path.Combine(PackDir, "tentando.txt"), "x"); File.WriteAllText(Path.Combine(PackDir, "pacote.txt"), t); Files = f; conn = Conn(f); ver = p[0]; return Encoding.UTF8.GetBytes("{\"ok\":true}"); } catch (Exception e) { return Encoding.UTF8.GetBytes("{\"ok\":false,\"err\":" + Js(e is WebException ? "a internet falhou" : e.Message) + "}"); } }
  // o Windows deixa mudar o nome de um .exe aberto, so nao deixa apagar: o antigo vira ".antigo" e sai quando o novo abrir
  static string Eu { get { return Assembly.GetExecutingAssembly().Location; } }
  static byte[] Programa() { lock (upLock) { string novo = null; try {
      var p = Line(Encoding.ASCII.GetString(Fetch(Feed.Replace(".txt", "-exe.txt"), 1000, 8000))); if (p == null || !Newer(p[0], BuiltIn)) throw new InvalidDataException("não há programa novo");
      byte[] z = Fetch(p[2], 30000000, 60000), x; if (Sha(z) != p[3]) throw new InvalidDataException("o arquivo chegou diferente do esperado");
      using (var a = new ZipArchive(new MemoryStream(z), ZipArchiveMode.Read)) { if (a.Entries.Count != 1 || a.Entries[0].FullName != Arq + ".exe" || a.Entries[0].Length > 30000000) throw new InvalidDataException("conteúdo inesperado"); using (var s = a.Entries[0].Open()) using (var m = new MemoryStream()) { s.CopyTo(m); x = m.ToArray(); } }
      string eu = Eu, pasta = Path.GetDirectoryName(eu), fim = Path.Combine(pasta, System.Text.RegularExpressions.Regex.Replace(Path.GetFileName(eu), @"^(GP-200(LT)?-Windows)-\d+(\.\d+)+( ?\(\d+\))?\.exe$", "$1.exe")); if (fim != eu && File.Exists(fim)) fim = eu;   // nome sem versao: nao fica dizendo 2.11 para sempre
      novo = eu + ".novo"; File.WriteAllBytes(novo, x); var n = AssemblyName.GetAssemblyName(novo); if (n.Name != Arq || n.Version.ToString(2) != p[0]) throw new InvalidDataException("conteúdo inesperado");
      string velho = eu + ".antigo"; File.Delete(velho); File.Move(eu, velho); try { File.Move(novo, fim); } catch { File.Move(velho, eu); throw; }
      var l = new StringBuilder("--espera " + Process.GetCurrentProcess().Id + " --antigo \"" + velho + "\""); for (int i = 0; i < args.Length; i++) if (args[i] == "--espera" || args[i] == "--antigo") i++; else l.Append(" \"").Append(args[i]).Append('"');
      try { Process.Start(new ProcessStartInfo(fim, l.ToString()) { UseShellExecute = false }).Dispose(); } catch { File.Delete(fim); File.Move(velho, eu); throw; }
      new Thread(() => { Thread.Sleep(700); try { if (edge != null && !edge.HasExited) { edge.CloseMainWindow(); if (!edge.WaitForExit(4000)) edge.Kill(); } } catch { } ui.BeginInvoke((MethodInvoker)Application.ExitThread); }) { IsBackground = true }.Start();
      return Encoding.UTF8.GetBytes("{\"ok\":true}"); }
    catch (Exception e) { try { if (novo != null) File.Delete(novo); } catch { } return Encoding.UTF8.GetBytes("{\"ok\":false,\"err\":" + Js(e is WebException ? "a internet falhou" : e is UnauthorizedAccessException || e.GetType() == typeof(IOException) ? "o Windows não deixou trocar o arquivo nesta pasta" : e.Message) + "}"); } } }
  /** Depois que a tela nova abriu: tira o .exe que foi trocado. So o arquivo que nos mesmos renomeamos, na nossa pasta. */
  static void Limpa() { int i = Array.IndexOf(args, "--antigo"); if (i < 0 || i + 1 >= args.Length) return; string v = args[i + 1]; if (!v.EndsWith(".exe.antigo", StringComparison.OrdinalIgnoreCase) || !string.Equals(Path.GetDirectoryName(v), Path.GetDirectoryName(Eu), StringComparison.OrdinalIgnoreCase)) return; try { File.Delete(v); } catch { } }
  static void LoadFiles() { var f = new Dictionary<string, byte[]>(); var asm = Assembly.GetExecutingAssembly(); foreach (string n in asm.GetManifestResourceNames()) { if (!Mime.ContainsKey(Path.GetExtension(n))) continue; using (var s = asm.GetManifestResourceStream(n)) using (var m = new MemoryStream()) { s.CopyTo(m); f["/" + n] = m.ToArray(); } } Files = Finish(f); conn = Conn(f); }
  static Dictionary<string, byte[]> Finish(Dictionary<string, byte[]> f) {
#if GP200
    f["/data.js"] = Encoding.UTF8.GetBytes("window.APPDATA={win:1,catalog:" + Encoding.UTF8.GetString(f["/catalog.json"]) + ",drums:" + Encoding.UTF8.GetString(f["/drums.json"]) + "};");
    f["/index.html"] = Encoding.UTF8.GetBytes(Encoding.UTF8.GetString(f["/index.html"]).Replace("<!--DATA-->", "<script src=\"/data.js\"></script>"));
#endif
    f["/"] = f["/index.html"]; return f; }

  // ---- pasta da Valeton: so leitura
  static bool IsValeton(string d) { try { return !string.IsNullOrEmpty(d) && Directory.Exists(Path.Combine(d, @"Resource\GP-200\effects_bg")); } catch { return false; } }
  static string FindValeton() {
    var c = new List<string>(); try { c.Add(File.ReadAllText(Path.Combine(data, "valeton.txt")).Trim()); } catch { }
    foreach (var r in new[] { Registry.LocalMachine, Registry.CurrentUser }) foreach (string k in new[] { @"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall", @"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall" }) try { using (var u = r.OpenSubKey(k)) { if (u == null) continue; foreach (string s in u.GetSubKeyNames()) using (var x = u.OpenSubKey(s)) { string n = (x == null ? null : x.GetValue("DisplayName") as string) ?? ""; if (n.IndexOf("GP-200", StringComparison.OrdinalIgnoreCase) < 0) continue; string d = x.GetValue("InstallLocation") as string; if (!string.IsNullOrEmpty(d)) c.Add(d.Trim('"')); } } } catch { }
    foreach (var d in DriveInfo.GetDrives()) if (d.DriveType == DriveType.Fixed) foreach (string p in new[] { "Program Files", "Program Files (x86)" }) c.Add(Path.Combine(d.Name, p, "Valeton", "GP-200"));
    foreach (string d in c) if (IsValeton(d)) return Path.GetFullPath(d); return null;
  }
  static void ScanArt() {
    var r = new Dictionary<string, string>(); if (!IsValeton(valeton)) { valeton = null; Art = r; return; } string b = Path.Combine(valeton, @"Resource\GP-200");
    try { foreach (string d in Directory.GetDirectories(Path.Combine(b, "effects_bg"))) foreach (string f in Directory.GetFiles(d, "*.png")) r["fx:" + Path.GetFileName(d) + "/" + Path.GetFileNameWithoutExtension(f)] = f; } catch { }
    try { foreach (string f in Directory.GetFiles(Path.Combine(b, "Knob"), "*.png")) r["knob:" + Path.GetFileNameWithoutExtension(f)] = f; } catch { }
    try { foreach (string f in Directory.GetFiles(Path.Combine(b, "Background"), "chain_icon_*.png")) r["chain:" + Path.GetFileNameWithoutExtension(f).Substring(11)] = f; } catch { }
    Art = r;
  }
  static string Exe() { if (valeton == null) return null; string e = Path.Combine(valeton, "GP-200.exe"); return File.Exists(e) ? e : null; }

  // ---- janela
  static string FindBrowser() { foreach (string n in new[] { "msedge.exe", "chrome.exe" }) { foreach (var r in new[] { Registry.LocalMachine, Registry.CurrentUser }) try { using (var k = r.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + n)) { string p = k == null ? null : k.GetValue(null) as string; if (p != null && File.Exists(p.Trim('"'))) return p.Trim('"'); } } catch { }
      foreach (var f in new[] { Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.ProgramFiles, Environment.SpecialFolder.LocalApplicationData }) { string p = Path.Combine(Environment.GetFolderPath(f), n[0] == 'm' ? @"Microsoft\Edge\Application\msedge.exe" : @"Google\Chrome\Application\chrome.exe"); if (File.Exists(p)) return p; } } return null; }
  static bool OpenEdge() { string b = FindBrowser(); if (b == null) return false;
    edge = Process.Start(new ProcessStartInfo(b, "--app=http://" + host + "/ --user-data-dir=\"" + Path.Combine(data, "janela") + "\" --window-size=1750,940 --no-first-run --no-default-browser-check --disable-background-mode --disable-sync --disable-extensions --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows") { UseShellExecute = false }); return edge != null; }
  static void Front() { try { if (edge == null) return; if (edge.HasExited) { if (Volatile.Read(ref live) == 0) OpenEdge(); return; } edge.Refresh(); IntPtr h = edge.MainWindowHandle; if (h != IntPtr.Zero) { if (IsIconic(h)) ShowWindow(h, 9); SetForegroundWindow(h); } } catch { } }

  // ---- HTTP
  static void Serve(TcpClient c) { try { using (c) { c.ReceiveTimeout = 8000; c.SendTimeout = 15000; c.NoDelay = true; var s = c.GetStream();
      var buf = new byte[16384]; int n = 0, end = -1; while (end < 0) { if (n == buf.Length) return; int r = s.Read(buf, n, buf.Length - n); if (r <= 0) return; n += r; for (int i = Math.Max(0, n - r - 3); i + 3 < n; i++) if (buf[i] == 13 && buf[i + 1] == 10 && buf[i + 2] == 13 && buf[i + 3] == 10) { end = i; break; } }
      string[] ln = Encoding.ASCII.GetString(buf, 0, end).Split(new[] { "\r\n" }, StringSplitOptions.None), rq = ln[0].Split(' '); if (rq.Length != 3) { Send(s, 400, null, null); return; }
      var h = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase); for (int i = 1; i < ln.Length; i++) { int k = ln[i].IndexOf(':'); if (k > 0) { string key = ln[i].Substring(0, k).Trim(); if (h.ContainsKey(key)) { Send(s, 400, null, null); return; } h[key] = ln[i].Substring(k + 1).Trim(); } }
      string v; if (!h.TryGetValue("Host", out v) || v != host) { Send(s, 403, null, null); return; }
      if (h.TryGetValue("Origin", out v) && v != "http://" + host) { Send(s, 403, null, null); return; }
      if (rq[0] == "GET" && rq[1].StartsWith("/t3k/volta", StringComparison.Ordinal) && !h.ContainsKey("Origin")) { T3kVolta(s, rq[1]); return; }   // a volta do login do TONE3000 vem do navegador do sistema (outro site): so guarda o codigo da URL
      if (h.TryGetValue("Sec-Fetch-Site", out v) && v != "same-origin" && v != "none") { Send(s, 403, null, null); return; }
      string path = rq[1]; int q = path.IndexOf('?'); if (q >= 0) path = path.Substring(0, q);
      if (rq[0] == "GET") Get(s, path); else if (rq[0] == "POST") { if (!h.TryGetValue("X-Token", out v) || v != token || !h.ContainsKey("Origin")) { Send(s, 403, null, null); return; } if (path == "/api/vst") { int cl; if (!h.TryGetValue("Content-Length", out v) || !int.TryParse(v, out cl) || cl < 4 || cl > 40000000) { Send(s, 400, null, null); return; } var bd = new byte[cl]; int k = Math.Min(cl, n - end - 4); Array.Copy(buf, end + 4, bd, 0, k); while (k < cl) { int r = s.Read(bd, k, cl - k); if (r <= 0) return; k += r; } Plugin(s, bd); return; } if (path.StartsWith("/api/som/", StringComparison.Ordinal)) { h.TryGetValue("X-Som", out v); Audio(s, path, v); return; } if (path == "/api/abre") { int cl; if (!h.TryGetValue("Content-Length", out v) || !int.TryParse(v, out cl) || cl < 8 || cl > 4096) { Send(s, 400, null, null); return; } var bd = new byte[cl]; int k = Math.Min(cl, n - end - 4); Array.Copy(buf, end + 4, bd, 0, k); while (k < cl) { int r = s.Read(bd, k, cl - k); if (r <= 0) return; k += r; } Abre(s, Encoding.UTF8.GetString(bd)); return; } Post(s, path); } else Send(s, 405, null, null);
    } } catch { } }
  static void Get(Stream s, string p) {
    byte[] b; if (Files.TryGetValue(p, out b)) { Send(s, 200, Mime[p == "/" ? ".html" : Path.GetExtension(p)], b); return; }
    if (p.StartsWith("/art/", StringComparison.Ordinal)) { string f; if (Art.TryGetValue(Uri.UnescapeDataString(p.Substring(5)), out f) && File.Exists(f)) Send(s, 200, "image/png", File.ReadAllBytes(f)); else Send(s, 404, null, null); return; }
    if (p == "/api/status") { var o = new StringBuilder("{\"ver\":" + Js(ver) + ",\"token\":\"" + token + "\",\"vst\":true,\"som\":true,\"exe\":" + (Exe() != null ? "true" : "false") + ",\"dir\":" + (valeton == null ? "null" : Js(valeton)) + ",\"art\":["); bool f = true; foreach (string k in Art.Keys) { if (!f) o.Append(','); f = false; o.Append(Js(k)); } Send(s, 200, Mime[".json"], Encoding.UTF8.GetBytes(o + "]}")); return; }
    if (p == "/api/update") { Send(s, 200, Mime[".json"], Look()); return; }
    if (p == "/api/t3k") { string r; lock (t3kLock) { r = t3k; t3k = null; } Send(s, 200, Mime[".json"], Encoding.UTF8.GetBytes(r ?? "{}")); return; }
    if (p == "/api/alive") { byte[] hd = Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: text/plain\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n"), dot = { 46 }; s.Write(hd, 0, hd.Length); everLive = true; Interlocked.Increment(ref live); try { while (!quit) { s.Write(dot, 0, 1); Thread.Sleep(1000); } } finally { Interlocked.Decrement(ref live); } return; }
    Send(s, 404, null, null);
  }
  // ---- TONE3000: o login abre no navegador do sistema e volta para /t3k/volta. O programa so abre enderecos https do proprio TONE3000.
  static readonly object t3kLock = new object(); static string t3k;
  static void Abre(Stream s, string u) { bool ok = false; Uri x; if (Uri.TryCreate(u.Trim(), UriKind.Absolute, out x) && x.Scheme == "https" && (x.Host == "www.tone3000.com" || x.Host == "tone3000.com") && x.UserInfo.Length == 0 && x.IsDefaultPort) try { Process.Start(new ProcessStartInfo(x.AbsoluteUri) { UseShellExecute = true }); ok = true; } catch { } Send(s, 200, Mime[".json"], Encoding.UTF8.GetBytes("{\"ok\":" + (ok ? "true" : "false") + "}")); }
  static void T3kVolta(Stream s, string raw) { var o = new StringBuilder("{"); var vistos = new HashSet<string>(); int q = raw.IndexOf('?'); if (q >= 0) foreach (string par in raw.Substring(q + 1).Split('&')) { int e = par.IndexOf('='); string k = e < 0 ? par : par.Substring(0, e), v; try { v = e < 0 ? "" : Uri.UnescapeDataString(par.Substring(e + 1).Replace('+', ' ')); } catch { continue; } if ((k == "code" || k == "state" || k == "tone_id" || k == "canceled" || k == "error") && v.Length <= 2048 && vistos.Add(k)) { if (o.Length > 1) o.Append(','); o.Append(Js(k)).Append(':').Append(Js(v)); } } o.Append('}'); lock (t3kLock) t3k = o.ToString();
    Send(s, 200, Mime[".html"], Encoding.UTF8.GetBytes("<!DOCTYPE html><meta charset=\"utf-8\"><title>Est\u00fadio</title><body style=\"font:16px sans-serif;background:#111;color:#eee;text-align:center;padding:40px\"><h2>Pronto</h2><p>Pode fechar esta aba e voltar ao programa.</p>")); }
  // ---- abre um plugin em outro processo (Vst.cs) e devolve o audio de teste ja processado. So a pessoa escolhe o arquivo, na janela do Windows.
  static int abrindo;
  static void Plugin(Stream s, byte[] som) { Action<string> no = e => Send(s, 200, Mime[".json"], Encoding.UTF8.GetBytes("{\"err\":" + (e == null ? "null" : Js(e)) + "}")); if (Interlocked.CompareExchange(ref abrindo, 1, 0) != 0) { no("já há um plugin aberto. Feche a janela dele primeiro"); return; }
    string d = Path.Combine(data, "plugin"), a = Path.Combine(d, "entra.raw"), b = Path.Combine(d, "sai.raw"); try { Directory.CreateDirectory(d); File.WriteAllBytes(a, som); File.Delete(b); File.Delete(b + ".txt"); using (var p = Process.Start(new ProcessStartInfo(Assembly.GetExecutingAssembly().Location, "--vst \"" + a + "\" \"" + b + "\"") { UseShellExecute = false })) { while (!p.WaitForExit(500)) if (quit) { p.Kill(); return; }
        string t = File.Exists(b + ".txt") ? File.ReadAllText(b + ".txt") : ""; if (p.ExitCode == 5) no(null); else if (p.ExitCode == 0 && File.Exists(b)) { byte[] nm = Encoding.UTF8.GetBytes(t), y = File.ReadAllBytes(b), o = new byte[4 + nm.Length + y.Length]; BitConverter.GetBytes(nm.Length).CopyTo(o, 0); nm.CopyTo(o, 4); y.CopyTo(o, 4 + nm.Length); Send(s, 200, "application/octet-stream", o); } else no(p.ExitCode == 6 && t != "" ? t : "este plugin travou e foi fechado. O programa continua normal. Use o caminho da gravação para copiar ele"); } }
    catch (IOException) { } catch (Exception e) { no(e.Message); } finally { foreach (string f in new[] { a, b, b + ".txt" }) try { File.Delete(f); } catch { } Interlocked.Exchange(ref abrindo, 0); } }
  // ---- Estudio: ouve a pedaleira direto do Windows (Som.cs). So enquanto a tela pede; fecha junto com ela.
  static void Audio(Stream s, string p, string v) {
    if (p == "/api/som/lista") { string j; try { j = Som.ListaJson(Js); } catch (Exception e) { j = "{\"ok\":false,\"err\":" + Js(e.Message) + "}"; } Send(s, 200, Mime[".json"], Encoding.UTF8.GetBytes(j)); return; }
    if (p == "/api/som/ajusta") { Send(s, 200, Mime[".json"], Encoding.UTF8.GetBytes("{\"ok\":" + (Som.Ajusta(v) ? "true" : "false") + "}")); return; }
    if (p == "/api/som/ouve") { byte[] hd = Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: application/octet-stream\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n\r\n"); s.Write(hd, 0, hd.Length); Som.Ouve(s, v, Js, () => quit); return; }
    Send(s, 404, null, null);
  }
  static void Post(Stream s, string p) {
    if (p == "/api/update") { Send(s, 200, Mime[".json"], Update()); return; }
    if (p == "/api/programa") { Send(s, 200, Mime[".json"], Programa()); return; }
    if (p == "/api/ok") { Limpa(); try { File.Delete(Path.Combine(PackDir, "tentando.txt")); } catch { } Send(s, 200, Mime[".json"], Encoding.UTF8.GetBytes("{\"ok\":true}")); return; }
    if (p == "/api/site") { try { Process.Start(new ProcessStartInfo(Site) { UseShellExecute = true }); } catch { } Send(s, 200, Mime[".json"], Encoding.UTF8.GetBytes("{\"ok\":true}")); return; }
    if (p == "/api/pick") { string r = "{\"ok\":false}"; ui.Invoke((MethodInvoker)delegate { using (var d = new FolderBrowserDialog { Description = "Escolha a pasta do programa GP-200 da Valeton", ShowNewFolderButton = false }) { ui.Activate(); if (d.ShowDialog(ui) == DialogResult.OK) { if (IsValeton(d.SelectedPath)) { File.WriteAllText(Path.Combine(data, "valeton.txt"), d.SelectedPath); valeton = d.SelectedPath; ScanArt(); r = "{\"ok\":true}"; } else r = "{\"ok\":false,\"msg\":\"Esta pasta não tem as figuras da GP-200.\"}"; } } }); Send(s, 200, Mime[".json"], Encoding.UTF8.GetBytes(r)); return; }
    if (p == "/api/open-valeton") { bool ok = false; string e = Exe(); if (e != null) try { Process.Start(new ProcessStartInfo(e) { WorkingDirectory = valeton, UseShellExecute = true }); ok = true; } catch { } Send(s, 200, Mime[".json"], Encoding.UTF8.GetBytes("{\"ok\":" + (ok ? "true" : "false") + "}")); return; }
    Send(s, 404, null, null);
  }
  static string Js(string t) { var o = new StringBuilder("\""); foreach (char c in t) { if (c == '"' || c == '\\' || c < 32 || c > 126) o.AppendFormat("\\u{0:x4}", (int)c); else o.Append(c); } return o + "\""; }
  static void Send(Stream s, int code, string mime, byte[] b) { b = b ?? new byte[0]; string st = code == 200 ? "OK" : code == 403 ? "Forbidden" : code == 404 ? "Not Found" : "Error";
    byte[] h = Encoding.ASCII.GetBytes("HTTP/1.1 " + code + " " + st + "\r\nContent-Type: " + (mime ?? "text/plain") + "\r\nContent-Length: " + b.Length + "\r\nCache-Control: " + (mime == "image/png" ? "private, max-age=3600" : "no-store") + "\r\nX-Content-Type-Options: nosniff\r\nX-Frame-Options: DENY\r\nReferrer-Policy: no-referrer\r\nCross-Origin-Resource-Policy: same-origin\r\nContent-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; media-src 'self' blob:; connect-src 'self'" + conn + "; worker-src 'self' blob:; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'\r\nPermissions-Policy: midi=(self), microphone=(self)\r\nConnection: close\r\n\r\n"); s.Write(h, 0, h.Length); s.Write(b, 0, b.Length); s.Flush(); }
}
