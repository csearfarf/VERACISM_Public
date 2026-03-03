using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace VERACISMAPI.Controllers;

/// <summary>
/// Controller for verifying and viewing encrypted files from Lighthouse
/// </summary>
[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "AdminOrTenant")]
public class VerifyController : ControllerBase
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly ILogger<VerifyController> _logger;
    private readonly IConfiguration _configuration;

    public VerifyController(
        IHttpClientFactory httpClientFactory,
        ILogger<VerifyController> logger,
        IConfiguration configuration)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
        _configuration = configuration;
    }

    /// <summary>
    /// View an encrypted file from Lighthouse by CID
    /// </summary>
    /// <param name="cid">The Lighthouse CID of the encrypted file</param>
    /// <param name="filename">Optional filename to determine content type</param>
    /// <returns>Decrypted file content</returns>
    [HttpGet("cid/{cid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> ViewEncryptedFile(
        [FromRoute] string cid,
        [FromQuery] string? filename = null)
    {
        if (string.IsNullOrWhiteSpace(cid))
        {
            return BadRequest(new { error = "CID is required" });
        }

        try
        {
            _logger.LogInformation("Viewing encrypted file: CID={Cid}, Filename={Filename}", cid, filename);

            // Get Lighthouse service URL from configuration
            var lighthouseServiceUrl = _configuration["Lighthouse:ServiceUrl"] ?? "http://localhost:4001";
            var url = $"{lighthouseServiceUrl}/view-encrypted/{cid}";

            if (!string.IsNullOrWhiteSpace(filename))
            {
                url += $"?filename={Uri.EscapeDataString(filename)}";
            }

            // Create HTTP client
            var httpClient = _httpClientFactory.CreateClient();
            httpClient.Timeout = TimeSpan.FromMinutes(5); // Longer timeout for large files

            // Make request to Lighthouse service
            var response = await httpClient.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                _logger.LogError("Lighthouse service error: {StatusCode} - {Error}", response.StatusCode, errorContent);
                return StatusCode((int)response.StatusCode, new { error = "Failed to decrypt file", details = errorContent });
            }

            // Get content from response
            var fileContent = await response.Content.ReadAsByteArrayAsync();
            var contentType = response.Content.Headers.ContentType?.MediaType ?? "application/octet-stream";
            var contentDisposition = response.Content.Headers.ContentDisposition?.ToString();

            // Return file with proper headers
            Response.Headers.Add("Content-Disposition", contentDisposition ?? $"inline; filename=\"{filename ?? "document"}\"");

            return File(fileContent, contentType);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogError(ex, "HTTP error while viewing encrypted file: CID={Cid}", cid);
            return StatusCode(500, new { error = "Failed to connect to Lighthouse service", details = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error viewing encrypted file: CID={Cid}", cid);
            return StatusCode(500, new { error = "Failed to view encrypted file", details = ex.Message });
        }
    }

    /// <summary>
    /// Download an encrypted file from Lighthouse by CID
    /// </summary>
    /// <param name="cid">The Lighthouse CID of the encrypted file</param>
    /// <param name="filename">Optional filename for the download</param>
    /// <returns>Decrypted file as download</returns>
    [HttpGet("download/{cid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> DownloadEncryptedFile(
        [FromRoute] string cid,
        [FromQuery] string? filename = null)
    {
        if (string.IsNullOrWhiteSpace(cid))
        {
            return BadRequest(new { error = "CID is required" });
        }

        try
        {
            _logger.LogInformation("Downloading encrypted file: CID={Cid}, Filename={Filename}", cid, filename);

            // Get Lighthouse service URL from configuration
            var lighthouseServiceUrl = _configuration["Lighthouse:ServiceUrl"] ?? "http://localhost:4001";
            var url = $"{lighthouseServiceUrl}/download-encrypted/{cid}";

            if (!string.IsNullOrWhiteSpace(filename))
            {
                url += $"?filename={Uri.EscapeDataString(filename)}";
            }

            // Create HTTP client
            var httpClient = _httpClientFactory.CreateClient();
            httpClient.Timeout = TimeSpan.FromMinutes(5); // Longer timeout for large files

            // Make request to Lighthouse service
            var response = await httpClient.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                _logger.LogError("Lighthouse service error: {StatusCode} - {Error}", response.StatusCode, errorContent);
                return StatusCode((int)response.StatusCode, new { error = "Failed to decrypt file", details = errorContent });
            }

            // Get content from response
            var fileContent = await response.Content.ReadAsByteArrayAsync();
            var contentType = response.Content.Headers.ContentType?.MediaType ?? "application/octet-stream";
            var downloadFilename = filename ?? $"{cid}.bin";

            // Return file as attachment
            return File(fileContent, contentType, downloadFilename);
        }
        catch (HttpRequestException ex)
        {
            _logger.LogError(ex, "HTTP error while downloading encrypted file: CID={Cid}", cid);
            return StatusCode(500, new { error = "Failed to connect to Lighthouse service", details = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error downloading encrypted file: CID={Cid}", cid);
            return StatusCode(500, new { error = "Failed to download encrypted file", details = ex.Message });
        }
    }
}
