using System.Diagnostics;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api/admin/clamav")]
[Authorize(Policy = "AdminOnly")]
public class ClamavController : ControllerBase
{
    private readonly ClamConfig _cfg;
    private readonly DatabaseConfig _db;
    private readonly ILogger<ClamavController> _logger;

    public ClamavController(ClamConfig cfg, DatabaseConfig db, ILogger<ClamavController> logger)
    {
        _cfg    = cfg;
        _db     = db;
        _logger = logger;
    }

    // ── POST /api/admin/clamav/start ─────────────────────────────────

    [HttpPost("start")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> StartDaemon(CancellationToken ct)
    {
        // Already running?
        if (await PingClamdAsync(ct))
            return Ok(new { alreadyRunning = true, started = true, message = "ClamAV daemon is already running." });

        var clamdExe = Path.Combine(_cfg.InstallDir, "clamd.exe");
        if (!System.IO.File.Exists(clamdExe))
            return StatusCode(503, new { error = "clamd.exe not found. Check ClamAv:InstallDir in appsettings." });

        var confPath = Path.Combine(_cfg.InstallDir, "clamd.conf");
        var psi = new ProcessStartInfo
        {
            FileName         = clamdExe,
            Arguments        = System.IO.File.Exists(confPath) ? $"--config-file=\"{confPath}\"" : "",
            UseShellExecute  = false,
            CreateNoWindow   = true,
            WorkingDirectory = _cfg.InstallDir
        };

        try
        {
            Process.Start(psi);
            _logger.LogInformation("clamd.exe launched from {InstallDir}", _cfg.InstallDir);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to start clamd.exe");
            return StatusCode(503, new { error = $"Failed to launch clamd.exe: {ex.Message}" });
        }

        // Poll up to 20 s for daemon to become reachable
        for (var i = 0; i < 20; i++)
        {
            await Task.Delay(1000, ct);
            if (await PingClamdAsync(ct))
            {
                _logger.LogInformation("clamd daemon reachable after {Sec}s", i + 1);
                return Ok(new { alreadyRunning = false, started = true, message = "ClamAV daemon started successfully." });
            }
        }

        return Ok(new
        {
            alreadyRunning = false,
            started        = false,
            message        = "clamd.exe was launched but is still initializing (loading signatures). Refresh status in a moment."
        });
    }

    // ── GET /api/admin/clamav/status ──────────────────────────────────

    [HttpGet("status")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetStatus(CancellationToken ct)
    {
        var clamdRunning = await PingClamdAsync(ct);
        var version      = clamdRunning ? await GetClamdVersionAsync(ct) : "Offline";
        var dbMeta       = await GetDbMetaAsync(ct);
        var stats        = await GetScanStatsAsync(ct);

        return Ok(new
        {
            engine = new
            {
                status       = clamdRunning ? "Online" : "Offline",
                version,
                clamdRunning
            },
            signatureDatabase = dbMeta,
            scanStats         = stats
        });
    }

    // ── POST /api/admin/clamav/update-signatures ──────────────────────

    [HttpPost("update-signatures")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> UpdateSignatures(CancellationToken ct)
    {
        if (!System.IO.File.Exists(_cfg.FreshclamExePath))
            return StatusCode(503, new { error = "freshclam.exe not found. Check ClamAv:FreshclamExePath in appsettings." });

        var sw          = Stopwatch.StartNew();
        var triggeredAt = DateTime.UtcNow;

        var args = string.IsNullOrEmpty(_cfg.FreshclamConfPath) || !System.IO.File.Exists(_cfg.FreshclamConfPath)
            ? ""
            : $"--config-file=\"{_cfg.FreshclamConfPath}\"";

        var psi = new ProcessStartInfo
        {
            FileName               = _cfg.FreshclamExePath,
            Arguments              = args,
            RedirectStandardOutput = true,
            RedirectStandardError  = true,
            UseShellExecute        = false,
            CreateNoWindow         = true,
            WorkingDirectory       = _cfg.InstallDir
        };

        using var cts     = CancellationTokenSource.CreateLinkedTokenSource(ct);
        cts.CancelAfter(TimeSpan.FromMinutes(5));

        var outSb = new StringBuilder();
        var errSb = new StringBuilder();

        using var process = new Process { StartInfo = psi };
        process.OutputDataReceived += (_, e) => { if (e.Data != null) outSb.AppendLine(e.Data); };
        process.ErrorDataReceived  += (_, e) => { if (e.Data != null) errSb.AppendLine(e.Data); };

        process.Start();
        process.BeginOutputReadLine();
        process.BeginErrorReadLine();
        await process.WaitForExitAsync(cts.Token);

        sw.Stop();
        var exitCode = process.ExitCode;
        // freshclam: 0 = updated, 1 = already up-to-date, 2+ = error
        var success = exitCode is 0 or 1;
        var message = exitCode switch
        {
            0 => "Signatures updated successfully.",
            1 => "Signatures are already up to date.",
            _ => $"freshclam exited with code {exitCode}."
        };

        _logger.LogInformation("freshclam exit={ExitCode} duration={Ms}ms", exitCode, sw.ElapsedMilliseconds);

        return Ok(new
        {
            success,
            exitCode,
            message,
            output      = outSb.ToString().Trim(),
            errors      = errSb.ToString().Trim(),
            triggeredAt,
            durationMs  = sw.ElapsedMilliseconds
        });
    }

    // ── POST /api/admin/clamav/test-scan ──────────────────────────────

    [HttpPost("test-scan")]
    [RequestSizeLimit(52_428_800)] // 50 MB
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> TestScan(IFormFile sampleFile, CancellationToken ct)
    {
        if (sampleFile == null || sampleFile.Length == 0)
            return BadRequest(new { error = "No file provided." });

        bool connected;
        try
        {
            connected = await ClamClient.PingAsync(_cfg, ct);
        }
        catch
        {
            connected = false;
        }

        if (!connected)
            return StatusCode(503, new { error = "ClamAV daemon is not reachable. Ensure clamd is running." });

        await using var stream = sampleFile.OpenReadStream();
        var result = await ClamClient.ScanPathAsync(stream, sampleFile.FileName, _cfg, ct);

        return Ok(new
        {
            filename    = sampleFile.FileName,
            infected    = result.Infected,
            signature   = result.Signature,
            rawResponse = result.Raw,
            scannedAt   = DateTime.UtcNow
        });
    }

    // ── GET /api/admin/clamav/logs ────────────────────────────────────

    [HttpGet("logs")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetLogs(
        [FromQuery] string logType = "all",
        [FromQuery] int lines = 100,
        CancellationToken ct = default)
    {
        lines = Math.Clamp(lines, 1, 500);

        var clamdEntries    = new List<object>();
        var freshclamEntries = new List<object>();

        if ((logType == "all" || logType == "clamd") && System.IO.File.Exists(_cfg.ClamdLogPath))
        {
            var raw = await ReadLogLinesAsync(_cfg.ClamdLogPath, ct);
            clamdEntries = raw
                .Reverse()
                .Take(lines)
                .Reverse()
                .Select(ParseClamdLine)
                .ToList();
        }

        if ((logType == "all" || logType == "freshclam") && System.IO.File.Exists(_cfg.FreshclamLogPath))
        {
            var raw = await ReadLogLinesAsync(_cfg.FreshclamLogPath, ct);
            freshclamEntries = raw
                .Where(l => !string.IsNullOrWhiteSpace(l) && !l.StartsWith("--"))
                .Reverse()
                .Take(lines)
                .Reverse()
                .Select(l => (object)new { raw = l.Trim() })
                .ToList();
        }

        return Ok(new
        {
            clamdLog      = clamdEntries,
            freshclamLog  = freshclamEntries
        });
    }

    // ── Helpers ───────────────────────────────────────────────────────

    private async Task<bool> PingClamdAsync(CancellationToken ct)
    {
        try
        {
            using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            cts.CancelAfter(3000);
            return await ClamClient.PingAsync(_cfg, cts.Token);
        }
        catch
        {
            return false;
        }
    }

    private async Task<string> GetClamdVersionAsync(CancellationToken ct)
    {
        // Ask the live daemon: "VERSION" → "ClamAV 1.5.1/27800/Wed Mar  5 06:20:11 2025"
        try
        {
            using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            cts.CancelAfter(3000);
            using var tcp = new System.Net.Sockets.TcpClient { NoDelay = true };
            await tcp.ConnectAsync(_cfg.Host, _cfg.Port, cts.Token);
            await using var net = tcp.GetStream();
            await net.WriteAsync(Encoding.ASCII.GetBytes("VERSION\n"), cts.Token);
            using var reader = new StreamReader(net, Encoding.ASCII, false, 256, leaveOpen: true);
            var response = await reader.ReadLineAsync(cts.Token) ?? "";
            // response: "ClamAV 1.5.1/27800/Wed Mar  5 06:20:11 2025"
            if (response.StartsWith("ClamAV ", StringComparison.OrdinalIgnoreCase))
            {
                var parts = response.Split('/');
                return parts[0].Trim(); // "ClamAV 1.5.1"
            }
            return response.Trim();
        }
        catch
        {
            return "Unknown";
        }
    }

    private async Task<object> GetDbMetaAsync(CancellationToken ct)
    {
        var dbDir = _cfg.DatabaseDir;
        if (!Directory.Exists(dbDir))
            return new { note = "Database directory not configured or missing." };

        // Parse freshclam.log for version/sig counts (most reliable, no process spawn needed)
        int dailyVersion = 0, mainVersion = 0, bytecodeVersion = 0;
        long totalSigs   = 0;
        DateTime? lastUpdated = null;

        if (System.IO.File.Exists(_cfg.FreshclamLogPath))
        {
            try
            {
                var fcLines = await System.IO.File.ReadAllLinesAsync(_cfg.FreshclamLogPath, ct);
                foreach (var line in fcLines.Reverse())
                {
                    if (line.Contains("daily.cvd updated") && dailyVersion == 0)
                    {
                        dailyVersion = ParseVersionFromFreshclamLine(line);
                        var sigs = ParseSigsFromFreshclamLine(line);
                        if (totalSigs == 0 && sigs > 0) totalSigs += sigs;
                    }
                    else if (line.Contains("main.cvd updated") && mainVersion == 0)
                    {
                        mainVersion = ParseVersionFromFreshclamLine(line);
                        totalSigs  += ParseSigsFromFreshclamLine(line);
                    }
                    else if (line.Contains("bytecode.cvd updated") && bytecodeVersion == 0)
                    {
                        bytecodeVersion = ParseVersionFromFreshclamLine(line);
                        totalSigs      += ParseSigsFromFreshclamLine(line);
                    }

                    if (dailyVersion > 0 && mainVersion > 0 && bytecodeVersion > 0) break;
                }
            }
            catch { /* ignore */ }
        }

        // Fall back to file modification time for lastUpdated
        var dailyPath = Path.Combine(dbDir, "daily.cvd");
        if (System.IO.File.Exists(dailyPath))
        {
            lastUpdated = System.IO.File.GetLastWriteTimeUtc(dailyPath);
            if (dailyVersion == 0)
            {
                // Extract version from .sign filename e.g. daily-27800.cvd.sign
                var signFile = Directory.GetFiles(dbDir, "daily-*.cvd.sign").FirstOrDefault();
                if (signFile != null)
                {
                    var name = Path.GetFileNameWithoutExtension(Path.GetFileNameWithoutExtension(signFile));
                    var dash = name.LastIndexOf('-');
                    if (dash >= 0) int.TryParse(name[(dash + 1)..], out dailyVersion);
                }
            }
        }

        return new
        {
            dailyVersion,
            mainVersion,
            bytecodeVersion,
            totalSignatures = totalSigs,
            lastUpdated
        };
    }

    private async Task<object> GetScanStatsAsync(CancellationToken ct)
    {
        try
        {
            await using var conn = new SqlConnection(_db.ConnectionString);
            await conn.OpenAsync(ct);
            const string sql = """
                WITH ReportFlags AS (
                    SELECT
                        r.report_id,
                        MAX(CASE WHEN sr.engine = 'clamav' AND sr.result = 'infected'   THEN 1 ELSE 0 END) AS is_infected,
                        MAX(CASE WHEN sr.engine = 'yara'   AND sr.result = 'suspicious' THEN 1 ELSE 0 END) AS is_suspicious
                    FROM Report r
                    LEFT JOIN ScanResult sr ON sr.report_id = r.report_id
                    GROUP BY r.report_id
                )
                SELECT
                    SUM(CASE WHEN is_infected = 1                       THEN 1 ELSE 0 END) AS critical,
                    SUM(CASE WHEN is_infected = 0 AND is_suspicious = 1 THEN 1 ELSE 0 END) AS suspicious,
                    SUM(CASE WHEN is_infected = 0 AND is_suspicious = 0 THEN 1 ELSE 0 END) AS safe
                FROM ReportFlags
                """;
            await using var cmd = new SqlCommand(sql, conn);
            await using var rdr = await cmd.ExecuteReaderAsync(ct);
            if (await rdr.ReadAsync(ct))
            {
                return new
                {
                    critical   = rdr.IsDBNull(0) ? 0 : rdr.GetInt32(0),
                    suspicious = rdr.IsDBNull(1) ? 0 : rdr.GetInt32(1),
                    safe       = rdr.IsDBNull(2) ? 0 : rdr.GetInt32(2)
                };
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Could not fetch scan stats");
        }
        return new { critical = 0, suspicious = 0, safe = 0 };
    }

    // Opens a log file with FileShare.ReadWrite so clamd's exclusive write-lock doesn't block us
    private static async Task<string[]> ReadLogLinesAsync(string path, CancellationToken ct)
    {
        await using var fs = new FileStream(
            path,
            FileMode.Open,
            FileAccess.Read,
            FileShare.ReadWrite | FileShare.Delete);
        using var reader = new StreamReader(fs, Encoding.UTF8, detectEncodingFromByteOrderMarks: true);
        var content = await reader.ReadToEndAsync(ct);
        return content.Split('\n');
    }

    private static object ParseClamdLine(string line)
    {
        // Format: "Thu Oct 23 10:57:06 2025 -> message"
        var arrow = line.IndexOf(" -> ", StringComparison.Ordinal);
        if (arrow < 0) return new { timestamp = (string?)null, message = line.Trim() };
        var tsStr   = line[..arrow].Trim();
        var message = line[(arrow + 4)..].Trim();

        DateTime? ts = null;
        if (DateTime.TryParseExact(tsStr, new[]
            {
                "ddd MMM  d HH:mm:ss yyyy",
                "ddd MMM d HH:mm:ss yyyy",
                "ddd MMM dd HH:mm:ss yyyy"
            },
            System.Globalization.CultureInfo.InvariantCulture,
            System.Globalization.DateTimeStyles.None, out var parsed))
        {
            ts = DateTime.SpecifyKind(parsed, DateTimeKind.Local).ToUniversalTime();
        }

        return new { timestamp = ts, message };
    }

    private static int ParseVersionFromFreshclamLine(string line)
    {
        // e.g. "daily.cvd updated (version: 27800, sigs: 2076987, ...)"
        var vIdx = line.IndexOf("version: ", StringComparison.OrdinalIgnoreCase);
        if (vIdx < 0) return 0;
        var rest  = line[(vIdx + "version: ".Length)..];
        var comma = rest.IndexOf(',');
        var vStr  = comma > 0 ? rest[..comma] : rest.Trim();
        return int.TryParse(vStr, out var v) ? v : 0;
    }

    private static long ParseSigsFromFreshclamLine(string line)
    {
        var sIdx = line.IndexOf("sigs: ", StringComparison.OrdinalIgnoreCase);
        if (sIdx < 0) return 0;
        var rest  = line[(sIdx + "sigs: ".Length)..];
        var comma = rest.IndexOf(',');
        var sStr  = comma > 0 ? rest[..comma] : rest.Trim();
        return long.TryParse(sStr, out var s) ? s : 0;
    }
}
