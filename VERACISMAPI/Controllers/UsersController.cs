using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Text.Json;
using VERACISMAPI.Helpers;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
  private readonly IUserRepository _userRepository;
  private readonly ITenantRepository _tenantRepository;
  private readonly IAuth0Service _auth0Service;
  private readonly IEmailService _emailService;
  private readonly IApiClientRepository _apiClientRepo;
  private readonly IAuditRepository _auditRepository;
  private readonly ILogger<UsersController> _logger;
  private readonly IConfiguration _configuration;

  public UsersController(
      IUserRepository userRepository,
      ITenantRepository tenantRepository,
      IAuth0Service auth0Service,
      IEmailService emailService,
      IApiClientRepository apiClientRepo,
      IAuditRepository auditRepository,
      ILogger<UsersController> logger,
      IConfiguration configuration)
  {
    _userRepository = userRepository;
    _tenantRepository = tenantRepository;
    _auth0Service = auth0Service;
    _emailService = emailService;
    _apiClientRepo = apiClientRepo;
    _auditRepository = auditRepository;
    _logger = logger;
    _configuration = configuration;
  }

  // Resolves the calling admin's email from JWT claims for audit actor field
  private string? ActorEmail =>
      User.FindFirst("https://veracism.com/email")?.Value
      ?? User.FindFirst("email")?.Value
      ?? User.FindFirst("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress")?.Value;

  private Task AuditAsync(string action, string entityType, Guid entityId, int tenantId, object? meta = null) =>
      _auditRepository.LogAsync(new CreateAuditEventRequest
      {
          TenantId = tenantId,
          ActorUpn = ActorEmail,
          Action = action,
          EntityType = entityType,
          EntityId = BitConverter.ToInt64(entityId.ToByteArray(), 0),
          MetaJson = meta is null ? null : JsonSerializer.Serialize(meta)
      });

  /// <summary>
  /// Register a new user and tenant (Public endpoint - no authentication required)
  /// </summary>
  [HttpPost("register")]
  [AllowAnonymous]
  [ProducesResponseType(typeof(UserResponse), StatusCodes.Status201Created)]
  [ProducesResponseType(StatusCodes.Status400BadRequest)]
  public async Task<IActionResult> Register([FromBody] RegisterUserRequest request)
  {
    try
    {
      // Validate request
      if (string.IsNullOrWhiteSpace(request.OrganizationName) ||
          string.IsNullOrWhiteSpace(request.EmailAddress) ||
          string.IsNullOrWhiteSpace(request.FullName))
      {
        return BadRequest(new { error = "Organization name, email address, and full name are required" });
      }

      // Check if user already exists
      var existingUser = await _userRepository.GetByEmailAsync(request.EmailAddress);
      if (existingUser != null)
      {
        return BadRequest(new { error = "User with this email already exists" });
      }

      // Step 1: Check if tenant exists, if not create it
      var tenant = await _tenantRepository.GetByNameAsync(request.OrganizationName);
      int tenantId;

      if (tenant == null)
      {
        // Create new tenant
        _logger.LogInformation("Creating new tenant: {OrganizationName}", LogSanitizer.Sanitize(request.OrganizationName));

        var newTenant = new Tenant
        {
          Name = request.OrganizationName,
          IsActive = true
        };

        var createdTenant = await _tenantRepository.CreateAsync(newTenant);
        tenantId = createdTenant.Id;

        _logger.LogInformation("Tenant created: {TenantName} with ID: {TenantId}",
            LogSanitizer.Sanitize(request.OrganizationName), tenantId);
      }
      else
      {
        // Use existing tenant
        tenantId = tenant.Id;
        _logger.LogInformation("Using existing tenant: {TenantName} with ID: {TenantId}",
            LogSanitizer.Sanitize(request.OrganizationName), tenantId);
      }

      // Step 2: Create user in database ONLY (NOT in Auth0)
      // Auth0 user will be created automatically when user logs in with Google
      // We store a placeholder Auth0UserId that will be updated on first login
      var user = new User
      {
        Auth0UserId = $"pending|{request.EmailAddress}", // Placeholder - will be updated on first Google login
        Email = request.EmailAddress,
        DisplayName = request.FullName,
        Role = "2", // Default role as tenant
        IsActive = false, // User needs admin approval
        TenantId = tenantId
      };

      var createdUser = await _userRepository.CreateAsync(user);

      _logger.LogInformation(
          "User pre-registered: {Email}, TenantId: {TenantId}. Waiting for Google login and admin approval.",
          LogSanitizer.Sanitize(request.EmailAddress), tenantId);

      await AuditAsync("user.registered", "User", createdUser.Id, tenantId,
          new { email = createdUser.Email, organizationName = request.OrganizationName, tenantId });

      // Send registration email
      try
      {
        await _emailService.SendRegistrationEmailAsync(
            request.EmailAddress,
            request.FullName,
            request.OrganizationName);
        _logger.LogInformation("Registration email sent to {Email}", LogSanitizer.MaskEmail(request.EmailAddress));
      }
      catch (Exception emailEx)
      {
        _logger.LogWarning(emailEx, "Failed to send registration email to {Email}, but user was created successfully", LogSanitizer.MaskEmail(request.EmailAddress));
        // Don't fail the registration if email fails
      }

      return CreatedAtAction(
          nameof(GetById),
          new { id = createdUser.Id },
          MapToUserResponse(createdUser)
      );
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error registering user");
      return StatusCode(500, new { error = "Failed to register user", details = ex.Message });
    }
  }

  /// <summary>
  /// Accept/Approve a registered user (Admin only)
  /// </summary>
  [HttpPost("{id}/accept")]
  [Authorize(Policy = "AdminOnly")]
  [ProducesResponseType(typeof(UserResponse), StatusCodes.Status200OK)]
  [ProducesResponseType(StatusCodes.Status404NotFound)]
  public async Task<IActionResult> AcceptUser(Guid id, [FromBody] AcceptUserRequest request)
  {
    try
    {
      var user = await _userRepository.GetByIdAsync(id);
      if (user == null)
      {
        return NotFound(new { error = "User not found" });
      }

      // Update user status and role
      user.IsActive = true;
      user.Role = request.Role;
      user.TenantId = request.TenantId;

      var updatedUser = await _userRepository.UpdateAsync(user);

      // Update role in Auth0 (RBAC role + app_metadata.role for the Auth0 Action)
      await _auth0Service.AssignRoleToUserAsync(user.Auth0UserId, request.Role);
      var acceptMetaRole = request.Role switch { "1" => "admin", "4" => "api_integrator", _ => "tenant" };
      await _auth0Service.SetAppMetadataRoleAsync(user.Auth0UserId, acceptMetaRole);

      _logger.LogInformation("User {UserId} accepted with role {Role}", LogSanitizer.Sanitize(id.ToString()), LogSanitizer.Sanitize(request.Role));

      await AuditAsync("user.approved", "User", updatedUser.Id, updatedUser.TenantId ?? 0,
          new { email = updatedUser.Email, role = request.Role, tenantId = updatedUser.TenantId });

      return Ok(MapToUserResponse(updatedUser));
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error accepting user {UserId}", id);
      return StatusCode(500, new { error = "Failed to accept user", details = ex.Message });
    }
  }

  /// <summary>
  /// Get users scoped to the current user's tenant (AdminOrTenant)
  /// </summary>
  [HttpGet("my-tenant")]
  [Authorize(Policy = "AdminOrTenant")]
  [ProducesResponseType(typeof(IEnumerable<UserResponse>), StatusCodes.Status200OK)]
  public async Task<IActionResult> GetMyTenantUsers([FromQuery] bool includeInactive = false)
  {
    try
    {
      var auth0UserId = User.FindFirst("sub")?.Value
          ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
      if (string.IsNullOrEmpty(auth0UserId))
        return Unauthorized(new { error = "Invalid token" });

      var caller = await _userRepository.GetByAuth0UserIdAsync(auth0UserId);
      if (caller?.TenantId == null)
        return BadRequest(new { error = "Not assigned to a tenant" });

      var users = await _userRepository.GetAllAsync(includeInactive);
      var tenantUsers = users.Where(u => u.TenantId == caller.TenantId).Select(MapToUserResponse);
      return Ok(tenantUsers);
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error getting tenant users");
      return StatusCode(500, new { error = "Failed to retrieve tenant users", details = ex.Message });
    }
  }

  /// <summary>
  /// Get all users (Admin only)
  /// </summary>
  [HttpGet]
  [Authorize(Policy = "AdminOnly")]
  [ProducesResponseType(typeof(IEnumerable<UserResponse>), StatusCodes.Status200OK)]
  public async Task<IActionResult> GetAll([FromQuery] bool includeInactive = false)
  {
    try
    {
      var users = await _userRepository.GetAllAsync(includeInactive);
      var userResponses = users.Select(MapToUserResponse);

      return Ok(userResponses);
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error getting all users");
      return StatusCode(500, new { error = "Failed to retrieve users", details = ex.Message });
    }
  }

  /// <summary>
  /// Get user by ID (Admin or the user themselves)
  /// </summary>
  [HttpGet("{id}")]
  [Authorize]
  [ProducesResponseType(typeof(UserResponse), StatusCodes.Status200OK)]
  [ProducesResponseType(StatusCodes.Status404NotFound)]
  public async Task<IActionResult> GetById(Guid id)
  {
    try
    {
      var user = await _userRepository.GetByIdAsync(id);
      if (user == null)
      {
        return NotFound(new { error = "User not found" });
      }

      // Check if user is admin or requesting their own info
      var currentUserAuth0Id = User.FindFirst("sub")?.Value;
      var isAdmin = User.HasClaim("https://veracism.com/role", "admin");

      if (!isAdmin && user.Auth0UserId != currentUserAuth0Id)
      {
        return Forbid();
      }

      return Ok(MapToUserResponse(user));
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error getting user {UserId}", id);
      return StatusCode(500, new { error = "Failed to retrieve user", details = ex.Message });
    }
  }

  /// <summary>
  /// Get current authenticated user's profile
  /// </summary>
  [HttpGet("me")]
  [Authorize]
  [ProducesResponseType(typeof(UserResponse), StatusCodes.Status200OK)]
  public async Task<IActionResult> GetCurrentUser()
  {
    try
    {
      // Get Auth0 user ID from claims (try multiple claim types)
      var auth0UserId = User.FindFirst("sub")?.Value
          ?? User.FindFirst("https://veracism.com/user_id")?.Value
          ?? User.FindFirst("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier")?.Value;

      if (string.IsNullOrEmpty(auth0UserId))
      {
        _logger.LogWarning("No Auth0 user ID found in token for /me endpoint");
        return Unauthorized(new { error = "User ID not found in token" });
      }

      _logger.LogInformation("Getting current user: {Auth0UserId}", auth0UserId);

      var user = await _userRepository.GetByAuth0UserIdAsync(auth0UserId);
      if (user == null)
      {
        _logger.LogWarning("User not found in database: {Auth0UserId}", auth0UserId);
        return NotFound(new { error = "User profile not found" });
      }

      // Update last login
      await _userRepository.UpdateLastLoginAsync(auth0UserId);

      _logger.LogInformation("Current user retrieved: {Email}, Role: {Role}", LogSanitizer.MaskEmail(user.Email), user.Role);

      return Ok(MapToUserResponse(user));
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error getting current user");
      return StatusCode(500, new { error = "Failed to retrieve user profile", details = ex.Message });
    }
  }

  /// <summary>
  /// Update user information (Admin or the user themselves)
  /// </summary>
  [HttpPut("{id}")]
  [Authorize]
  [ProducesResponseType(typeof(UserResponse), StatusCodes.Status200OK)]
  [ProducesResponseType(StatusCodes.Status404NotFound)]
  public async Task<IActionResult> Update(Guid id, [FromBody] UpdateUserRequest request)
  {
    try
    {
      var user = await _userRepository.GetByIdAsync(id);
      if (user == null)
      {
        return NotFound(new { error = "User not found" });
      }

      // Check if user is admin or updating their own info
      var currentUserAuth0Id = User.FindFirst("sub")?.Value;
      var isAdmin = User.HasClaim("https://veracism.com/role", "admin");

      if (!isAdmin && user.Auth0UserId != currentUserAuth0Id)
      {
        return Forbid();
      }

      // Update user properties
      if (!string.IsNullOrEmpty(request.DisplayName))
        user.DisplayName = request.DisplayName;

      if (!string.IsNullOrEmpty(request.ProfileImage))
        user.ProfileImage = request.ProfileImage;

      if (!string.IsNullOrEmpty(request.Preferences))
        user.Preferences = request.Preferences;

      if (isAdmin && request.TenantId.HasValue)
        user.TenantId = request.TenantId;

      user.RoleCode = request.RoleCode;

      user.Role = request.Role.ToString();
      user.IsActive = request.IsActive ?? user.IsActive;


      var updatedUser = await _userRepository.UpdateAsync(user);
      // Update in Auth0
      await _auth0Service.UpdateUserAsync(
          user.Auth0UserId,
          request.DisplayName,
          request.ProfileImage
      );
      _logger.LogInformation("User {UserId} updated", LogSanitizer.Sanitize(id.ToString()));

      var roleid = "";

      switch (user.RoleCode)
      {
        case "SUPER_ADMIN":
          roleid = _configuration["Auth0:RoleIds:SuperAdmin"] ?? "rol_7LQBd0OCRqoKMvOD";
          break;

        case "ADMIN_OFFICE":
          roleid = _configuration["Auth0:RoleIds:AdminOffice"] ?? "rol_Fq9JucJYbUzdO9Bi";
          break;

        case "IT_OFFICE":
          roleid = _configuration["Auth0:RoleIds:ItOffice"] ?? "rol_pifZv4pLswj3vmK4";
          break;

        case "AUDITOR":
          roleid = _configuration["Auth0:RoleIds:Auditor"] ?? "rol_83EgccQiYR5fwf5r";
          break;

        default:
          break;
      }

      if (!string.IsNullOrEmpty(roleid))
      {
        await _auth0Service.AssignRoleByIdAsync(user.Auth0UserId, roleid, user.RoleCode);
        var updateMetaRole = user.RoleCode switch
        {
          "SUPER_ADMIN" => "admin",
          "IT_OFFICE" => "api_integrator",
          _ => "tenant"
        };
        await _auth0Service.SetAppMetadataRoleAsync(user.Auth0UserId, updateMetaRole);
      }
      _logger.LogInformation("User {UserId} role updated to {RoleCode}", LogSanitizer.Sanitize(id.ToString()), LogSanitizer.Sanitize(roleid));

      await AuditAsync("user.updated", "User", updatedUser.Id, updatedUser.TenantId ?? 0,
          new { email = updatedUser.Email, roleCode = updatedUser.RoleCode, isActive = updatedUser.IsActive });

      return Ok(MapToUserResponse(updatedUser));
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error updating user {UserId}", id);
      return StatusCode(500, new { error = "Failed to update user", details = ex.Message });
    }
  }

  /// <summary>
  /// Delete user (Admin only)
  /// </summary>
  [HttpDelete("{id}")]
  [Authorize(Policy = "AdminOnly")]
  [ProducesResponseType(StatusCodes.Status204NoContent)]
  [ProducesResponseType(StatusCodes.Status404NotFound)]
  public async Task<IActionResult> Delete(Guid id)
  {
    try
    {
      var user = await _userRepository.GetByIdAsync(id);
      if (user == null)
      {
        return NotFound(new { error = "User not found" });
      }

      // Delete from Auth0 first
      await _auth0Service.DeleteUserAsync(user.Auth0UserId);

      // Delete from database
      await _userRepository.DeleteAsync(id);

      _logger.LogInformation("User {UserId} deleted", LogSanitizer.Sanitize(id.ToString()));

      await AuditAsync("user.deleted", "User", user.Id, user.TenantId ?? 0,
          new { email = user.Email });

      return NoContent();
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error deleting user {UserId}", id);
      return StatusCode(500, new { error = "Failed to delete user", details = ex.Message });
    }
  }

  /// <summary>
  /// Deactivate user (Admin only) - soft delete
  /// </summary>
  [HttpPost("{id}/deactivate")]
  [Authorize(Policy = "AdminOnly")]
  [ProducesResponseType(typeof(UserResponse), StatusCodes.Status200OK)]
  [ProducesResponseType(StatusCodes.Status404NotFound)]
  public async Task<IActionResult> Deactivate(Guid id)
  {
    try
    {
      var user = await _userRepository.GetByIdAsync(id);
      if (user == null)
      {
        return NotFound(new { error = "User not found" });
      }

      user.IsActive = false;
      var updatedUser = await _userRepository.UpdateAsync(user);

      _logger.LogInformation("User {UserId} deactivated", LogSanitizer.Sanitize(id.ToString()));

      await AuditAsync("user.deactivated", "User", updatedUser.Id, updatedUser.TenantId ?? 0,
          new { email = updatedUser.Email });

      return Ok(MapToUserResponse(updatedUser));
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error deactivating user {UserId}", id);
      return StatusCode(500, new { error = "Failed to deactivate user", details = ex.Message });
    }
  }

  /// <summary>
  /// Reactivate user and link to Google OAuth account (Admin only)
  /// </summary>
  [HttpPost("{id}/activate")]
  [Authorize(Policy = "AdminOnly")]
  [ProducesResponseType(typeof(UserResponse), StatusCodes.Status200OK)]
  [ProducesResponseType(StatusCodes.Status404NotFound)]
  public async Task<IActionResult> Activate(Guid id)
  {
    try
    {
      var user = await _userRepository.GetByIdAsync(id);
      if (user == null)
      {
        return NotFound(new { error = "User not found" });
      }

      // Activate the user
      user.IsActive = true;

      // Convert role number to role name and role ID for Auth0
      // Database: 1 = admin, 2 = tenant
      // Auth0: rol_XXXXXXX (Admin), rol_Fq9JucJYbUzdO9Bi (Tenants)
      string roleName = user.Role == "1" ? "Admin" : "Tenants";
      string roleId = user.Role == "1"
        ? (_configuration["Auth0:RoleIds:SuperAdmin"] ?? "rol_7LQBd0OCRqoKMvOD")
        : (_configuration["Auth0:RoleIds:AdminOffice"] ?? "rol_Fq9JucJYbUzdO9Bi");
      // app_metadata.role is what the Auth0 Action uses to set token claims.
      // RBAC role assignments alone are intentionally ignored by the Action.
      string metaRole = user.Role switch { "1" => "admin", "4" => "api_integrator", _ => "tenant" };
      _logger.LogInformation("User {Email} has role: {Role} → Auth0 Role: {RoleName} ({RoleId})", LogSanitizer.MaskEmail(user.Email), user.Role, roleName, roleId);

      // Check if Auth0UserId is still a placeholder (pending|email)
      if (user.Auth0UserId.StartsWith("pending|"))
      {
        _logger.LogInformation("User {Email} has placeholder Auth0UserId: {Auth0UserId}. Searching for Google account in Auth0...", LogSanitizer.MaskEmail(user.Email), LogSanitizer.Sanitize(user.Auth0UserId));

        try
        {
          // Search for user's Google OAuth account in Auth0
          var auth0Users = await _auth0Service.SearchUsersByEmailAsync(user.Email);

          if (auth0Users != null && auth0Users.Any())
          {
            _logger.LogInformation("Found {Count} Auth0 accounts for {Email}",
                auth0Users.Count, LogSanitizer.MaskEmail(user.Email));

            // Find the Google OAuth user
            var googleUser = auth0Users.FirstOrDefault(u => u.StartsWith("google-oauth2|"));

            if (!string.IsNullOrEmpty(googleUser))
            {
              // Link the Google OAuth account
              _logger.LogInformation("Linking user {Email} to Google OAuth account: {Auth0UserId}", LogSanitizer.MaskEmail(user.Email), LogSanitizer.Sanitize(googleUser));
              user.Auth0UserId = googleUser;

              // Assign Auth0 RBAC role and app_metadata.role (used by the Auth0 Action for token claims)
              _logger.LogInformation("Assigning Auth0 Role '{RoleName}' (ID: {RoleId}) to user {Auth0UserId}", roleName, roleId, LogSanitizer.Sanitize(googleUser));
              await _auth0Service.AssignRoleByIdAsync(googleUser, roleId, roleName);
              await _auth0Service.SetAppMetadataRoleAsync(googleUser, metaRole);
              _logger.LogInformation("Successfully assigned Auth0 Role '{RoleName}' and app_metadata.role='{MetaRole}' to user {Auth0UserId}", roleName, metaRole, LogSanitizer.Sanitize(googleUser));
            }
            else
            {
              _logger.LogWarning("No Google OAuth account found for {Email} in Auth0. User must login with Google first.",
                  LogSanitizer.MaskEmail(user.Email));
            }
          }
          else
          {
            _logger.LogWarning("No Auth0 accounts found for {Email}. User must login with Google first to create their account.", LogSanitizer.MaskEmail(user.Email));
          }
        }
        catch (Exception auth0Ex)
        {
          _logger.LogWarning(auth0Ex, "Could not search/link Auth0 account for {Email}. User can still login - linking will happen on first login.", LogSanitizer.MaskEmail(user.Email));
        }
      }
      else if (user.Auth0UserId.StartsWith("google-oauth2|"))
      {
        // User already has a valid Google OAuth Auth0UserId, update the role
        _logger.LogInformation("User {Email} already has Google OAuth Auth0UserId: {Auth0UserId}. Assigning Auth0 Role '{RoleName}' (ID: {RoleId})...",
            LogSanitizer.MaskEmail(user.Email), LogSanitizer.Sanitize(user.Auth0UserId), roleName, roleId);

        try
        {
          await _auth0Service.AssignRoleByIdAsync(user.Auth0UserId, roleId, roleName);
          await _auth0Service.SetAppMetadataRoleAsync(user.Auth0UserId, metaRole);
          _logger.LogInformation("Successfully assigned Auth0 Role '{RoleName}' and app_metadata.role='{MetaRole}' to user {Auth0UserId}", roleName, metaRole, LogSanitizer.Sanitize(user.Auth0UserId));
        }
        catch (Exception auth0Ex)
        {
          _logger.LogWarning(auth0Ex, "Could not assign Auth0 role for {Email}. Will retry on next login.", LogSanitizer.MaskEmail(user.Email));
        }
      }
      else
      {
        _logger.LogWarning("User {Email} has non-Google Auth0UserId: {Auth0UserId}. This shouldn't happen as VERACISM only supports Google OAuth.",
            LogSanitizer.MaskEmail(user.Email), LogSanitizer.Sanitize(user.Auth0UserId));
      }

      // Save user to database
      _logger.LogInformation("Saving user {Email} to database with Auth0UserId: {Auth0UserId}, IsActive: {IsActive}",
          LogSanitizer.MaskEmail(user.Email), LogSanitizer.Sanitize(user.Auth0UserId), user.IsActive);

      var updatedUser = await _userRepository.UpdateAsync(user);

      _logger.LogInformation("User {UserId} ({Email}) successfully activated!", LogSanitizer.Sanitize(id.ToString()), LogSanitizer.MaskEmail(user.Email));
      _logger.LogInformation("   - Auth0UserId: {Auth0UserId}", LogSanitizer.Sanitize(updatedUser.Auth0UserId));
      _logger.LogInformation("   - IsActive: {IsActive}", updatedUser.IsActive);
      _logger.LogInformation("   - Role: {Role} ({RoleName})", LogSanitizer.Sanitize(updatedUser.Role), roleName);

      await AuditAsync("user.activated", "User", updatedUser.Id, updatedUser.TenantId ?? 0,
          new { email = updatedUser.Email, roleName });

      // Send activation email
      try
      {
        await _emailService.SendActivationEmailAsync(updatedUser.Email, updatedUser.DisplayName ?? "User");
        _logger.LogInformation("Activation email sent to {Email}", LogSanitizer.MaskEmail(updatedUser.Email));
      }
      catch (Exception emailEx)
      {
        _logger.LogWarning(emailEx, "Failed to send activation email to {Email}", LogSanitizer.MaskEmail(updatedUser.Email));
        // Don't fail the activation if email fails
      }

      return Ok(new
      {
        success = true,
        message = $"User {updatedUser.Email} activated successfully",
        user = MapToUserResponse(updatedUser),
        linkedToAuth0 = updatedUser.Auth0UserId.StartsWith("google-oauth2|"),
        auth0UserId = updatedUser.Auth0UserId,
        roleAssigned = roleName,
        emailSent = true
      });
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error activating user {UserId}", id);
      return StatusCode(500, new { error = "Failed to activate user", details = ex.Message });
    }
  }

  /// <summary>
  /// Check if user exists and is active (Public endpoint for Auth0 Action validation)
  /// </summary>
  [HttpGet("check-exists")]
  [AllowAnonymous]
  [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
  public async Task<IActionResult> CheckUserExists([FromQuery] string email)
  {
    try
    {
      if (string.IsNullOrWhiteSpace(email))
      {
        return BadRequest(new { error = "Email is required" });
      }

      _logger.LogInformation("Checking if user exists: {Email}", LogSanitizer.MaskEmail(email));

      var user = await _userRepository.GetByEmailAsync(email);

      if (user == null)
      {
        _logger.LogInformation("User {Email} not found in database", LogSanitizer.MaskEmail(email));
        return Ok(new
        {
          exists = false,
          isActive = false,
          role = (string?)null,
          message = "User not registered"
        });
      }

      _logger.LogInformation("User {Email} found. IsActive: {IsActive}, Role: {Role}",
          LogSanitizer.MaskEmail(email), user.IsActive, user.Role);

      return Ok(new
      {
        exists = true,
        isActive = user.IsActive,
        role = user.Role,
        email = user.Email,
        displayName = user.DisplayName
      });
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error checking user existence for {Email}", LogSanitizer.MaskEmail(email));
      return StatusCode(500, new { error = "Failed to check user", details = ex.Message });
    }
  }

  /// <summary>
  /// Link Auth0 Google OAuth user ID to database record (Public endpoint for Auth0 Action)
  /// </summary>
  [HttpPost("link-auth0")]
  [AllowAnonymous]
  [ProducesResponseType(StatusCodes.Status200OK)]
  public async Task<IActionResult> LinkAuth0User([FromBody] LinkAuth0UserRequest request)
  {
    try
    {
      if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.Auth0UserId))
      {
        return BadRequest(new { error = "Email and Auth0UserId are required" });
      }

      _logger.LogInformation("Linking Auth0 user {Auth0UserId} to {Email}", LogSanitizer.Sanitize(request.Auth0UserId), LogSanitizer.MaskEmail(request.Email));

      var user = await _userRepository.GetByEmailAsync(request.Email);

      if (user == null)
      {
        _logger.LogWarning("Cannot link Auth0 user - user {Email} not found", LogSanitizer.MaskEmail(request.Email));
        return NotFound(new { error = "User not found" });
      }

      // Update Auth0UserId if it's still the placeholder or different
      if (user.Auth0UserId.StartsWith("pending|") || user.Auth0UserId != request.Auth0UserId)
      {
        user.Auth0UserId = request.Auth0UserId;
        await _userRepository.UpdateAsync(user);
        _logger.LogInformation("Auth0 user {Auth0UserId} linked to {Email}", LogSanitizer.Sanitize(request.Auth0UserId), LogSanitizer.MaskEmail(request.Email));
      }
      else
      {
        _logger.LogInformation("Auth0 user already linked for {Email}", LogSanitizer.MaskEmail(request.Email));
      }

      return Ok(new { message = "Auth0 user linked successfully", email = user.Email });
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error linking Auth0 user");
      return StatusCode(500, new { error = "Failed to link Auth0 user", details = ex.Message });
    }
  }

  /// <summary>
  /// Get Google OAuth user ID from Auth0 by email (Admin only - for testing)
  /// </summary>
  [HttpGet("auth0-lookup/{email}")]
  [Authorize(Policy = "AdminOnly")]
  [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
  public async Task<IActionResult> GetAuth0UserId(string email)
  {
    try
    {
      _logger.LogInformation("Looking up Auth0 user for email: {Email}", LogSanitizer.MaskEmail(email));

      var auth0Users = await _auth0Service.SearchUsersByEmailAsync(email);

      if (auth0Users == null || !auth0Users.Any())
      {
        return NotFound(new
        {
          found = false,
          message = "No Auth0 users found for this email",
          email
        });
      }

      var googleUser = auth0Users.FirstOrDefault(u => u.StartsWith("google-oauth2|"));

      return Ok(new
      {
        found = true,
        email,
        totalAccounts = auth0Users.Count,
        allAccounts = auth0Users,
        googleOAuthAccount = googleUser,
        hasGoogleAccount = !string.IsNullOrEmpty(googleUser),
        message = !string.IsNullOrEmpty(googleUser)
              ? "Google OAuth account found!"
              : "No Google OAuth account found. User must login with Google first."
      });
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error looking up Auth0 user for {Email}", LogSanitizer.MaskEmail(email));
      return StatusCode(500, new { error = "Failed to lookup Auth0 user", details = ex.Message });
    }
  }

  /// <summary>Invite a new user into the caller's tenant (create User + ApiClient + send Auth0 invite).</summary>
  [HttpPost("invite")]
  [Authorize(Policy = "AdminOrTenant")]
  [ProducesResponseType(StatusCodes.Status201Created)]
  [ProducesResponseType(StatusCodes.Status409Conflict)]
  public async Task<IActionResult> InviteTenantUser([FromBody] InviteUserRequest request)
  {
    try
    {
      if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.DisplayName))
        return BadRequest(new { error = "Email and name are required" });

      var auth0Caller = User.FindFirst("sub")?.Value
          ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
      var caller = await _userRepository.GetByAuth0UserIdAsync(auth0Caller!);
      if (caller?.TenantId == null)
        return BadRequest(new { error = "Not assigned to a tenant" });
      var tenantId = caller.TenantId.Value;

      var existing = await _userRepository.GetByEmailAsync(request.Email);
      if (existing != null && existing.TenantId == tenantId)
        return Conflict(new { error = "A user with this email already exists in your tenant" });

      // Store a pending placeholder — no Auth0 account created yet.
      // ValidateUserExistsFilter will upgrade this to the real Auth0UserId
      // on the invitee's first Google login.
      var user = new User
      {
        Auth0UserId = $"pending|{request.Email}",
        Email = request.Email,
        DisplayName = request.DisplayName,
        Role = "4",
        IsActive = true,
        TenantId = tenantId
      };
      var createdUser = await _userRepository.CreateAsync(user);

      // Create ApiClient linked to the new user
      var apiClientRequest = new CreateApiClientRequest { Name = request.DisplayName, Scopes = request.Scopes };
      var (apiClient, rawApiKey) = await _apiClientRepo.CreateAsync(tenantId, apiClientRequest, createdUser.Id);

      // Send branded VERACISM invite email — best-effort
      try { await _emailService.SendTenantInviteEmailAsync(request.Email, request.DisplayName, caller.DisplayName ?? caller.Email); }
      catch (Exception ex) { _logger.LogWarning(ex, "Could not send invite email"); }

      _logger.LogInformation("Tenant user invited in tenant {TenantId}", tenantId);
      await AuditAsync("tenant_user.invited", "User", createdUser.Id, tenantId,
          new { email = createdUser.Email, displayName = createdUser.DisplayName, tenantId });

      var response = MapToUserResponse(createdUser);
      return CreatedAtAction(nameof(GetById), new { id = createdUser.Id }, new { user = response, apiKey = rawApiKey });
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error inviting tenant user");
      return StatusCode(500, new { error = "Failed to invite user", details = ex.Message });
    }
  }

  /// <summary>Admin creates a new tenant (ADMIN_OFFICE) user in any tenant and sends invite email.</summary>
  [HttpPost("admin-invite")]
  [Authorize(Policy = "AdminOnly")]
  [ProducesResponseType(StatusCodes.Status201Created)]
  [ProducesResponseType(StatusCodes.Status409Conflict)]
  public async Task<IActionResult> AdminInviteTenantUser([FromBody] AdminInviteTenantUserRequest request)
  {
    try
    {
      if (string.IsNullOrWhiteSpace(request.Email) || string.IsNullOrWhiteSpace(request.DisplayName))
        return BadRequest(new { error = "Email and display name are required" });

      if (!request.TenantId.HasValue && string.IsNullOrWhiteSpace(request.TenantName))
        return BadRequest(new { error = "Either an existing organization or a new organization name is required" });

      var existing = await _userRepository.GetByEmailAsync(request.Email);
      if (existing != null)
        return Conflict(new { error = "A user with this email already exists in the system" });

      // Resolve or create the tenant
      int resolvedTenantId;
      if (request.TenantId.HasValue)
      {
        var tenant = await _tenantRepository.GetByIdAsync(request.TenantId.Value);
        if (tenant == null)
          return BadRequest(new { error = "Organization not found" });
        resolvedTenantId = request.TenantId.Value;
      }
      else
      {
        // Check if a tenant with that name already exists; reuse if so
        var existingTenant = await _tenantRepository.GetByNameAsync(request.TenantName!.Trim());
        if (existingTenant != null)
        {
          resolvedTenantId = existingTenant.Id;
        }
        else
        {
          var newTenant = await _tenantRepository.CreateAsync(new Tenant
          {
            Name = request.TenantName!.Trim(),
            Code = request.TenantName!.Trim().ToUpper().Replace(" ", "_")[..Math.Min(20, request.TenantName!.Trim().Length)],
            IsActive = true
          });
          resolvedTenantId = newTenant.Id;
          _logger.LogInformation("Created new tenant '{Name}' with ID {TenantId}", newTenant.Name, newTenant.Id);
        }
      }

      var callerAuth0Id = User.FindFirst("sub")?.Value
          ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
      var caller = callerAuth0Id != null ? await _userRepository.GetByAuth0UserIdAsync(callerAuth0Id) : null;
      var invitedByName = caller?.DisplayName ?? caller?.Email ?? "Administrator";

      var user = new User
      {
        Auth0UserId = $"pending|{request.Email}",
        Email = request.Email,
        DisplayName = request.DisplayName,
        Role = "2",        // ADMIN_OFFICE / tenant
        RoleCode = "ADMIN_OFFICE",
        IsActive = true,
        TenantId = resolvedTenantId
      };
      var createdUser = await _userRepository.CreateAsync(user);

      try { await _emailService.SendTenantInviteEmailAsync(request.Email, request.DisplayName, invitedByName); }
      catch (Exception ex) { _logger.LogWarning(ex, "Could not send invite email"); }

      _logger.LogInformation("Admin invited tenant user in tenant {TenantId}", resolvedTenantId);
      await AuditAsync("tenant_user.invited", "User", createdUser.Id, resolvedTenantId,
          new { email = createdUser.Email, displayName = createdUser.DisplayName, tenantId = resolvedTenantId, invitedBy = invitedByName });
      return CreatedAtAction(nameof(GetById), new { id = createdUser.Id }, MapToUserResponse(createdUser));
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error inviting tenant user (admin)");
      return StatusCode(500, new { error = "Failed to invite tenant user", details = ex.Message });
    }
  }

  /// <summary>Update a tenant user's email, name, and API client scopes.</summary>
  [HttpPut("{id}/tenant")]
  [Authorize(Policy = "AdminOrTenant")]
  [ProducesResponseType(StatusCodes.Status200OK)]
  [ProducesResponseType(StatusCodes.Status404NotFound)]
  public async Task<IActionResult> UpdateTenantUser(Guid id, [FromBody] UpdateTenantUserRequest request)
  {
    try
    {
      var auth0Caller = User.FindFirst("sub")?.Value
          ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
      var caller = await _userRepository.GetByAuth0UserIdAsync(auth0Caller!);
      if (caller?.TenantId == null)
        return BadRequest(new { error = "Not assigned to a tenant" });
      var tenantId = caller.TenantId.Value;

      var user = await _userRepository.GetByIdAsync(id);
      if (user == null || user.TenantId != tenantId)
        return NotFound(new { error = "User not found" });

      var oldDisplayName = user.DisplayName;

      if (!string.IsNullOrWhiteSpace(request.Email)) user.Email = request.Email;
      if (!string.IsNullOrWhiteSpace(request.DisplayName)) user.DisplayName = request.DisplayName;

      var updatedUser = await _userRepository.UpdateAsync(user);

      // Update matching ApiClient for this tenant (search all pages)
      if (request.Scopes != null || request.DisplayName != null)
      {
        ApiClient? linkedClient = null;
        int searchPage = 1;
        const int searchPageSize = 100;
        while (linkedClient == null)
        {
          var (pageClients, total) = await _apiClientRepo.GetByTenantAsync(tenantId, searchPage, searchPageSize);
          linkedClient = pageClients.FirstOrDefault(c => c.Name == oldDisplayName);
          if (linkedClient != null || searchPage * searchPageSize >= total) break;
          searchPage++;
        }
        if (linkedClient != null)
        {
          await _apiClientRepo.UpdateAsync(linkedClient.ClientId, tenantId, new UpdateApiClientRequest
          {
            Name = request.DisplayName ?? linkedClient.Name,
            ScopeJson = request.Scopes != null
                ? System.Text.Json.JsonSerializer.Serialize(request.Scopes)
                : null
          });
        }
      }

      await AuditAsync("tenant_user.updated", "User", updatedUser.Id, tenantId,
          new { email = updatedUser.Email, displayName = updatedUser.DisplayName });
      return Ok(MapToUserResponse(updatedUser));
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error updating tenant user {UserId}", id);
      return StatusCode(500, new { error = "Failed to update user", details = ex.Message });
    }
  }

  /// <summary>Delete a tenant user and their associated ApiClient records.</summary>
  [HttpDelete("{id}/tenant")]
  [Authorize(Policy = "AdminOrTenant")]
  [ProducesResponseType(StatusCodes.Status204NoContent)]
  [ProducesResponseType(StatusCodes.Status404NotFound)]
  public async Task<IActionResult> DeleteTenantUser(Guid id)
  {
    try
    {
      var auth0Caller = User.FindFirst("sub")?.Value
          ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
      var caller = await _userRepository.GetByAuth0UserIdAsync(auth0Caller!);
      if (caller?.TenantId == null)
        return BadRequest(new { error = "Not assigned to a tenant" });
      var tenantId = caller.TenantId.Value;

      var user = await _userRepository.GetByIdAsync(id);
      if (user == null || user.TenantId != tenantId)
        return NotFound(new { error = "User not found" });

      // Delete related ApiClient records (match by display name across all pages)
      var linkedClients = new List<ApiClient>();
      int deletePage = 1;
      const int deletePageSize = 100;
      int deleteTotal;
      do
      {
        var (pageClients, total) = await _apiClientRepo.GetByTenantAsync(tenantId, deletePage, deletePageSize);
        deleteTotal = total;
        linkedClients.AddRange(pageClients.Where(c => c.Name == user.DisplayName));
        deletePage++;
      } while ((deletePage - 1) * deletePageSize < deleteTotal);
      foreach (var client in linkedClients)
        await _apiClientRepo.DeleteAsync(client.ClientId, tenantId);

      // Delete from Auth0
      try { await _auth0Service.DeleteUserAsync(user.Auth0UserId); }
      catch (Exception ex) { _logger.LogWarning(ex, "Could not delete Auth0 user {Auth0Id}", user.Auth0UserId); }

      await _userRepository.DeleteAsync(id);

      _logger.LogInformation("Tenant user {UserId} deleted from tenant {TenantId}", id, tenantId);
      await AuditAsync("tenant_user.deleted", "User", user.Id, tenantId,
          new { email = user.Email, displayName = user.DisplayName });
      return NoContent();
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error deleting tenant user {UserId}", id);
      return StatusCode(500, new { error = "Failed to delete user", details = ex.Message });
    }
  }

  private UserResponse MapToUserResponse(User user)
  {
    return new UserResponse
    {
      Id = user.Id,
      Auth0UserId = user.Auth0UserId,
      Email = user.Email,
      DisplayName = user.DisplayName,
      Role = user.Role,
      RoleCode = user.RoleCode,
      IsActive = user.IsActive,
      CreatedAt = user.CreatedAt,
      LastLoginAt = user.LastLoginAt,
      TenantId = user.TenantId,
      TenantName = user.TenantName,
      ProfileImage = user.ProfileImage
    };
  }
}
