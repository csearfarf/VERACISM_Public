using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Policy = "AdminOnly")]
public class AuditController : ControllerBase
{
    private readonly IAuditRepository _auditRepo;
    private readonly ILogger<AuditController> _logger;

    public AuditController(IAuditRepository auditRepo, ILogger<AuditController> logger)
    {
        _auditRepo = auditRepo;
        _logger = logger;
    }

    /// <summary>Get audit log entries. Admin only. Optionally filter by tenant.</summary>
    /// <param name="tenantId">Optional tenant ID filter (omit for all tenants)</param>
    /// <param name="page">Page number (default: 1)</param>
    /// <param name="pageSize">Page size (default: 50, max: 200)</param>
    [HttpGet("audit")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAuditLog(
        [FromQuery] int? tenantId,
        [FromQuery] string? actor,
        [FromQuery] string? action,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50)
    {
        try
        {
            if (page < 1) page = 1;
            if (pageSize < 1 || pageSize > 200) pageSize = 50;

            var events = await _auditRepo.GetByTenantAsync(tenantId, actor, action, page, pageSize);
            var totalCount = await _auditRepo.GetCountByTenantAsync(tenantId, actor, action);

            return Ok(new { tenantId, page, pageSize, totalCount, count = events.Count, events });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching audit log");
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }
}
