using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers;

/// <summary>
/// External API v1 — authenticated via X-API-Key header.
/// Endpoints documented at /docs in the frontend.
/// </summary>
[ApiController]
[Route("api/v1")]
[Authorize(Policy = "ApiKeyOnly")]
public class V1Controller : ControllerBase
{
    private readonly IReportRepository _reportRepo;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly LighthouseConfig _lighthouseConfig;
    private readonly ILogger<V1Controller> _logger;

    public V1Controller(
        IReportRepository reportRepo,
        IHttpClientFactory httpClientFactory,
        LighthouseConfig lighthouseConfig,
        ILogger<V1Controller> logger)
    {
        _reportRepo = reportRepo;
        _httpClientFactory = httpClientFactory;
        _lighthouseConfig = lighthouseConfig;
        _logger = logger;
    }

    private int CallerTenantId =>
        int.TryParse(User.FindFirst("tenant_id")?.Value, out var id) ? id : 0;

    private bool HasScope(string scope) =>
        User.HasClaim("scope", scope);

    /// <summary>Get scan report by CID. Requires read:reports scope.</summary>
    [HttpGet("reports/{cid}")]
    public async Task<IActionResult> GetReportByCid(string cid)
    {
        if (!HasScope("read:reports"))
            return Forbid();

        try
        {
            var report = await _reportRepo.GetByCidAsync(cid);
            if (report == null || report.TenantId != CallerTenantId)
                return NotFound(new { error = "Report not found" });

            // Get the full report with scan results to include threat level
            var fullReport = await _reportRepo.GetReportWithScanResultsAsync(report.ReportId);

            return Ok(new
            {
                cid = report.Cid,
                sha256 = Convert.ToHexString(report.Sha256).ToLowerInvariant(),
                filename = report.Filename,
                size = report.ByteSize,
                mimeType = report.MimeType,
                threatLevel = fullReport?.ThreatLevel ?? "UNKNOWN",
                status = report.Status == 2 ? "complete" : "processing",
                uploadedAt = report.CreatedAt,
                verificationUrl = $"/verify/{report.Cid}"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "V1 GetReportByCid error for CID {Cid}", cid);
            return StatusCode(500, new { error = "Internal server error" });
        }
    }

    /// <summary>Verify a document by CID. Returns verification status.</summary>
    [HttpGet("verify")]
    [AllowAnonymous]
    public async Task<IActionResult> Verify([FromQuery] string cid)
    {
        if (string.IsNullOrWhiteSpace(cid))
            return BadRequest(new { error = "cid query parameter is required" });

        try
        {
            var report = await _reportRepo.GetByCidAsync(cid);
            if (report == null)
                return Ok(new { verified = false, cid, message = "No record found for this CID" });

            var fullReport = await _reportRepo.GetReportWithScanResultsAsync(report.ReportId);

            return Ok(new
            {
                verified = report.Status == 2,
                cid = report.Cid,
                sha256 = Convert.ToHexString(report.Sha256).ToLowerInvariant(),
                threatLevel = fullReport?.ThreatLevel ?? "UNKNOWN",
                uploadedAt = report.CreatedAt
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "V1 Verify error for CID {Cid}", cid);
            return StatusCode(500, new { error = "Internal server error" });
        }
    }

    /// <summary>Download a document by CID via Lighthouse proxy. Requires read:reports scope.</summary>
    [HttpGet("reports/{cid}/download")]
    public async Task<IActionResult> DownloadByCid(string cid)
    {
        if (!HasScope("read:reports"))
            return Forbid();

        try
        {
            var report = await _reportRepo.GetByCidAsync(cid);
            if (report == null || report.TenantId != CallerTenantId)
                return NotFound(new { error = "Report not found" });

            var url = $"{_lighthouseConfig.ServiceUrl}/download-encrypted/{cid}";
            if (!string.IsNullOrWhiteSpace(report.Filename))
                url += $"?filename={Uri.EscapeDataString(report.Filename)}";

            var httpClient = _httpClientFactory.CreateClient();
            httpClient.Timeout = TimeSpan.FromMinutes(5);
            if (!string.IsNullOrEmpty(_lighthouseConfig.InternalApiKey))
                httpClient.DefaultRequestHeaders.Add("x-api-key", _lighthouseConfig.InternalApiKey);

            var response = await httpClient.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                _logger.LogError("Lighthouse download failed for CID {Cid}: {StatusCode} - {Error}",
                    cid, response.StatusCode, errorContent);
                return StatusCode(502, new { error = "Failed to retrieve file from storage" });
            }

            var fileContent = await response.Content.ReadAsByteArrayAsync();
            var contentType = response.Content.Headers.ContentType?.MediaType ?? "application/octet-stream";
            var downloadFilename = report.Filename ?? $"{cid}.bin";

            return File(fileContent, contentType, downloadFilename);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "V1 DownloadByCid error for CID {Cid}", cid);
            return StatusCode(500, new { error = "Failed to retrieve file" });
        }
    }

    /// <summary>Check IPFS storage status for a CID. Requires read:reports scope.</summary>
    [HttpGet("storage/{cid}/status")]
    public async Task<IActionResult> StorageStatus(string cid)
    {
        if (!HasScope("read:reports"))
            return Forbid();

        try
        {
            var report = await _reportRepo.GetByCidAsync(cid);
            if (report == null || report.TenantId != CallerTenantId)
                return NotFound(new { error = "Report not found" });

            return Ok(new
            {
                cid,
                status = report.Status == 2 ? "pinned" : "processing",
                accessible = report.Status == 2,
                size = report.ByteSize,
                pinnedAt = report.FinalizedAt ?? report.CreatedAt
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "V1 StorageStatus error for CID {Cid}", cid);
            return StatusCode(500, new { error = "Internal server error" });
        }
    }
}
