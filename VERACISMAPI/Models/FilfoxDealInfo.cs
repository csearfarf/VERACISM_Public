using System.Text.Json.Serialization;

namespace VERACISMAPI.Models;

public class FilfoxDealResponse
{
    [JsonPropertyName("deals")]
    public List<FilfoxDeal>? Deals { get; set; }

    [JsonPropertyName("totalCount")]
    public int TotalCount { get; set; }
}

public class FilfoxDeal
{
    [JsonPropertyName("id")]
    public long Id { get; set; }

    [JsonPropertyName("pieceSize")]
    public long PieceSize { get; set; }

    [JsonPropertyName("provider")]
    public string? Provider { get; set; }
}
