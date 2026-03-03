namespace VERACISMAPI.Services;

public interface IYaraService
{
    /// <summary>
    /// Scans a file using YARA rules
    /// </summary>
    Task<YaraScanResult> ScanFileAsync(string filePath, CancellationToken ct = default);
}

public class YaraScanResult
{
    public bool IsMatch { get; set; }
    public List<YaraMatch> Matches { get; set; } = new();
    public string RawOutput { get; set; } = string.Empty;
}

public class YaraMatch
{
    public string RuleName { get; set; } = string.Empty;
    public string Severity { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
}
