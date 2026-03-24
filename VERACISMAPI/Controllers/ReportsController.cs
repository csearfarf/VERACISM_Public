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
            var isAdmin = User.HasClaim(c =>
                (c.Type == "https://veracism.com/role" && (c.Value == "admin" || c.Value == "admins")) ||
                (c.Type == "https://veracism.com/roles" && (c.Value == "admin" || c.Value == "admins")));

            if (!isAdmin)
            {
                var auth0UserId = User.FindFirst("sub")?.Value
                    ?? User.FindFirst("https://veracism.com/user_id")?.Value
                    ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

                if (string.IsNullOrEmpty(auth0UserId))
                    return Unauthorized(new { error = "Invalid token" });

                var callerUser = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
                if (callerUser?.TenantId != tenantId)
                    return Forbid();
            }

            _logger.LogInformation("Getting reports for tenant: {TenantId}, Page: {Page}, PageSize: {PageSize}",
                tenantId, page, pageSize);

            var result = await _reportRepo.GetReportsByTenantIdAsync(tenantId, page, pageSize);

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

            var result = await _reportRepo.GetReportsByCreatedByAsync(userId, page, pageSize);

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

            return Ok(report);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting report: {ReportId}", reportId);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }
}
