namespace VERACISMAPI.Models;

/// <summary>
/// Response DTO for a report with scan results
/// </summary>
public class ReportWithScanResultsResponse
{
    // Report fields
    public long ReportId { get; set; }
    public int TenantId { get; set; }
    public long? StudentId { get; set; }
    public string? StudentNumber { get; set; }
    public string? StudentName { get; set; }
    public string SourceSystem { get; set; } = string.Empty;
    public string Filename { get; set; } = string.Empty;
    public string MimeType { get; set; } = string.Empty;
    public long ByteSize { get; set; }
    public string Sha256 { get; set; } = string.Empty;
    public string? Cid { get; set; }
    public string? LighthouseTx { get; set; }
    public int Status { get; set; }
    public string StatusText { get; set; } = string.Empty; // "Processing", "Completed", etc.
    public DateTime CreatedAt { get; set; }
    public DateTime? FinalizedAt { get; set; }
    public Guid CreatedBy { get; set; }
    public string? CreatedByEmail { get; set; }
    public string? CreatedByName { get; set; }

    // Scan results
    public List<ScanResultDto> ScanResults { get; set; } = new();

    // Overall threat assessment
    public string ThreatLevel { get; set; } = "UNKNOWN";

    // Versioning
    public long? ParentReportId { get; set; }
    public int VersionNumber { get; set; } = 1;
    public string? DocumentLabel { get; set; }
    public int TotalVersions { get; set; } = 1;
    public bool IsLatestVersion { get; set; } = true;
}

/// <summary>
/// DTO for individual scan result
/// </summary>
public class ScanResultDto
{
    public long ScanId { get; set; }
    public string Engine { get; set; } = string.Empty;
    public string Result { get; set; } = string.Empty;
    public string? RuleName { get; set; }
    public string? Details { get; set; }
    public DateTime ScannedAt { get; set; }
}

/// <summary>
/// Query parameters for filtering reports
/// </summary>
public class ReportQueryParams
{
    public int? TenantId { get; set; }
    public Guid? CreatedBy { get; set; }
    public int? StudentId { get; set; }
    public string? Filename { get; set; }
    public string? ThreatLevel { get; set; } // SAFE, LOW, MEDIUM, HIGH, CRITICAL
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}
