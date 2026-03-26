using System.Text.Json;
using VERACISMAPI.Helpers;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface ILighthouseStorageService
{
    Task<LighthouseUploadResponse> UploadFileAsync(Stream fileStream, string fileName, CancellationToken ct = default);
}

public class LighthouseStorageService : ILighthouseStorageService
{
    private readonly HttpClient _httpClient;
    private readonly LighthouseConfig _config;
    private readonly ILogger<LighthouseStorageService> _logger;

    public LighthouseStorageService(
        HttpClient httpClient,
        LighthouseConfig config,
        ILogger<LighthouseStorageService> logger)
    {
        _httpClient = httpClient;
        _config = config;
        _logger = logger;
    }

    public async Task<LighthouseUploadResponse> UploadFileAsync(Stream fileStream, string fileName, CancellationToken ct = default)
    {
        try
        {
            if (fileStream.CanSeek)
                fileStream.Position = 0;

            using var content = new MultipartFormDataContent();
            var streamContent = new StreamContent(fileStream);
            content.Add(streamContent, "file", fileName);

            var uploadUrl = $"{_config.ServiceUrl}/upload-encrypted";

            _logger.LogInformation("Uploading encrypted file to Lighthouse service: {FileName} → {Url}", LogSanitizer.Sanitize(fileName), uploadUrl);

            var request = new HttpRequestMessage(HttpMethod.Post, uploadUrl);
            request.Content = content;

            if (!string.IsNullOrEmpty(_config.InternalApiKey))
                request.Headers.Add("x-api-key", _config.InternalApiKey);

            var response = await _httpClient.SendAsync(request, ct);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync(ct);
                _logger.LogError("Lighthouse service upload failed: {StatusCode} - {Error}", response.StatusCode, errorContent);
                throw new HttpRequestException($"Lighthouse service upload failed with status {response.StatusCode}: {errorContent}");
            }

            var responseContent = await response.Content.ReadAsStringAsync(ct);
            _logger.LogInformation("Lighthouse service response: {Response}", responseContent);

            // Encryption service returns { cid, name, size }
            var encryptedResponse = JsonSerializer.Deserialize<LighthouseEncryptedResponse>(responseContent, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (encryptedResponse == null || string.IsNullOrEmpty(encryptedResponse.Cid))
            {
                _logger.LogError("Invalid response from encryption service (missing cid): {Response}", responseContent);
                throw new Exception("Invalid response from Lighthouse encryption service: missing CID");
            }

            _logger.LogInformation("File uploaded to Lighthouse (encrypted): {FileName}, CID: {CID}", LogSanitizer.Sanitize(fileName), encryptedResponse.Cid);

            // Map to LighthouseUploadResponse (Hash = CID)
            return new LighthouseUploadResponse
            {
                Hash = encryptedResponse.Cid,
                Name = encryptedResponse.Name ?? fileName,
                Size = encryptedResponse.Size ?? string.Empty
            };
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error uploading file to Lighthouse service: {FileName}", LogSanitizer.Sanitize(fileName));
            throw;
        }
    }
}
