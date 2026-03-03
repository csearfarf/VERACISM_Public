using System.Text.Json.Serialization;

namespace VERACISMAPI.Models;

/// <summary>
/// Response from Lighthouse encryption service (localhost:4001/upload-encrypted)
/// </summary>
public class LighthouseEncryptedResponse
{
    [JsonPropertyName("cid")]
    public string Cid { get; set; } = string.Empty;

    [JsonPropertyName("name")]
    public string? Name { get; set; }

    [JsonPropertyName("size")]
    public string? Size { get; set; }
}
