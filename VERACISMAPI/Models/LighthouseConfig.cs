namespace VERACISMAPI.Models;

public sealed record LighthouseConfig
{
  public string ApiToken { get; init; } = string.Empty;
  public string ApiUrl { get; init; } = "https://node.lighthouse.storage/api/v0";
  public string ServiceUrl { get; init; } = "http://localhost:4001";
  public string InternalApiKey { get; init; } = "test";
}

public class LighthouseUploadResponse
{
  public string Name { get; set; } = string.Empty;
  public string Hash { get; set; } = string.Empty;
  public string Size { get; set; } = string.Empty; // Lighthouse returns Size as string, not number
}
