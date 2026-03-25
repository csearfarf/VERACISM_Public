namespace VERACISMAPI.Models;

public class Report
{
    public long ReportId { get; set; }
    public int TenantId { get; set; }
    public long? StudentId { get; set; }
    public string SourceSystem { get; set; } = string.Empty;
    public string Filename { get; set; } = string.Empty;
    public string MimeType { get; set; } = string.Empty;
    public long ByteSize { get; set; }
    public byte[] Sha256 { get; set; } = Array.Empty<byte>();
    public string? Cid { get; set; }
    public string? LighthouseTx { get; set; }
    public short Status { get; set; }
    public Guid CreatedBy { get; set; }  // Changed from long to Guid to match Users.Id
    public DateTime CreatedAt { get; set; }
    public DateTime? FinalizedAt { get; set; }
    // Versioning (star pattern): children point to root report
    public long? ParentReportId { get; set; }
    public int VersionNumber { get; set; } = 1;
    public string? DocumentLabel { get; set; }
}

public class CreateReportRequest
{
    public int TenantId { get; set; }
    public long? StudentId { get; set; }
    public string SourceSystem { get; set; } = "VERACISM_SCAN";
    public string Filename { get; set; } = string.Empty;
    public string MimeType { get; set; } = string.Empty;
    public long ByteSize { get; set; }
    public byte[] Sha256 { get; set; } = Array.Empty<byte>();
    public string? Cid { get; set; }
    public string? LighthouseTx { get; set; }
    public short Status { get; set; } = 1; // 1 = Processing, 2 = Complete
    public Guid CreatedBy { get; set; }  // Changed from long to Guid
    // Versioning
    public long? ParentReportId { get; set; }
    public int VersionNumber { get; set; } = 1;
    public string? DocumentLabel { get; set; }
}
