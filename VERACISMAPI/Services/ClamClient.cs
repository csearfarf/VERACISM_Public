using System.Net.Sockets;
using System.Text;
using VERACISMAPI.Models;



namespace VERACISMAPI.Services
{
  public static class ClamClient
  {
    public static async Task<ScanResult> ScanPathAsync(
        Stream src, string fileName, ClamConfig cfg, CancellationToken ct = default)
    {
      Directory.CreateDirectory(cfg.TempDir);

      var safeName = Path.GetFileName(fileName);
      var tempPath = Path.Combine(cfg.TempDir, $"{Guid.NewGuid():N}_{safeName}");

      // Write upload to a temp file for SCAN
      using (var fs = File.Create(tempPath, 81920, FileOptions.Asynchronous))
      {
        await src.CopyToAsync(fs, 81920, ct);
        await fs.FlushAsync(ct);
      }

      try
      {
        using var client = new TcpClient { NoDelay = true };
        await client.ConnectAsync(cfg.Host, cfg.Port, ct);
        await using var net = client.GetStream();

        var terminator = cfg.UseNewlineTerminator ? "\n" : "\0";
        var cmd = Encoding.ASCII.GetBytes($"SCAN {tempPath}{terminator}");
        await net.WriteAsync(cmd, ct);

        using var reader = new StreamReader(net, Encoding.ASCII, false, 256, leaveOpen: true);
        var line = await reader.ReadLineAsync(ct) ?? string.Empty;

        // Sanitize raw response — strip server path, show only filename
        // ClamAV returns: "C:\path\to\file: OK" or "C:\path\to\file: SigName FOUND"
        var sanitized = line;
        var lastColon = line.LastIndexOf(':');
        if (lastColon > 2) // must be after "C:" drive letter
        {
          var pathPart = line[..lastColon].Trim();
          var resultPart = line[lastColon..];
          var fileNameOnly = Path.GetFileName(pathPart);
          // Strip GUID prefix (e.g. "5cad108ce9eb4e92a28cb6bf11b1b52b_no-image.jpg" → "no-image.jpg")
          var underscoreIdx = fileNameOnly.IndexOf('_');
          if (underscoreIdx == 32) // 32-char hex GUID
            fileNameOnly = fileNameOnly[(underscoreIdx + 1)..];
          sanitized = fileNameOnly + resultPart;
        }

        var infected = line.EndsWith("FOUND", StringComparison.OrdinalIgnoreCase);
        string? sig = null;
        if (infected)
        {
          // "C:\path\file: <Sig> FOUND"
          var parts = line.Split(new[] { ':', ' ' }, StringSplitOptions.RemoveEmptyEntries);
          if (parts.Length >= 3) sig = parts[^2];
        }

        return new ScanResult(infected, sig, sanitized);
      }
      finally
      {
        try { if (File.Exists(tempPath)) File.Delete(tempPath); } catch { }
      }
    }

    public static async Task<bool> PingAsync(ClamConfig cfg, CancellationToken ct = default)
    {
      using var client = new TcpClient { NoDelay = true };
      await client.ConnectAsync(cfg.Host, cfg.Port, ct);
      await using var net = client.GetStream();
      await net.WriteAsync(Encoding.ASCII.GetBytes("PING\n"), ct);
      using var r = new StreamReader(net, Encoding.ASCII, false, 128, leaveOpen: true);
      var line = await r.ReadLineAsync(ct);
      return string.Equals(line, "PONG", StringComparison.OrdinalIgnoreCase);
    }
  }
}
