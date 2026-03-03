using System.Net.Http.Headers;
using System.Text.Json;
using System.Text.Json.Serialization;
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
            // Reset stream position if seekable
            if (fileStream.CanSeek)
            {
                fileStream.Position = 0;
            }

            using var content = new MultipartFormDataContent();
            
            // Create stream content for the file
            var streamContent = new StreamContent(fileStream);
            streamContent.Headers.ContentType = new MediaTypeHeaderValue("application/octet-stream");
            
            // Add file to form data - use "file" as the field name per Lighthouse docs
            content.Add(streamContent, "file", fileName);

            // Construct the correct Lighthouse API URL
            var uploadUrl = $"{_config.ApiUrl}/add";
            
            _logger.LogInformation("Uploading file to Lighthouse: {FileName} to {Url}", fileName, uploadUrl);

            var request = new HttpRequestMessage(HttpMethod.Post, uploadUrl);
            request.Content = content;
            
            // Add Authorization header with Bearer token
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", _config.ApiToken);

            // Send the request
            var response = await _httpClient.SendAsync(request, ct);
            
            // Log response status
            _logger.LogInformation("Lighthouse response status: {StatusCode}", response.StatusCode);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync(ct);
                _logger.LogError("Lighthouse upload failed: {StatusCode} - {Error}", response.StatusCode, errorContent);
                throw new HttpRequestException($"Lighthouse upload failed with status {response.StatusCode}: {errorContent}");
            }

            var responseContent = await response.Content.ReadAsStringAsync(ct);
            _logger.LogInformation("Lighthouse response: {Response}", responseContent);

            // Parse the response - Lighthouse returns the data directly, not wrapped
            var lighthouseResponse = JsonSerializer.Deserialize<LighthouseUploadResponse>(responseContent, new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

            if (lighthouseResponse == null || string.IsNullOrEmpty(lighthouseResponse.Hash))
            {
                _logger.LogError("Failed to deserialize Lighthouse response or missing Hash: {Response}", responseContent);
                throw new Exception("Failed to deserialize Lighthouse response or missing CID Hash");
            }

            _logger.LogInformation("File uploaded to Lighthouse successfully: {FileName}, CID: {CID}, Size: {Size}", 
                fileName, lighthouseResponse.Hash, lighthouseResponse.Size);

            return lighthouseResponse;
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error uploading file to Lighthouse: {FileName}", fileName);
            throw;
        }
    }
}
