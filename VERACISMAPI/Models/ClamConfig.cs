namespace VERACISMAPI.Models
{
  public sealed record ClamConfig
  {
    public string Host { get; init; } = "127.0.0.1";
    public int Port { get; init; } = 3310;
    public long MaxFileBytes { get; init; } = 200L * 1024 * 1024;
    public string TempDir { get; init; } = @"D:\clamav_tmp";
    public bool UseNewlineTerminator { get; init; } = true;
    public string FormKey { get; init; } = "FILES";
  }
}
