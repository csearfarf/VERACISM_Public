using System.Diagnostics;
using System.Text.RegularExpressions;

namespace VERACISMAPI.Services;

public class YaraService : IYaraService
{
    private readonly ILogger<YaraService> _logger;
    private readonly string _yaraExePath;
    private readonly string _rulesPath;

    // Rule severity mapping
    private readonly Dictionary<string, string> _ruleSeverity = new()
    {
        { "PDF_Obfuscated_JavaScript", "HIGH" },
        { "PDF_Encrypted_Suspicious_Stream", "HIGH" },
        { "PDF_Shellcode_Pattern", "CRITICAL" },
        { "PDF_Malicious_JavaScript_Functions", "MEDIUM" },
        { "PDF_XFA_Form_Exploit", "HIGH" },
        { "PDF_Suspicious_URI_Action", "MEDIUM" }
    };

    private readonly Dictionary<string, string> _ruleCategory = new()
    {
        { "PDF_Obfuscated_JavaScript", "obfuscation" },
        { "PDF_Encrypted_Suspicious_Stream", "encryption" },
        { "PDF_Shellcode_Pattern", "exploit" },
        { "PDF_Malicious_JavaScript_Functions", "javascript" },
        { "PDF_XFA_Form_Exploit", "exploit" },
        { "PDF_Suspicious_URI_Action", "phishing" }
    };

    private readonly Dictionary<string, string> _ruleDescription = new()
    {
        { "PDF_Obfuscated_JavaScript", "Detects PDF with heavily obfuscated JavaScript" },
        { "PDF_Encrypted_Suspicious_Stream", "Detects PDF with encrypted suspicious streams" },
        { "PDF_Shellcode_Pattern", "Detects potential shellcode in PDF" },
        { "PDF_Malicious_JavaScript_Functions", "Detects suspicious JavaScript functions in PDF" },
        { "PDF_XFA_Form_Exploit", "Detects potential XFA form exploits in PDF" },
        { "PDF_Suspicious_URI_Action", "Detects suspicious URI actions in PDF" }
    };

    public YaraService(ILogger<YaraService> logger, IConfiguration configuration)
    {
        _logger = logger;

        // Get paths from configuration or use defaults
        _yaraExePath = configuration["Yara:ExePath"]
            ?? @"d:\UPOU\VERACISM\INSTALLER\YARA\yara64.exe";

        _rulesPath = configuration["Yara:RulesPath"]
            ?? @"d:\UPOU\VERACISM\INSTALLER\YARA\rules\pdf_obfuscated.yar";

        if (File.Exists(_yaraExePath) && File.Exists(_rulesPath))
            _logger.LogInformation("YARA Service initialized with exe: {ExePath}, rules: {RulesPath}",
                _yaraExePath, _rulesPath);
        else
            _logger.LogWarning("YARA not available (exe: {ExePath}, rules: {RulesPath}) — scans will be skipped",
                _yaraExePath, _rulesPath);
    }

    public async Task<YaraScanResult> ScanFileAsync(string filePath, CancellationToken ct = default)
    {
        var result = new YaraScanResult();

        try
        {
            if (!File.Exists(_yaraExePath) || !File.Exists(_rulesPath))
            {
                _logger.LogWarning("YARA not available, skipping scan for: {FilePath}", filePath);
                return result;
            }

            if (!File.Exists(filePath))
            {
                _logger.LogWarning("File not found for YARA scan: {FilePath}", filePath);
                return result;
            }

            _logger.LogInformation("Starting YARA scan: {FilePath}", filePath);

            var processStartInfo = new ProcessStartInfo
            {
                FileName = _yaraExePath,
                Arguments = $"\"{_rulesPath}\" \"{filePath}\"",
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true
            };

            using var process = new Process { StartInfo = processStartInfo };

            var outputBuilder = new System.Text.StringBuilder();
            var errorBuilder = new System.Text.StringBuilder();

            process.OutputDataReceived += (sender, e) =>
            {
                if (!string.IsNullOrEmpty(e.Data))
                    outputBuilder.AppendLine(e.Data);
            };

            process.ErrorDataReceived += (sender, e) =>
            {
                if (!string.IsNullOrEmpty(e.Data))
                    errorBuilder.AppendLine(e.Data);
            };

            process.Start();
            process.BeginOutputReadLine();
            process.BeginErrorReadLine();

            await process.WaitForExitAsync(ct);

            var output = outputBuilder.ToString();
            var errors = errorBuilder.ToString();

            result.RawOutput = output;

            // Parse output
            if (!string.IsNullOrWhiteSpace(output))
            {
                var matches = ParseYaraOutput(output);
                result.Matches = matches;
                result.IsMatch = matches.Count > 0;

                _logger.LogInformation("YARA scan completed: {FilePath}, Matches: {MatchCount}",
                    filePath, matches.Count);

                foreach (var match in matches)
                {
                    _logger.LogWarning("YARA Match: {RuleName} ({Severity}) - {Description}",
                        match.RuleName, match.Severity, match.Description);
                }
            }
            else
            {
                _logger.LogInformation("YARA scan completed: {FilePath}, No matches", filePath);
            }

            // Log warnings but don't fail
            if (!string.IsNullOrWhiteSpace(errors))
            {
                _logger.LogDebug("YARA warnings: {Errors}", errors);
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error during YARA scan: {FilePath}", filePath);
            throw;
        }

        return result;
    }

    private List<YaraMatch> ParseYaraOutput(string output)
    {
        var matches = new List<YaraMatch>();

        // YARA output format: "RuleName FilePath"
        // Example: "PDF_Obfuscated_JavaScript d:\path\to\file.pdf"

        var lines = output.Split('\n', StringSplitOptions.RemoveEmptyEntries);

        foreach (var line in lines)
        {
            // Skip warning lines
            if (line.StartsWith("warning:", StringComparison.OrdinalIgnoreCase))
                continue;

            var parts = line.Trim().Split(new[] { ' ' }, 2);

            if (parts.Length >= 1)
            {
                var ruleName = parts[0].Trim();

                if (!string.IsNullOrEmpty(ruleName))
                {
                    matches.Add(new YaraMatch
                    {
                        RuleName = ruleName,
                        Severity = _ruleSeverity.GetValueOrDefault(ruleName, "UNKNOWN"),
                        Category = _ruleCategory.GetValueOrDefault(ruleName, "unknown"),
                        Description = _ruleDescription.GetValueOrDefault(ruleName, "No description available")
                    });
                }
            }
        }

        return matches;
    }
}
