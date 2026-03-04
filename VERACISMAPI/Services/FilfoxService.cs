using System.Text.Json;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IFilfoxService
{
    /// <summary>
    /// Returns a Filfox explorer URL for the first deal found for this CID,
    /// or null if no Filecoin deal exists yet.
    /// </summary>
    Task<string?> GetFilfoxUrlAsync(string cid, CancellationToken ct = default);
}

public class FilfoxService : IFilfoxService
{
    private readonly HttpClient _httpClient;
    private readonly ILogger<FilfoxService> _logger;

    public FilfoxService(HttpClient httpClient, ILogger<FilfoxService> logger)
    {
        _httpClient = httpClient;
        _logger = logger;
    }

    public async Task<string?> GetFilfoxUrlAsync(string cid, CancellationToken ct = default)
    {
        try
        {
            _logger.LogInformation("Querying Filfox for CID={Cid}", cid);

            var response = await _httpClient.GetAsync($"api/v1/deal/list-by-cid/{cid}", ct);

            if (!response.IsSuccessStatusCode)
            {
                _logger.LogWarning("Filfox returned {StatusCode} for CID={Cid}", response.StatusCode, cid);
                return null;
            }

            var json = await response.Content.ReadAsStringAsync(ct);
            var dealResponse = JsonSerializer.Deserialize<FilfoxDealResponse>(json);

            if (dealResponse?.Deals is { Count: > 0 })
            {
                var dealUrl = $"https://filfox.info/en/deal/{dealResponse.Deals[0].Id}";
                _logger.LogInformation("Found Filfox deal for CID={Cid}: {DealUrl}", cid, dealUrl);
                return dealUrl;
            }

            _logger.LogInformation("No Filfox deals found for CID={Cid}", cid);
            return null;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error querying Filfox for CID={Cid}", cid);
            return null;
        }
    }
}
