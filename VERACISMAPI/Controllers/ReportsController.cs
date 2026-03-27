using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "AdminOrTenant")]
public class ReportsController : ControllerBase
{
    private readonly IReportRepository _reportRepo;
    private readonly IUserRepository _userRepo;
    private readonly ILogger<ReportsController> _logger;

    public ReportsController(
        IReportRepository reportRepo,
        IUserRepository userRepo,
        ILogger<ReportsController> logger)
    {
        _reportRepo = reportRepo;
        _userRepo = userRepo;
        _logger = logger;
    }

    /// <summary>
    /// Get all reports for a specific tenants
    /// </summary>
    /// <param name="tenantId">Tenant ID</param>
    /// <param name="page">Page number (default: 1)</param>
    /// <param name="pageSize">Page size (default: 20)</param>
    [HttpGet("tenant/{tenantId}")]
    [ProducesResponseType(typeof(List<ReportWithScanResultsResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetReportsByTenant(int tenantId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        try
        {
            // Enforce tenant isolation: non-admin users may only view their own tenant's reports
            // Resolve the current user from the database — this is the single source of truth for role
            var auth0UserId = User.FindFirst("sub")?.Value
                ?? User.FindFirst("https://veracism.com/user_id")?.Value
                ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrEmpty(auth0UserId))
                return Unauthorized(new { error = "Invalid token" });

            var callerUser = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
            if (callerUser == null)
                return Unauthorized(new { error = "User not found" });

            // DB Role "1" = admin/SuperAdmin
            var isAdmin = callerUser.Role == "1";

            if (!isAdmin)
            {
                if (callerUser.TenantId != tenantId)
                    return Forbid();
            }

            _logger.LogInformation("Getting reports for tenant: {TenantId}, Page: {Page}, PageSize: {PageSize}",
                tenantId, page, pageSize);

            var result = await _reportRepo.GetReportsByTenantIdAsync(tenantId, page, pageSize, latestOnly: true, includeDeleted: isAdmin);

            return Ok(new
            {
                tenantId,
                page,
                pageSize,
                totalCount = result.TotalCount,
                count = result.Data.Count,
                reports = result.Data
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting reports for tenant: {TenantId}", tenantId);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>
    /// Get all reports created by a specific user
    /// </summary>
    /// <param name="userId">User ID (GUID)</param>
    /// <param name="page">Page number (default: 1)</param>
    /// <param name="pageSize">Page size (default: 20)</param>
    [HttpGet("user/{userId}")]
    [ProducesResponseType(typeof(List<ReportWithScanResultsResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetReportsByUser(Guid userId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        try
        {
            _logger.LogInformation("Getting reports for user: {UserId}, Page: {Page}, PageSize: {PageSize}",
                userId, page, pageSize);

            // Verify user exists
            var user = await _userRepo.GetByIdAsync(userId);
            if (user == null)
            {
                return NotFound(new { error = "User not found" });
            }

            // Resolve admin status from DB rather than JWT claims
            var auth0UserIdForAdmin = User.FindFirst("sub")?.Value
                ?? User.FindFirst("https://veracism.com/user_id")?.Value
                ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            var callerForAdmin = auth0UserIdForAdmin != null
                ? await _userRepo.GetByAuth0UserIdAsync(auth0UserIdForAdmin)
                : null;
            var isAdminForUser = callerForAdmin?.Role == "1";

            if (callerForAdmin == null) return Unauthorized();
            if (!isAdminForUser && callerForAdmin.TenantId != user.TenantId)
                return StatusCode(403, new { error = "Access to this user's reports is not permitted." });

            var result = await _reportRepo.GetReportsByCreatedByAsync(userId, page, pageSize, latestOnly: true, includeDeleted: isAdminForUser);

            return Ok(new
            {
                userId,
                userEmail = user.Email,
                userName = user.DisplayName,
                page,
                pageSize,
                totalCount = result.TotalCount,
                count = result.Data.Count,
                reports = result.Data
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting reports for user: {UserId}", userId);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>
    /// Get all reports created by the current authenticated user
    /// </summary>
    /// <param name="page">Page number (default: 1)</param>
    /// <param name="pageSize">Page size (default: 20)</param>
    [HttpGet("my-reports")]
    [ProducesResponseType(typeof(List<ReportWithScanResultsResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetMyReports([FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        try
        {
            // Get current user ID from token
            var auth0UserId = User.FindFirst("sub")?.Value
                ?? User.FindFirst("https://veracism.com/user_id")?.Value
                ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrEmpty(auth0UserId))
            {
                return Unauthorized(new { error = "Invalid token", message = "User ID not found in authentication token" });
            }

            // Get the actual database user from Users table
            var user = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
            if (user == null)
            {
                // Try by email as fallback
                var email = User.FindFirst("https://veracism.com/email")?.Value
                    ?? User.FindFirst("email")?.Value;

                if (!string.IsNullOrEmpty(email))
                {
                    user = await _userRepo.GetByEmailAsync(email);
                }

                if (user == null)
                {
                    return NotFound(new { error = "User not found in database" });
                }
            }

            if (!user.TenantId.HasValue)
            {
                return BadRequest(new { error = "User is not assigned to a tenant" });
            }

            _logger.LogInformation("Getting all reports for tenant: {TenantId}, Page: {Page}, PageSize: {PageSize}",
                user.TenantId, page, pageSize);

            var result = await _reportRepo.GetReportsByTenantIdAsync(user.TenantId.Value, page, pageSize);

            return Ok(new
            {
                tenantId = user.TenantId,
                page,
                pageSize,
                totalCount = result.TotalCount,
                count = result.Data.Count,
                reports = result.Data
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting reports for current user's tenant");
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>
    /// Get a specific report by ID with all scan results
    /// </summary>
    /// <param name="reportId">Report ID</param>
    [HttpGet("{reportId}")]
    [ProducesResponseType(typeof(ReportWithScanResultsResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetReportById(long reportId)
    {
        try
        {
            _logger.LogInformation("Getting report by ID: {ReportId}", reportId);

            var report = await _reportRepo.GetReportWithScanResultsAsync(reportId);

            if (report == null)
            {
                return NotFound(new { error = "Report not found" });
            }

            // Tenant isolation
            var auth0UserId = User.FindFirst("sub")?.Value
                ?? User.FindFirst("https://veracism.com/user_id")?.Value
                ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(auth0UserId))
                return Unauthorized(new { error = "Invalid token" });
            var callerUser = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
            if (callerUser == null) return Unauthorized();
            var isAdmin = callerUser.Role == "1";
            if (!isAdmin && callerUser.TenantId != report.TenantId)
                return StatusCode(403, new { error = "Access to this report is not permitted." });

            return Ok(report);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting report: {ReportId}", reportId);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>
    /// Get the full version history for a document chain containing the specified report
    /// </summary>
    /// <param name="reportId">Any report ID in the chain (root or child version)</param>
    [HttpGet("{reportId}/versions")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetVersionHistory(long reportId)
    {
        try
        {
            // Verify the report exists and belongs to this tenant
            var report = await _reportRepo.GetByIdAsync(reportId);
            if (report == null)
                return NotFound(new { error = "Report not found" });

            // Resolve admin status from DB rather than JWT claims
            var auth0UserId = User.FindFirst("sub")?.Value
                ?? User.FindFirst("https://veracism.com/user_id")?.Value
                ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrEmpty(auth0UserId))
                return Unauthorized(new { error = "Invalid token" });

            var callerUser = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
            if (callerUser == null)
                return Unauthorized(new { error = "User not found" });

            var isAdmin = callerUser.Role == "1";

            if (!isAdmin)
            {
                if (callerUser.TenantId != report.TenantId)
                    return Forbid();
            }

            var versions = await _reportRepo.GetVersionHistoryAsync(reportId);
            var rootReportId = report.ParentReportId ?? report.ReportId;

            return Ok(new
            {
                rootReportId,
                documentLabel = versions.FirstOrDefault()?.DocumentLabel,
                totalVersions = versions.Select(v => v.ReportId).Distinct().Count(),
                versions
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting version history for report: {ReportId}", reportId);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>
    /// Soft-delete a report (and its entire version chain) by setting status = 4.
    /// Only the owning tenant can delete their own reports.
    /// </summary>
    /// <param name="reportId">Any report ID in the chain (root or child)</param>
    [HttpDelete("{reportId}")]
    [Authorize(Policy = "TenantOnly")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteReport(long reportId)
    {
        try
        {
            var auth0UserId = User.FindFirst("sub")?.Value
                ?? User.FindFirst("https://veracism.com/user_id")?.Value
                ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrEmpty(auth0UserId))
                return Unauthorized(new { error = "Invalid token" });

            var callerUser = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
            if (callerUser?.TenantId == null)
                return Forbid();

            var affected = await _reportRepo.SoftDeleteChainAsync(reportId, callerUser.TenantId.Value);
            if (affected == 0)
                return NotFound(new { error = "Report not found or does not belong to your tenant" });

            _logger.LogInformation("Soft-deleted report chain for reportId={ReportId} by user={UserId}",
                reportId, callerUser.Id);

            return Ok(new { deleted = true, versionsAffected = affected });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error soft-deleting report: {ReportId}", reportId);
            return StatusCode(500, new { error = "Internal server error" });
        }
    }

    /// <summary>
    /// Get the latest version of the document chain containing the specified report
    /// </summary>
    /// <param name="reportId">Any report ID in the chain</param>
    [HttpGet("{reportId}/latest")]
    [ProducesResponseType(typeof(ReportWithScanResultsResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetLatestVersion(long reportId)
    {
        try
        {
            var versions = await _reportRepo.GetVersionHistoryAsync(reportId);
            if (versions.Count == 0)
                return NotFound(new { error = "Report not found" });

            // Tenant isolation
            var auth0UserId = User.FindFirst("sub")?.Value
                ?? User.FindFirst("https://veracism.com/user_id")?.Value
                ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(auth0UserId))
                return Unauthorized(new { error = "Invalid token" });
            var callerUser = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
            if (callerUser == null) return Unauthorized();
            var isAdmin = callerUser.Role == "1";
            if (!isAdmin && callerUser.TenantId != versions[0].TenantId)
                return StatusCode(403, new { error = "Access to this report is not permitted." });

            var latest = versions.OrderByDescending(v => v.VersionNumber).First();
            return Ok(latest);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting latest version for report: {ReportId}", reportId);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }
}
