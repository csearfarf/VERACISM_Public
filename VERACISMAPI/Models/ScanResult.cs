namespace VERACISMAPI.Models
{
  public sealed record ScanResult(bool Infected, string? Signature, string Raw);
}
