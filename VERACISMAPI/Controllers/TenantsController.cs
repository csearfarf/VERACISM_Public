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

    /// <summary>Create a new tenant (Admin only)</summary>
    [HttpPost]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(typeof(TenantResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> CreateTenant([FromBody] CreateTenantRequest request)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.Name))
                return BadRequest(new { error = "Name is required" });

            var tenant = new Tenant
            {
                Code = request.Code,
                Name = request.Name,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            var created = await _tenantRepository.CreateAsync(tenant);
            _logger.LogInformation("Tenant created: {TenantId} ({Name})", created.Id, created.Name);

            return CreatedAtAction(nameof(GetTenantById), new { id = created.Id }, MapToTenantResponse(created));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating tenant");
            return StatusCode(500, new { error = "Failed to create tenant", details = ex.Message });
        }
    }

    /// <summary>Update tenant name/code (Admin only)</summary>
    [HttpPut("{id}")]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(typeof(TenantResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateTenant(int id, [FromBody] UpdateTenantRequest request)
    {
        try
        {
            var updated = await _tenantRepository.UpdateAsync(id, request.Code, request.Name);
            if (updated == null)
                return NotFound(new { error = "Tenant not found" });

            _logger.LogInformation("Tenant updated: {TenantId}", id);
            return Ok(MapToTenantResponse(updated));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating tenant {TenantId}", id);
            return StatusCode(500, new { error = "Failed to update tenant", details = ex.Message });
        }
    }

    /// <summary>Activate or deactivate a tenant (Admin only)</summary>
    [HttpPatch("{id}/status")]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> SetTenantStatus(int id, [FromBody] UpdateTenantStatusRequest request)
    {
        try
        {
            var success = await _tenantRepository.SetStatusAsync(id, request.IsActive);
            if (!success)
                return NotFound(new { error = "Tenant not found" });

            _logger.LogInformation("Tenant {TenantId} status set to {IsActive}", id, request.IsActive);
            return NoContent();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating status for tenant {TenantId}", id);
            return StatusCode(500, new { error = "Failed to update tenant status", details = ex.Message });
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
