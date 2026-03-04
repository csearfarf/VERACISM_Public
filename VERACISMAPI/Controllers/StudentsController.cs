using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Policy = "AdminOrTenant")]
public class StudentsController : ControllerBase
{
    private readonly IStudentRepository _studentRepo;
    private readonly IUserRepository _userRepo;
    private readonly IAuditRepository _auditRepo;
    private readonly ILogger<StudentsController> _logger;

    public StudentsController(
        IStudentRepository studentRepo,
        IUserRepository userRepo,
        IAuditRepository auditRepo,
        ILogger<StudentsController> logger)
    {
        _studentRepo = studentRepo;
        _userRepo = userRepo;
        _auditRepo = auditRepo;
        _logger = logger;
    }

    /// <summary>Get all active students for the caller's tenant (or specified tenant for admins).</summary>
    [HttpGet]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetStudents(
        [FromQuery] int? tenantId,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        try
        {
            var (resolvedTenantId, error) = await ResolveTenantIdAsync(tenantId);
            if (error != null) return error;
            if (page < 1) page = 1;
            if (pageSize < 1 || pageSize > 100) pageSize = 20;

            var students = await _studentRepo.GetAllByTenantAsync(resolvedTenantId, page, pageSize);
            var totalCount = await _studentRepo.GetCountByTenantAsync(resolvedTenantId);

            return Ok(new { tenantId = resolvedTenantId, page, pageSize, totalCount, count = students.Count, students });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching students");
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Get a specific student by ID.</summary>
    [HttpGet("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> GetStudentById(long id, [FromQuery] int? tenantId)
    {
        try
        {
            var (resolvedTenantId, error) = await ResolveTenantIdAsync(tenantId);
            if (error != null) return error;

            var student = await _studentRepo.GetByIdAsync(id);
            if (student == null || student.TenantId != resolvedTenantId)
                return NotFound(new { error = "Student not found" });

            return Ok(student);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching student: {StudentId}", id);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Create a new student record.</summary>
    [HttpPost]
    [ProducesResponseType(StatusCodes.Status201Created)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    public async Task<IActionResult> CreateStudent([FromBody] CreateStudentRequest request, [FromQuery] int? tenantId)
    {
        try
        {
            if (string.IsNullOrWhiteSpace(request.StudentNumber))
                return BadRequest(new { error = "StudentNumber is required" });
            if (string.IsNullOrWhiteSpace(request.FullName))
                return BadRequest(new { error = "FullName is required" });

            var (resolvedTenantId, error) = await ResolveTenantIdAsync(tenantId);
            if (error != null) return error;

            var existing = await _studentRepo.GetByStudentNumberAsync(resolvedTenantId, request.StudentNumber);
            if (existing != null)
                return Conflict(new { error = "A student with this student number already exists in this tenant" });

            var student = await _studentRepo.CreateAsync(resolvedTenantId, request);
            _logger.LogInformation("Student created: {StudentId} in tenant {TenantId}", student.StudentId, resolvedTenantId);

            _ = _auditRepo.LogAsync(new CreateAuditEventRequest
            {
                TenantId = resolvedTenantId,
                ActorUpn = await GetActorUpnAsync(),
                Action = "student.created",
                EntityType = "Student",
                EntityId = student.StudentId,
                MetaJson = System.Text.Json.JsonSerializer.Serialize(new { student.StudentNumber, student.FullName })
            });

            return CreatedAtAction(nameof(GetStudentById), new { id = student.StudentId }, student);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error creating student");
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Update an existing student. Only provided fields are updated.</summary>
    [HttpPut("{id}")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> UpdateStudent(long id, [FromBody] UpdateStudentRequest request, [FromQuery] int? tenantId)
    {
        try
        {
            var (resolvedTenantId, error) = await ResolveTenantIdAsync(tenantId);
            if (error != null) return error;

            var updated = await _studentRepo.UpdateAsync(resolvedTenantId, id, request);
            if (updated == null)
                return NotFound(new { error = "Student not found" });

            _ = _auditRepo.LogAsync(new CreateAuditEventRequest
            {
                TenantId = resolvedTenantId,
                ActorUpn = await GetActorUpnAsync(),
                Action = "student.updated",
                EntityType = "Student",
                EntityId = id,
                MetaJson = System.Text.Json.JsonSerializer.Serialize(request)
            });

            return Ok(updated);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error updating student: {StudentId}", id);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Soft-delete a student (sets is_active = 0).</summary>
    [HttpDelete("{id}")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    [ProducesResponseType(StatusCodes.Status404NotFound)]
    public async Task<IActionResult> DeleteStudent(long id, [FromQuery] int? tenantId)
    {
        try
        {
            var (resolvedTenantId, error) = await ResolveTenantIdAsync(tenantId);
            if (error != null) return error;

            var deleted = await _studentRepo.DeleteAsync(resolvedTenantId, id);
            if (!deleted)
                return NotFound(new { error = "Student not found" });

            _ = _auditRepo.LogAsync(new CreateAuditEventRequest
            {
                TenantId = resolvedTenantId,
                ActorUpn = await GetActorUpnAsync(),
                Action = "student.deleted",
                EntityType = "Student",
                EntityId = id
            });

            return NoContent();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error deleting student: {StudentId}", id);
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    private async Task<(int tenantId, IActionResult? error)> ResolveTenantIdAsync(int? requestedTenantId)
    {
        var isAdmin = User.HasClaim(c =>
            (c.Type == "https://veracism.com/role" && (c.Value == "admin" || c.Value == "admins")) ||
            (c.Type == "https://veracism.com/roles" && (c.Value == "admin" || c.Value == "admins")));

        var auth0UserId = User.FindFirst("sub")?.Value
            ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

        if (string.IsNullOrEmpty(auth0UserId))
            return (0, Unauthorized(new { error = "Invalid token" }));

        var user = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
        if (user == null)
            return (0, NotFound(new { error = "User not found in database" }));

        if (isAdmin)
        {
            if (requestedTenantId.HasValue) return (requestedTenantId.Value, null);
            if (user.TenantId.HasValue) return (user.TenantId.Value, null);
            return (0, BadRequest(new { error = "tenantId query parameter is required for admin users without a tenant assignment" }));
        }

        if (user.TenantId == null)
            return (0, BadRequest(new { error = "User is not assigned to a tenant" }));

        if (requestedTenantId.HasValue && requestedTenantId.Value != user.TenantId.Value)
            return (0, Forbid());

        return (user.TenantId.Value, null);
    }

    private async Task<string?> GetActorUpnAsync()
    {
        var auth0UserId = User.FindFirst("sub")?.Value
            ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
        if (string.IsNullOrEmpty(auth0UserId)) return null;
        var user = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
        return user?.Email ?? auth0UserId;
    }
}
