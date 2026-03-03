using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TenantsController : ControllerBase
{
    private readonly ITenantRepository _tenantRepository;
    private readonly ILogger<TenantsController> _logger;

    public TenantsController(
        ITenantRepository tenantRepository,
        ILogger<TenantsController> logger)
    {
        _tenantRepository = tenantRepository;
        _logger = logger;
    }

    /// <summary>
    /// Get all tenants (Admin only)
    /// </summary>
    [HttpGet]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(typeof(IEnumerable<TenantResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAllTenants([FromQuery] bool includeInactive = false)
    {
        try
        {
            _logger.LogInformation("Retrieving all tenants. IncludeInactive: {IncludeInactive}", includeInactive);

            var tenants = await _tenantRepository.GetAllAsync(includeInactive);
            var tenantResponses = tenants.Select(MapToTenantResponse);

            _logger.LogInformation("Retrieved {Count} tenants", tenantResponses.Count());

            return Ok(tenantResponses);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving tenants");
            return StatusCode(500, new { error = "Failed to retrieve tenants", details = ex.Message });
        }
    }

    /// <summary>
    /// Get tenant by ID (Admin only)
    /// </summary>
    [HttpGet("{id}")]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(typeof(TenantResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetTenantById(int id)
    {
        try
        {
            _logger.LogInformation("Retrieving tenant by ID: {TenantId}", id);

            var tenant = await _tenantRepository.GetByIdAsync(id);
            if (tenant == null)
            {
                return NotFound(new { error = "Tenant not found" });
            }

            return Ok(MapToTenantResponse(tenant));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving tenant {TenantId}", id);
            return StatusCode(500, new { error = "Failed to retrieve tenant", details = ex.Message });
        }
    }

    private TenantResponse MapToTenantResponse(Tenant tenant)
    {
        return new TenantResponse
        {
            TenantId = tenant.Id,
            Code = tenant.Code,
            Name = tenant.Name,
            IsActive = tenant.IsActive,
            CreatedAt = tenant.CreatedAt
        };
    }
}
