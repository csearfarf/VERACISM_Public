namespace VERACISMAPI.Models;

public class VerificationLog
{
    public long VerifyId { get; set; }
    public long ReportId { get; set; }
    public string CidChecked { get; set; } = string.Empty;
    public byte[] Sha256Checked { get; set; } = Array.Empty<byte>();
    public string? FilfoxRef { get; set; }
    public bool IsMatch { get; set; }
    public string VerifiedBy { get; set; } = string.Empty;
    public DateTime VerifiedAt { get; set; }
}

public class VerificationLogResponse
{
    public long VerifyId { get; set; }
    public long ReportId { get; set; }
    public string CidChecked { get; set; } = string.Empty;
    public string Sha256Checked { get; set; } = string.Empty; // hex string for API consumers
    public string? FilfoxRef { get; set; }
    public bool IsMatch { get; set; }
    public string VerifiedBy { get; set; } = string.Empty;
    public DateTime VerifiedAt { get; set; }
}

public class CreateVerificationLogRequest
{
    public long ReportId { get; set; }
    public string CidChecked { get; set; } = string.Empty;
    public byte[] Sha256Checked { get; set; } = Array.Empty<byte>();
    public bool IsMatch { get; set; }
    public string? FilfoxRef { get; set; }
    public string VerifiedBy { get; set; } = string.Empty;
}
