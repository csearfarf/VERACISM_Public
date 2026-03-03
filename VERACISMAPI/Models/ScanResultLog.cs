namespace VERACISMAPI.Models;

public class ScanResultLog
{
    public long ScanId { get; set; }
    public long ReportId { get; set; }
    public string Engine { get; set; } = string.Empty; // "clamav", "yara", "pdf_analyzer"
    public string Result { get; set; } = string.Empty; // "clean", "infected", "suspicious"
    public string? RuleName { get; set; }
    public string? Details { get; set; }
    public DateTime ScannedAt { get; set; }
}

public class CreateScanResultRequest
{
    public long ReportId { get; set; }
    public string Engine { get; set; } = string.Empty;
    public string Result { get; set; } = string.Empty;
    public string? RuleName { get; set; }
    public string? Details { get; set; }
}
