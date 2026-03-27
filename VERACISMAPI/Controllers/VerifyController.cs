using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Helpers;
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
    private readonly IUserRepository _userRepo;

    public VerifyController(
        IHttpClientFactory httpClientFactory,
        ILogger<VerifyController> logger,
        LighthouseConfig lighthouseConfig,
        IVerificationLogRepository verificationLogRepo,
        IFilfoxService filfoxService,
        IReportRepository reportRepo,
        IUserRepository userRepo)
    {
        _httpClientFactory = httpClientFactory;
        _logger = logger;
        _lighthouseConfig = lighthouseConfig;
        _verificationLogRepo = verificationLogRepo;
        _filfoxService = filfoxService;
        _reportRepo = reportRepo;
        _userRepo = userRepo;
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
            var guard = await EnforceTenantOwnershipAsync(cid);
            if (guard != null) return guard;

            _logger.LogInformation("Viewing encrypted file: CID={Cid}, Filename={Filename}", LogSanitizer.Sanitize(cid), LogSanitizer.Sanitize(filename));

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
            _logger.LogError(ex, "HTTP error while viewing encrypted file: CID={Cid}", LogSanitizer.Sanitize(cid));
            return StatusCode(500, new { error = "Failed to connect to Lighthouse service", details = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error viewing encrypted file: CID={Cid}", LogSanitizer.Sanitize(cid));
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
            var guard = await EnforceTenantOwnershipAsync(cid);
            if (guard != null) return guard;

            _logger.LogInformation("Downloading encrypted file: CID={Cid}, Filename={Filename}", LogSanitizer.Sanitize(cid), LogSanitizer.Sanitize(filename));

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
            _logger.LogError(ex, "HTTP error while downloading encrypted file: CID={Cid}", LogSanitizer.Sanitize(cid));
            return StatusCode(500, new { error = "Failed to connect to Lighthouse service", details = ex.Message });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error downloading encrypted file: CID={Cid}", LogSanitizer.Sanitize(cid));
            return StatusCode(500, new { error = "Failed to download encrypted file", details = ex.Message });
        }
    }

    /// <summary>Get public document metadata for a CID — no auth required</summary>
    [HttpGet("info/{cid}")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetPublicInfo([FromRoute] string cid)
    {
        if (string.IsNullOrWhiteSpace(cid))
            return BadRequest(new { error = "CID is required" });

        var report = await _reportRepo.GetByCidAsync(cid);
        if (report == null)
            return NotFound(new { found = false, error = "No report found for this CID" });

        return Ok(new
        {
            found       = true,
            filename    = report.Filename,
            mimeType    = report.MimeType,
            sha256      = Convert.ToHexString(report.Sha256),
            fileSize    = report.ByteSize,
            uploadedAt  = report.CreatedAt,
            status      = report.Status
        });
    }

    /// <summary>
    /// Lightweight access check — no Lighthouse call.
    /// Returns { canVerify: true/false } for the calling user against a given CID.
    /// Admins can always verify; tenants/integrators only if the report belongs to their tenant.
    /// </summary>
    [HttpGet("access/{cid}")]
    [Authorize(Policy = "AdminOrTenant")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetVerifyAccess([FromRoute] string cid)
    {
        if (string.IsNullOrWhiteSpace(cid))
            return BadRequest(new { error = "CID is required" });

        var isAdmin = User.HasClaim(c =>
            (c.Type == "https://veracism.com/role"  && (c.Value == "admin" || c.Value == "admins")) ||
            (c.Type == "https://veracism.com/roles" && (c.Value == "admin" || c.Value == "admins")));

        if (isAdmin)
            return Ok(new { canVerify = true });

        var report = await _reportRepo.GetByCidAsync(cid);
        if (report == null)
            return Ok(new { canVerify = false, reason = "Report not found" });

        var auth0UserId = User.FindFirst("sub")?.Value
            ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

        if (string.IsNullOrEmpty(auth0UserId))
            return Unauthorized(new { error = "Invalid token" });

        var callerUser = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
        var canVerify  = callerUser?.TenantId == report.TenantId;

        return Ok(new { canVerify });
    }

    /// <summary>
    /// Authenticated live verification — fetches from Lighthouse, computes SHA-256, checks Filfox.
    /// Admins can verify any CID. Tenants can only verify CIDs that belong to their own reports.
    /// </summary>
    [HttpGet("check/{cid}")]
    [Authorize(Policy = "AdminOrTenant")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    public async Task<IActionResult> CheckVerification([FromRoute] string cid, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(cid))
            return BadRequest(new { error = "CID is required" });

        // 1 ── look up stored report for tenant isolation check
        var report = await _reportRepo.GetByCidAsync(cid);

        // ── Tenant isolation: non-admins may only verify their own reports ──
        var isAdmin = User.HasClaim(c =>
            (c.Type == "https://veracism.com/role"  && (c.Value == "admin" || c.Value == "admins")) ||
            (c.Type == "https://veracism.com/roles" && (c.Value == "admin" || c.Value == "admins")));

        if (!isAdmin && report != null)
        {
            var auth0UserId = User.FindFirst("sub")?.Value
                ?? User.FindFirst("https://veracism.com/user_id")?.Value
                ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrEmpty(auth0UserId))
                return Unauthorized(new { error = "Invalid token" });

            var callerUser = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
            if (callerUser == null || callerUser.TenantId != report.TenantId)
                return Forbid();
        }

        // 2 ── use a coarse, non-PII label (JWT sub/email must not be stored in the public log)
        var verifiedBy = "authenticated";

        // 3 ── delegate to shared verification logic
        return await PerformVerificationCheckAsync(cid, verifiedBy, ct);
    }

    /// <summary>
    /// Public (anonymous) live verification — fetches from Lighthouse, computes SHA-256, checks Filfox.
    /// No authentication required. Intended for employers and external document verifiers.
    /// </summary>
    [HttpGet("public-check/{cid}")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> PublicCheckVerification([FromRoute] string cid, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(cid))
            return BadRequest(new { error = "CID is required" });

        return await PerformVerificationCheckAsync(cid, "public", ct);
    }

    /// <summary>
    /// Shared verification logic used by both authenticated and public check endpoints.
    /// Fetches file from Lighthouse, computes SHA-256, compares to stored hash, checks Filfox,
    /// writes a VerificationLog entry, and returns the verification result.
    /// </summary>
    private async Task<IActionResult> PerformVerificationCheckAsync(
        string cid, string verifiedBy, CancellationToken ct)
    {
        // 1 ── look up stored report — abort early if CID is not registered
        var report = await _reportRepo.GetByCidAsync(cid);
        if (report == null)
            return NotFound(new { error = "CID not found in VERACISM" });

        var storedSha256Hex = Convert.ToHexString(report.Sha256);

        // 2 ── fetch file from Lighthouse (best-effort)
        string? computedSha256Hex = null;
        bool?   sha256Match       = null;
        bool    inLighthouse      = false;
        string? lighthouseError   = null;

        try
        {
            var url        = $"{_lighthouseConfig.ServiceUrl}/view-encrypted/{cid}";
            var httpClient = _httpClientFactory.CreateClient();
            httpClient.Timeout = TimeSpan.FromMinutes(3);
            if (!string.IsNullOrEmpty(_lighthouseConfig.InternalApiKey))
                httpClient.DefaultRequestHeaders.Add("x-api-key", _lighthouseConfig.InternalApiKey);

            var response = await httpClient.GetAsync(url, ct);
            if (response.IsSuccessStatusCode)
            {
                inLighthouse = true;
                byte[] hashBytes;
                using (var sha = System.Security.Cryptography.SHA256.Create())
                await using (var stream = await response.Content.ReadAsStreamAsync(ct))
                    hashBytes = await sha.ComputeHashAsync(stream, ct);
                computedSha256Hex = Convert.ToHexString(hashBytes);

                sha256Match = string.Equals(computedSha256Hex, storedSha256Hex, StringComparison.OrdinalIgnoreCase);

                // Persist VerificationLog in a separate try/catch so a DB failure does NOT
                // clobber lighthouseError or alter the verification result.
                if (report != null)
                {
                    try
                    {
                        string? filfoxRefForLog = null;
                        try { filfoxRefForLog = await _filfoxService.GetFilfoxUrlAsync(cid, ct); } catch { /* best-effort */ }

                        await _verificationLogRepo.CreateAsync(new CreateVerificationLogRequest
                        {
                            ReportId      = report.ReportId,
                            CidChecked    = cid,
                            Sha256Checked = hashBytes,
                            IsMatch       = sha256Match ?? false,
                            FilfoxRef     = filfoxRefForLog,
                            VerifiedBy    = verifiedBy
                        });
                    }
                    catch (Exception dbEx)
                    {
                        _logger.LogWarning(dbEx, "Failed to persist verification log for CID={Cid}", LogSanitizer.Sanitize(cid));
                    }
                }
            }
            else
            {
                lighthouseError = $"Lighthouse returned {(int)response.StatusCode}";
            }
        }
        catch (Exception ex)
        {
            lighthouseError = "Lighthouse unavailable";
            _logger.LogWarning(ex, "Lighthouse fetch failed during verification check for CID={Cid}", LogSanitizer.Sanitize(cid));
        }

        // 3 ── check Filfox
        string? filfoxRef    = null;
        bool    filfoxIndexed = false;
        try
        {
            filfoxRef     = await _filfoxService.GetFilfoxUrlAsync(cid, ct);
            filfoxIndexed = filfoxRef != null;
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Filfox check failed for CID={Cid}", LogSanitizer.Sanitize(cid));
        }

        // 4 ── compose result
        return Ok(new
        {
            cid,
            found         = report != null,
            inLighthouse,
            filfoxIndexed,
            filfoxRef,
            sha256Match,
            computedSha256 = computedSha256Hex,
            storedSha256   = storedSha256Hex,
            lighthouseError,
            reportInfo     = report == null ? null : new
            {
                filename   = report.Filename,
                mimeType   = report.MimeType,
                fileSize   = report.ByteSize,
                uploadedAt = report.CreatedAt,
                status     = report.Status
            }
        });
    }

    /// <summary>Proxy Lighthouse deal status to avoid browser CORS restrictions — public, no auth required</summary>
    [HttpGet("deals/{cid}")]
    [AllowAnonymous]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetDealStatus([FromRoute] string cid, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(cid))
            return BadRequest(new { error = "CID is required" });

        try
        {
            var httpClient = _httpClientFactory.CreateClient();
            var url = $"https://api.lighthouse.storage/api/lighthouse/deal_status?cid={Uri.EscapeDataString(cid)}";
            var response = await httpClient.GetAsync(url, ct);
            var content = await response.Content.ReadAsStringAsync(ct);
            return Content(content, "application/json");
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Failed to fetch Lighthouse deal status for CID={Cid}", LogSanitizer.Sanitize(cid));
            return Content("[]", "application/json");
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
            _logger.LogError(ex, "Error retrieving verification log for CID={Cid}", LogSanitizer.Sanitize(cid));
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
                    LogSanitizer.Sanitize(cid), computedHashHex, storedHashHex, isMatch);
            }
            else
            {
                _logger.LogWarning("No report found for CID={Cid}, skipping SHA-256 comparison", LogSanitizer.Sanitize(cid));
            }

            string? filfoxRef = null;
            try { filfoxRef = await _filfoxService.GetFilfoxUrlAsync(cid); }
            catch (Exception ex) { _logger.LogWarning(ex, "Filfox lookup failed for CID={Cid}", LogSanitizer.Sanitize(cid)); }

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
            _logger.LogError(ex, "Failed to record verification for CID={Cid} — file will still be served", LogSanitizer.Sanitize(cid));
        }
    }

    /// <summary>
    /// Enforces tenant ownership for a given CID. Admins are allowed through unconditionally.
    /// Returns null if access is permitted, or an IActionResult to short-circuit the request.
    /// </summary>
    private async Task<IActionResult?> EnforceTenantOwnershipAsync(string cid)
    {
        var isAdmin = User.HasClaim(c =>
            (c.Type == "https://veracism.com/role"  && (c.Value == "admin" || c.Value == "admins")) ||
            (c.Type == "https://veracism.com/roles" && (c.Value == "admin" || c.Value == "admins")));

        if (isAdmin)
            return null;

        var report = await _reportRepo.GetByCidAsync(cid);
        if (report == null)
            return NotFound(new { error = "Document not found." });

        var auth0UserId = User.FindFirst("sub")?.Value
            ?? User.FindFirst("https://veracism.com/user_id")?.Value
            ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

        if (string.IsNullOrEmpty(auth0UserId))
            return Unauthorized(new { error = "Invalid token" });

        var callerUser = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
        if (callerUser == null)
            return Unauthorized(new { error = "User not recognized." });

        if (callerUser.TenantId != report.TenantId)
            return StatusCode(403, new { error = "Access to this document is not permitted." });

        return null;
    }
}
