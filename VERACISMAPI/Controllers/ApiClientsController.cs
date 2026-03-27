using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api/apiclient")]
[Authorize(Policy = "AdminOrTenant")]
public class ApiClientsController : ControllerBase
{
    private readonly IApiClientRepository _apiClientRepo;
    private readonly IUserRepository _userRepo;
    private readonly IAuditRepository _auditRepo;
    private readonly ILogger<ApiClientsController> _logger;

    public ApiClientsController(
        IApiClientRepository apiClientRepo,
        IUserRepository userRepo,
        IAuditRepository auditRepo,
        ILogger<ApiClientsController> logger)
    {
        _apiClientRepo = apiClientRepo;
        _userRepo = userRepo;
        _auditRepo = auditRepo;
        _logger = logger;
    }

    private async Task<(int tenantId, string actorUpn, bool isAdmin)?> ResolveTenantAsync(int? requestedTenantId = null)
    {
        var isAdmin = User.HasClaim(c =>
            (c.Type == "https://veracism.com/role" && (c.Value == "admin" || c.Value == "admins")) ||
            (c.Type == "https://veracism.com/roles" && (c.Value == "admin" || c.Value == "admins")));

        var auth0UserId = User.FindFirst("sub")?.Value
            ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(auth0UserId)) return null;

        var user = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
        if (user == null) return null;

        int tenantId;
        if (isAdmin && requestedTenantId.HasValue)
            tenantId = requestedTenantId.Value;
        else if (user.TenantId.HasValue)
            tenantId = user.TenantId.Value;
        else
            return null;

