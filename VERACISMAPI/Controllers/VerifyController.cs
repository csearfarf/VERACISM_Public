using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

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
    private readonly LighthouseConfig _lighthouseConfig;
    private readonly IVerificationLogRepository _verificationLogRepo;
    private readonly IFilfoxService _filfoxService;
    private readonly IReportRepository _reportRepo;

    public VerifyController(
        IHttpClientFactory httpClientFactory,
        ILogger<VerifyController> logger,
        LighthouseConfig lighthouseConfig,
        IVerificationLogRepository verificationLogRepo,
        IFilfoxService filfoxService,
        IReportRepository reportRepo)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
        _lighthouseConfig = lighthouseConfig;
        _verificationLogRepo = verificationLogRepo;
        _filfoxService = filfoxService;
        _reportRepo = reportRepo;
    }

    /// <summary>View an encrypted file from Lighthouse by CID</summary>
    [HttpGet("cid/{cid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> ViewEncryptedFile(
        [FromRoute] string cid,
        [FromQuery] string? filename = null)
    {
        if (string.IsNullOrWhiteSpace(cid))
            return BadRequest(new { error = "CID is required" });

        try
        {
            _logger.LogInformation("Viewing encrypted file: CID={Cid}, Filename={Filename}", cid, filename);

            var url = $"{_lighthouseConfig.ServiceUrl}/view-encrypted/{cid}";
            if (!string.IsNullOrWhiteSpace(filename))
                url += $"?filename={Uri.EscapeDataString(filename)}";

            var httpClient = _httpClientFactory.CreateClient();
            httpClient.Timeout = TimeSpan.FromMinutes(5);
            if (!string.IsNullOrEmpty(_lighthouseConfig.InternalApiKey))
                httpClient.DefaultRequestHeaders.Add("x-api-key", _lighthouseConfig.InternalApiKey);

            var response = await httpClient.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                _logger.LogError("Lighthouse service error: {StatusCode} - {Error}", response.StatusCode, errorContent);
                return StatusCode((int)response.StatusCode, new { error = "Failed to decrypt file", details = errorContent });
            }

            var fileContent = await response.Content.ReadAsByteArrayAsync();
            var contentType = response.Content.Headers.ContentType?.MediaType ?? "application/octet-stream";
            var contentDisposition = response.Content.Headers.ContentDisposition?.ToString();

            // Record verification asynchronously (best-effort — never blocks file response)
            await RecordVerificationAsync(cid, fileContent);

            Response.Headers.Append("Content-Disposition", contentDisposition ?? $"inline; filename=\"{filename ?? "document"}\"");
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

    /// <summary>Download an encrypted file from Lighthouse by CID</summary>
    [HttpGet("download/{cid}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status500InternalServerError)]
    public async Task<IActionResult> DownloadEncryptedFile(
        [FromRoute] string cid,
        [FromQuery] string? filename = null)
    {
        if (string.IsNullOrWhiteSpace(cid))
            return BadRequest(new { error = "CID is required" });

        try
        {
            _logger.LogInformation("Downloading encrypted file: CID={Cid}, Filename={Filename}", cid, filename);

            var url = $"{_lighthouseConfig.ServiceUrl}/download-encrypted/{cid}";
            if (!string.IsNullOrWhiteSpace(filename))
                url += $"?filename={Uri.EscapeDataString(filename)}";

            var httpClient = _httpClientFactory.CreateClient();
            httpClient.Timeout = TimeSpan.FromMinutes(5);
            if (!string.IsNullOrEmpty(_lighthouseConfig.InternalApiKey))
                httpClient.DefaultRequestHeaders.Add("x-api-key", _lighthouseConfig.InternalApiKey);

            var response = await httpClient.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                _logger.LogError("Lighthouse service error: {StatusCode} - {Error}", response.StatusCode, errorContent);
                return StatusCode((int)response.StatusCode, new { error = "Failed to decrypt file", details = errorContent });
            }

            var fileContent = await response.Content.ReadAsByteArrayAsync();
            var contentType = response.Content.Headers.ContentType?.MediaType ?? "application/octet-stream";
            var downloadFilename = filename ?? $"{cid}.bin";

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

    /// <summary>Get verification log for a CID — public, no auth required</summary>
    [HttpGet("log/{cid}")]
    [AllowAnonymous]
    [ProducesResponseType(typeof(List<VerificationLogResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetVerificationLog([FromRoute] string cid)
    {
        if (string.IsNullOrWhiteSpace(cid))
            return BadRequest(new { error = "CID is required" });

        try
        {
            var logs = await _verificationLogRepo.GetByCidAsync(cid);
            var response = logs.Select(log => new VerificationLogResponse
            {
                VerifyId = log.VerifyId,
                ReportId = log.ReportId,
                CidChecked = log.CidChecked,
                Sha256Checked = Convert.ToHexString(log.Sha256Checked),
                FilfoxRef = log.FilfoxRef,
                IsMatch = log.IsMatch,
                VerifiedBy = log.VerifiedBy,
                VerifiedAt = log.VerifiedAt
            }).ToList();

            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving verification log for CID={Cid}", cid);
            return StatusCode(500, new { error = "Failed to retrieve verification log" });
        }
    }

    /// <summary>
    /// Computes SHA-256, looks up stored hash, queries Filfox, writes VerificationLog.
    /// Best-effort — failures are logged but never block the file response.
    /// </summary>
    private async Task RecordVerificationAsync(string cid, byte[] fileContent)
    {
        try
        {
            using var sha256 = System.Security.Cryptography.SHA256.Create();
            var computedHashBytes = sha256.ComputeHash(fileContent);
            var computedHashHex = Convert.ToHexString(computedHashBytes);

            var report = await _reportRepo.GetByCidAsync(cid);
            bool? isMatch = null;

            if (report != null)
            {
                var storedHashHex = Convert.ToHexString(report.Sha256);
                isMatch = string.Equals(computedHashHex, storedHashHex, StringComparison.OrdinalIgnoreCase);
                _logger.LogInformation(
                    "SHA-256 verification CID={Cid}: computed={Computed}, stored={Stored}, match={Match}",
                    cid, computedHashHex, storedHashHex, isMatch);
            }
            else
            {
                _logger.LogWarning("No report found for CID={Cid}, skipping SHA-256 comparison", cid);
            }

            string? filfoxRef = null;
            try { filfoxRef = await _filfoxService.GetFilfoxUrlAsync(cid); }
            catch (Exception ex) { _logger.LogWarning(ex, "Filfox lookup failed for CID={Cid}", cid); }

            var verifiedBy = User.FindFirst("sub")?.Value ?? "public";

            if (report != null)
            {
                await _verificationLogRepo.CreateAsync(new CreateVerificationLogRequest
                {
                    ReportId = report.ReportId,
                    CidChecked = cid,
                    Sha256Checked = computedHashBytes,
                    IsMatch = isMatch ?? false,
                    FilfoxRef = filfoxRef,
                    VerifiedBy = verifiedBy
                });
            }

            Response.Headers.Append("X-Verification-Match", isMatch?.ToString() ?? "unknown");
            Response.Headers.Append("X-Filfox-Ref", filfoxRef ?? "");
            Response.Headers.Append("X-SHA256-Computed", computedHashHex);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to record verification for CID={Cid} — file will still be served", cid);
        }
    }
}
