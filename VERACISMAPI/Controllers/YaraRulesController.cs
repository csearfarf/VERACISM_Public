using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Helpers;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api/admin/yara")]
[Authorize(Policy = "AdminOnly")]
public class YaraRulesController : ControllerBase
{
    private readonly ILogger<YaraRulesController> _logger;
    private readonly string _rulesDir;
    private readonly string _yaraExePath;

    public YaraRulesController(IConfiguration config, ILogger<YaraRulesController> logger)
    {
        _logger = logger;
        var rulesPath = config["Yara:RulesPath"] ?? "";
        _rulesDir     = config["Yara:RulesDir"]
            ?? (!string.IsNullOrEmpty(rulesPath) ? Path.GetDirectoryName(rulesPath) ?? "" : "");
        _yaraExePath  = config["Yara:ExePath"] ?? "";
    }

    // GET /api/admin/yara/rules
    [HttpGet("rules")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public IActionResult ListRules()
    {
        if (!Directory.Exists(_rulesDir))
            return Ok(new List<object>());

        var files = Directory.GetFiles(_rulesDir)
            .Where(f =>
                f.EndsWith(".yar", StringComparison.OrdinalIgnoreCase) ||
                f.EndsWith(".yar.disabled", StringComparison.OrdinalIgnoreCase))
            .Select(f =>
            {
                var info       = new FileInfo(f);
                var isDisabled = f.EndsWith(".yar.disabled", StringComparison.OrdinalIgnoreCase);
                var displayName = isDisabled
                    ? Path.GetFileNameWithoutExtension(Path.GetFileNameWithoutExtension(f))
                    : Path.GetFileNameWithoutExtension(f);
                return new
                {
                    filename     = info.Name,
                    name         = displayName,
                    status       = isDisabled ? "Disabled" : "Enabled",
                    sizeBytes    = info.Length,
                    lastModified = info.LastWriteTimeUtc
                };
            })
            .OrderBy(r => r.name)
            .ToList<object>();

        return Ok(files);
    }

    // POST /api/admin/yara/rules — upload a new .yar file
    [HttpPost("rules")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadRuleset(IFormFile ruleset)
    {
        if (ruleset == null || ruleset.Length == 0)
            return BadRequest(new { error = "No file provided" });

        if (!ruleset.FileName.EndsWith(".yar", StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { error = "File must have a .yar extension" });

        if (string.IsNullOrEmpty(_rulesDir))
            return StatusCode(503, new { error = "YARA rules directory is not configured on this server" });

        if (!Directory.Exists(_rulesDir))
            Directory.CreateDirectory(_rulesDir);

        var safeFilename = Path.GetFileName(ruleset.FileName);
        if (!IsValidFilename(safeFilename))
            return BadRequest(new { error = "Invalid filename. Only .yar files with safe names are allowed." });

        var destPath     = Path.Combine(_rulesDir, safeFilename);

        await using var stream = new FileStream(destPath, FileMode.Create, FileAccess.Write);
        await ruleset.CopyToAsync(stream);

        _logger.LogInformation("YARA ruleset uploaded: {Filename} ({Size} bytes)", LogSanitizer.Sanitize(safeFilename), ruleset.Length);
        return Ok(new { message = "Ruleset uploaded successfully", filename = safeFilename, sizeBytes = ruleset.Length });
    }

    // PUT /api/admin/yara/rules/{filename}/toggle — enable or disable
    [HttpPut("rules/{filename}/toggle")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public IActionResult ToggleRule(string filename)
    {
        if (!IsValidFilename(filename))
            return BadRequest(new { error = "Invalid filename" });

        var baseName     = filename.EndsWith(".yar.disabled", StringComparison.OrdinalIgnoreCase)
            ? filename[..^".disabled".Length]
            : filename;
        var enabledPath  = Path.Combine(_rulesDir, baseName);
        var disabledPath = enabledPath + ".disabled";

        if (!IsWithinRulesDir(enabledPath) || !IsWithinRulesDir(disabledPath))
            return BadRequest(new { error = "Invalid rule file path." });

        if (System.IO.File.Exists(enabledPath))
        {
            System.IO.File.Move(enabledPath, disabledPath);
            _logger.LogInformation("YARA ruleset disabled: {Filename}", LogSanitizer.Sanitize(baseName));
            return Ok(new { message = "Ruleset disabled", status = "Disabled", filename = baseName + ".disabled" });
        }

        if (System.IO.File.Exists(disabledPath))
        {
            System.IO.File.Move(disabledPath, enabledPath);
            _logger.LogInformation("YARA ruleset enabled: {Filename}", LogSanitizer.Sanitize(baseName));
            return Ok(new { message = "Ruleset enabled", status = "Enabled", filename = baseName });
        }

        return NotFound(new { error = $"Ruleset '{filename}' not found" });
    }

    // DELETE /api/admin/yara/rules/{filename}
    [HttpDelete("rules/{filename}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public IActionResult DeleteRule(string filename)
    {
        if (!IsValidFilename(filename))
            return BadRequest(new { error = "Invalid filename" });

        var fullPath     = Path.Combine(_rulesDir, filename);
        var disabledPath = fullPath.EndsWith(".disabled", StringComparison.OrdinalIgnoreCase)
            ? fullPath : fullPath + ".disabled";

        if (!IsWithinRulesDir(fullPath) || !IsWithinRulesDir(disabledPath))
            return BadRequest(new { error = "Invalid rule file path." });

        if (System.IO.File.Exists(fullPath))
        {
            System.IO.File.Delete(fullPath);
            _logger.LogInformation("YARA ruleset deleted: {Filename}", LogSanitizer.Sanitize(filename));
            return Ok(new { message = "Ruleset deleted" });
        }

        if (System.IO.File.Exists(disabledPath))
        {
            System.IO.File.Delete(disabledPath);
            _logger.LogInformation("YARA ruleset deleted (was disabled): {Filename}", LogSanitizer.Sanitize(filename));
            return Ok(new { message = "Ruleset deleted" });
        }

        return NotFound(new { error = $"Ruleset '{filename}' not found" });
    }

    // GET /api/admin/yara/status — check if YARA engine binary is available
    [HttpGet("status")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetStatus(CancellationToken ct)
    {
        var available = System.IO.File.Exists(_yaraExePath);
        string? version = null;
        int enabledRulesCount = 0;

        if (available)
        {
            version = await GetYaraVersionAsync(ct);
            if (version == null) available = false; // binary exists but fails to run
        }

        if (Directory.Exists(_rulesDir))
        {
            enabledRulesCount = Directory.GetFiles(_rulesDir, "*.yar")
                .Count(f => !f.EndsWith(".disabled", StringComparison.OrdinalIgnoreCase));
        }

        return Ok(new
        {
            available,
            version,
            exePath          = _yaraExePath,
            rulesDir         = _rulesDir,
            enabledRulesCount
        });
    }

    // POST /api/admin/yara/enable — verify the binary path is configured and working
    [HttpPost("enable")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> Enable(CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(_yaraExePath))
            return BadRequest(new { error = "Yara:ExePath is not configured in appsettings.json" });

        if (!System.IO.File.Exists(_yaraExePath))
            return StatusCode(503, new
            {
                error   = $"YARA binary not found at: {_yaraExePath}",
                exePath = _yaraExePath
            });

        var version = await GetYaraVersionAsync(ct);
        if (version == null)
            return StatusCode(503, new
            {
                error   = "YARA binary exists but failed to execute. Check permissions or binary integrity.",
                exePath = _yaraExePath
            });

        _logger.LogInformation("YARA engine verified: {Version} at {Path}", version, _yaraExePath);
        return Ok(new
        {
            message   = "YARA engine is available",
            version,
            exePath   = _yaraExePath,
            available = true
        });
    }

    // POST /api/admin/yara/test — run sample against all enabled rules
    [HttpPost("test")]
    [RequestSizeLimit(10 * 1024 * 1024)]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status503ServiceUnavailable)]
    public async Task<IActionResult> TestSample(
        [FromForm] string? textContent,
        IFormFile? sampleFile,
        CancellationToken ct)
    {
        if (sampleFile == null && string.IsNullOrWhiteSpace(textContent))
            return BadRequest(new { error = "Provide either a file upload or text content to test" });

        if (!System.IO.File.Exists(_yaraExePath))
            return StatusCode(503, new { error = "YARA engine binary is not available on this server" });

        var enabledRules = Directory.Exists(_rulesDir)
            ? Directory.GetFiles(_rulesDir, "*.yar")
                .Where(f => !f.EndsWith(".disabled", StringComparison.OrdinalIgnoreCase))
                .OrderBy(f => f).ToList()
            : new List<string>();

        if (enabledRules.Count == 0)
            return Ok(new
            {
                isMatch      = false,
                matches      = Array.Empty<object>(),
                rawOutput    = "",
                testedAs     = sampleFile?.FileName ?? "(text input)",
                rulesScanned = 0,
                message      = "No enabled YARA rules found"
            });

        var tempPath = Path.Combine(Path.GetTempPath(), $"yara_test_{Guid.NewGuid():N}.tmp");
        try
        {
            if (sampleFile != null)
            {
                await using var fs = System.IO.File.OpenWrite(tempPath);
                await sampleFile.CopyToAsync(fs, ct);
            }
            else
            {
                await System.IO.File.WriteAllTextAsync(tempPath, textContent!, ct);
            }

            var allMatches = new List<object>();
            var rawSb      = new StringBuilder();
            var anyMatch   = false;

            foreach (var rulesFile in enabledRules)
            {
                var (matches, raw) = await RunYaraAsync(rulesFile, tempPath, ct);
                if (matches.Count > 0) anyMatch = true;
                allMatches.AddRange(matches);
                if (!string.IsNullOrWhiteSpace(raw)) rawSb.AppendLine(raw);
            }

            return Ok(new
            {
                isMatch      = anyMatch,
                matches      = allMatches,
                rawOutput    = rawSb.ToString().Trim(),
                testedAs     = sampleFile?.FileName ?? "(text input)",
                rulesScanned = enabledRules.Count
            });
        }
        finally
        {
            if (System.IO.File.Exists(tempPath)) System.IO.File.Delete(tempPath);
        }
    }

    // ── Helpers ──────────────────────────────────────────────────────

    private async Task<string?> GetYaraVersionAsync(CancellationToken ct = default)
    {
        try
        {
            var psi = new ProcessStartInfo
            {
                FileName               = _yaraExePath,
                Arguments              = "--version",
                RedirectStandardOutput = true,
                RedirectStandardError  = true,
                UseShellExecute        = false,
                CreateNoWindow         = true
            };
            using var p = new Process { StartInfo = psi };
            p.Start();
            using var cts = CancellationTokenSource.CreateLinkedTokenSource(ct);
            cts.CancelAfter(TimeSpan.FromSeconds(5));
            await p.WaitForExitAsync(cts.Token);
            var output = await p.StandardOutput.ReadToEndAsync(cts.Token);
            return string.IsNullOrWhiteSpace(output) ? null : output.Trim();
        }
        catch
        {
            return null;
        }
    }

    private static bool IsValidFilename(string name) =>
        !string.IsNullOrWhiteSpace(name) &&
        !name.Contains("..") &&
        !name.Contains('/') &&
        !name.Contains('\\') &&
        !name.Contains('\r') &&
        !name.Contains('\n') &&
        (name.EndsWith(".yar", StringComparison.OrdinalIgnoreCase) ||
         name.EndsWith(".yar.disabled", StringComparison.OrdinalIgnoreCase));

    private bool IsWithinRulesDir(string path)
    {
        if (string.IsNullOrWhiteSpace(_rulesDir))
            return false;

        try
        {
            var fullPath   = Path.GetFullPath(path);
            var baseDir    = Path.GetFullPath(_rulesDir + Path.DirectorySeparatorChar);
            var comparison = RuntimeInformation.IsOSPlatform(OSPlatform.Windows)
                ? StringComparison.OrdinalIgnoreCase
                : StringComparison.Ordinal;
            return fullPath.StartsWith(baseDir, comparison);
        }
        catch
        {
            return false;
        }
    }

    private async Task<(List<object> matches, string rawOutput)> RunYaraAsync(
        string rulesFile, string targetFile, CancellationToken ct = default)
    {
        var psi = new ProcessStartInfo
        {
            FileName               = _yaraExePath,
            Arguments              = $"\"{rulesFile}\" \"{targetFile}\"",
            RedirectStandardOutput = true,
            RedirectStandardError  = true,
            UseShellExecute        = false,
            CreateNoWindow         = true
        };

        using var process = new Process { StartInfo = psi };
        var outSb = new StringBuilder();
        process.OutputDataReceived += (_, e) => { if (e.Data != null) outSb.AppendLine(e.Data); };
        process.ErrorDataReceived  += (_, _) => { };

        process.Start();
        process.BeginOutputReadLine();
        process.BeginErrorReadLine();
        await process.WaitForExitAsync(ct);

        var raw     = outSb.ToString();
        var matches = new List<object>();

        foreach (var line in raw.Split('\n', StringSplitOptions.RemoveEmptyEntries))
        {
            if (line.TrimStart().StartsWith("warning:", StringComparison.OrdinalIgnoreCase)) continue;
            var parts = line.Trim().Split(' ', 2);
            if (parts.Length >= 1 && !string.IsNullOrEmpty(parts[0]))
                matches.Add(new { ruleName = parts[0].Trim(), ruleFile = Path.GetFileName(rulesFile) });
        }

        return (matches, raw);
    }
}