        return (tenantId, user.Email ?? auth0UserId, isAdmin);
    }

    /// <summary>Get all API clients for a tenant.</summary>
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int? tenantId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
    {
        try
        {
            var ctx = await ResolveTenantAsync(tenantId);
            if (ctx == null) return Unauthorized(new { error = "Invalid token or user not found" });

            var (clients, total) = await _apiClientRepo.GetByTenantAsync(ctx.Value.tenantId, page, pageSize);
            return Ok(new { data = clients, total, page, pageSize });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting API clients");
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Get the API client that belongs to the currently authenticated user.</summary>
    [HttpGet("my")]
    public async Task<IActionResult> GetMy()
    {
        try
        {
            var auth0UserId = User.FindFirst("sub")?.Value
                ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(auth0UserId))
                return Unauthorized(new { error = "Invalid token" });

            var user = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
            if (user == null) return NotFound(new { error = "User not found" });

            var client = await _apiClientRepo.GetByUserIdAsync(user.Id);
            if (client == null) return NotFound(new { error = "No API client linked to this user" });

            return Ok(client);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting API client for current user");
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Get a specific API client by ID.</summary>
    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(long id)
    {
        try
        {
            var client = await _apiClientRepo.GetByIdAsync(id);
            if (client == null) return NotFound(new { error = "API client not found" });

            var ctx = await ResolveTenantAsync(client.TenantId);
            if (ctx == null) return Unauthorized(new { error = "Invalid token or user not found" });

            if (!ctx.Value.isAdmin && client.TenantId != ctx.Value.tenantId)
                return StatusCode(403, new { error = "Access to this resource is not permitted." });

            return Ok(client);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error getting API client {Id}", id);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Create a new API client for a tenant.</summary>
    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateApiClientRequest request, [FromQuery] int? tenantId)
    {
        try
        {
            var ctx = await ResolveTenantAsync(tenantId);
            if (ctx == null) return Unauthorized(new { error = "Invalid token or user not found" });

            var (client, rawApiKey) = await _apiClientRepo.CreateAsync(ctx.Value.tenantId, request);

            _ = _auditRepo.LogAsync(new CreateAuditEventRequest
            {
                TenantId = ctx.Value.tenantId,
                ActorUpn = ctx.Value.actorUpn,
                Action = "apiclient.created",
                EntityType = "ApiClient",
                EntityId = client.ClientId,
                MetaJson = $"{{\"name\":\"{client.Name}\"}}"
            });

            var response = new CreateApiClientResponse
            {
                ClientId = client.ClientId,
                TenantId = client.TenantId,
                Name = client.Name,
                Scopes = client.Scopes,
                IsActive = client.IsActive,
                CreatedAt = client.CreatedAt,
                ApiKeyPrefix = client.ApiKeyPrefix,
                ApiKey = rawApiKey
            };

            return CreatedAtAction(nameof(GetById), new { id = client.ClientId }, response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating API client");
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Update an API client's name or scopes.</summary>
    [HttpPut("{id}")]
    public async Task<IActionResult> Update(long id, [FromBody] UpdateApiClientRequest request)
    {
        try
        {
            var existing = await _apiClientRepo.GetByIdAsync(id);
            if (existing == null) return NotFound(new { error = "API client not found" });

            var ctx = await ResolveTenantAsync(existing.TenantId);
            if (ctx == null) return Unauthorized(new { error = "Invalid token or user not found" });

            if (!ctx.Value.isAdmin && existing.TenantId != ctx.Value.tenantId)
                return StatusCode(403, new { error = "Access to this resource is not permitted." });

            var updated = await _apiClientRepo.UpdateAsync(id, ctx.Value.tenantId, request);
            if (updated == null) return NotFound(new { error = "API client not found" });

            _ = _auditRepo.LogAsync(new CreateAuditEventRequest
            {
                TenantId = ctx.Value.tenantId,
                ActorUpn = ctx.Value.actorUpn,
                Action = "apiclient.updated",
                EntityType = "ApiClient",
                EntityId = id,
                MetaJson = $"{{\"name\":\"{updated.Name}\"}}"
            });

            return Ok(updated);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating API client {Id}", id);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Activate or deactivate an API client.</summary>
    [HttpPatch("{id}/status")]
    public async Task<IActionResult> SetStatus(long id, [FromBody] bool isActive)
    {
        try
        {
            var existing = await _apiClientRepo.GetByIdAsync(id);
            if (existing == null) return NotFound(new { error = "API client not found" });

            var ctx = await ResolveTenantAsync(existing.TenantId);
            if (ctx == null) return Unauthorized(new { error = "Invalid token or user not found" });

            if (!ctx.Value.isAdmin && existing.TenantId != ctx.Value.tenantId)
                return StatusCode(403, new { error = "Access to this resource is not permitted." });

            var ok = await _apiClientRepo.SetStatusAsync(id, ctx.Value.tenantId, isActive);
            if (!ok) return NotFound(new { error = "API client not found" });

            _ = _auditRepo.LogAsync(new CreateAuditEventRequest
            {
                TenantId = ctx.Value.tenantId,
                ActorUpn = ctx.Value.actorUpn,
                Action = isActive ? "apiclient.activated" : "apiclient.deactivated",
                EntityType = "ApiClient",
                EntityId = id
            });

            return Ok(new { id, isActive });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error setting API client {Id} status", id);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Delete an API client.</summary>
    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(long id)
    {
        try
        {
            var existing = await _apiClientRepo.GetByIdAsync(id);
            if (existing == null) return NotFound(new { error = "API client not found" });

            var ctx = await ResolveTenantAsync(existing.TenantId);
            if (ctx == null) return Unauthorized(new { error = "Invalid token or user not found" });

            if (!ctx.Value.isAdmin && existing.TenantId != ctx.Value.tenantId)
                return StatusCode(403, new { error = "Access to this resource is not permitted." });

            var ok = await _apiClientRepo.DeleteAsync(id, ctx.Value.tenantId);
            if (!ok) return NotFound(new { error = "API client not found" });

            _ = _auditRepo.LogAsync(new CreateAuditEventRequest
            {
                TenantId = ctx.Value.tenantId,
                ActorUpn = ctx.Value.actorUpn,
                Action = "apiclient.deleted",
                EntityType = "ApiClient",
                EntityId = id
            });

            return NoContent();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting API client {Id}", id);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }
}
