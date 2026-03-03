using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RolesController : ControllerBase
{
    private readonly IRoleRepository _roleRepository;
    private readonly ILogger<RolesController> _logger;

    public RolesController(
        IRoleRepository roleRepository,
        ILogger<RolesController> logger)
    {
        _roleRepository = roleRepository;
        _logger = logger;
    }

    /// <summary>
    /// Get all roles (Admin only)
    /// </summary>
    [HttpGet]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(typeof(IEnumerable<RoleResponse>), StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAllRoles()
    {
        try
        {
            _logger.LogInformation("Retrieving all roles");

            var roles = await _roleRepository.GetAllAsync();
            var roleResponses = roles.Select(MapToRoleResponse);

            _logger.LogInformation("Retrieved {Count} roles", roleResponses.Count());

            return Ok(roleResponses);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving roles");
            return StatusCode(500, new { error = "Failed to retrieve roles", details = ex.Message });
        }
    }

    /// <summary>
    /// Get role by ID (Admin only)
    /// </summary>
    [HttpGet("{id}")]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(typeof(RoleResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetRoleById(int id)
    {
        try
        {
            _logger.LogInformation("Retrieving role by ID: {RoleId}", id);

            var role = await _roleRepository.GetByIdAsync(id);
            if (role == null)
            {
                return NotFound(new { error = "Role not found" });
            }

            return Ok(MapToRoleResponse(role));
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error retrieving role {RoleId}", id);
            return StatusCode(500, new { error = "Failed to retrieve role", details = ex.Message });
        }
    }

    private RoleResponse MapToRoleResponse(Role role)
    {
        return new RoleResponse
        {
            RoleId = role.Id,
            Code = role.Code,
            Description = role.Description
        };
    }
}
