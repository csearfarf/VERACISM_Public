using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using VERACISMAPI.Helpers;
using VERACISMAPI.Services;

namespace VERACISMAPI.Filters;

/// <summary>
/// Action filter that verifies the authenticated user exists in database and is active
/// </summary>
public class ValidateUserExistsFilter : IAsyncActionFilter
{
    private readonly IUserRepository _userRepository;
    private readonly IAuth0Service _auth0Service;
    private readonly IConfiguration _configuration;
    private readonly ILogger<ValidateUserExistsFilter> _logger;

    public ValidateUserExistsFilter(
        IUserRepository userRepository,
        IAuth0Service auth0Service,
        IConfiguration configuration,
        ILogger<ValidateUserExistsFilter> logger)
    {
        _userRepository = userRepository;
        _auth0Service = auth0Service;
        _configuration = configuration;
        _logger = logger;
    }

    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        // Skip validation if endpoint allows anonymous access
        var hasAllowAnonymous = context.ActionDescriptor.EndpointMetadata
            .Any(m => m is AllowAnonymousAttribute);

        if (hasAllowAnonymous)
        {
            await next();
            return;
        }

        // Skip validation for API key authenticated requests (not Auth0 users)
        var authScheme = context.HttpContext.User.Identity?.AuthenticationType;
        if (authScheme == "ApiKey")
        {
            await next();
            return;
        }

        // Get Auth0 user ID from claims (try multiple claim types)
        var auth0UserId = context.HttpContext.User.FindFirst("sub")?.Value
            ?? context.HttpContext.User.FindFirst("https://veracism.com/user_id")?.Value
            ?? context.HttpContext.User.FindFirst("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier")?.Value;

        if (string.IsNullOrEmpty(auth0UserId))
        {
            _logger.LogWarning("No Auth0 user ID found in token. Available claims: {Claims}",
                string.Join(", ", context.HttpContext.User.Claims.Select(c => c.Type)));
            context.Result = new UnauthorizedObjectResult(new
            {
                error = "Invalid token",
                message = "User ID not found in authentication token"
            });
            return;
        }

        _logger.LogInformation("Auth0 user ID found: {Auth0UserId}", LogSanitizer.Sanitize(auth0UserId));

        // First, try to get user by auth0UserId
        var user = await _userRepository.GetByAuth0UserIdAsync(auth0UserId);

        // If not found by auth0UserId, try to get by email
        // This handles the case where admin created user with "pending|email" but user logs in with real Google ID
        if (user == null)
        {
            // Try multiple email claim types (including custom Auth0 namespace)
            var email = context.HttpContext.User.FindFirst("https://veracism.com/email")?.Value
                ?? context.HttpContext.User.FindFirst("email")?.Value
                ?? context.HttpContext.User.FindFirst("http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress")?.Value;

            if (!string.IsNullOrEmpty(email))
            {
                _logger.LogInformation("User not found by Auth0UserId, trying by email: {Email}", LogSanitizer.MaskEmail(email));
                user = await _userRepository.GetByEmailAsync(email);

                // If found by email and has "pending" auth0UserId, update it with real one
                if (user != null && user.Auth0UserId?.StartsWith("pending|") == true)
                {
                    _logger.LogInformation("Upgrading pending Auth0UserId to {NewId} for user {Email}",
                        LogSanitizer.Sanitize(auth0UserId), LogSanitizer.MaskEmail(email));

                    user.Auth0UserId = auth0UserId;
                    await _userRepository.UpdateAsync(user);

                    // Assign correct Auth0 role and app_metadata based on DB Role value
                    try
                    {
                        var (roleId, roleName, metaRole) = user.Role switch
                        {
                            "1" => (_configuration["Auth0:RoleIds:SuperAdmin"], "SuperAdmin", "admin"),
                            "2" => (_configuration["Auth0:RoleIds:AdminOffice"], "AdminOffice", "tenant"),
                            "4" => (_configuration["Auth0:RoleIds:ItOffice"], "ItOffice", "api_integrator"),
                            _ => (null as string, null as string, null as string)
                        };

                        // For non-tenant roles, strip the default tenant role Auth0's post-login
                        // Action assigns to all new Google users before we can intercept.
                        var defaultTenantRoleId = _configuration["Auth0:RoleIds:AdminOffice"];
                        if (user.Role != "2" && !string.IsNullOrEmpty(defaultTenantRoleId))
                        {
                            await _auth0Service.RemoveRolesAsync(auth0UserId, [defaultTenantRoleId]);
                            _logger.LogInformation("Removed default tenant role from {Auth0UserId}", LogSanitizer.Sanitize(auth0UserId));
                        }

                        if (!string.IsNullOrEmpty(roleId) && !string.IsNullOrEmpty(roleName))
                        {
                            await _auth0Service.AssignRoleByIdAsync(auth0UserId, roleId, roleName);
                            _logger.LogInformation("Assigned Auth0 role '{Role}' to {Auth0UserId}", roleName, LogSanitizer.Sanitize(auth0UserId));
                        }

                        if (!string.IsNullOrEmpty(metaRole))
                        {
                            await _auth0Service.SetAppMetadataRoleAsync(auth0UserId, metaRole);
                            _logger.LogInformation("Set app_metadata.role = '{Meta}' for {Auth0UserId}", metaRole, LogSanitizer.Sanitize(auth0UserId));
                        }
                    }
                    catch (Exception ex)
                    {
                        // Best-effort — don't block login if Auth0 role assignment fails
                        _logger.LogWarning(ex, "Could not assign Auth0 role/metadata for {Auth0UserId}", LogSanitizer.Sanitize(auth0UserId));
                    }
                }
            }
            else
            {
                _logger.LogWarning("No email claim found in token. Available claim types: {Claims}",
                    string.Join(", ", context.HttpContext.User.Claims.Select(c => c.Type)));
            }
        }

        if (user == null)
        {
            _logger.LogWarning("User {Auth0UserId} authenticated with Auth0 but not found in database", LogSanitizer.Sanitize(auth0UserId));

            // Best-effort cleanup: strip any stale Auth0 RBAC roles and app_metadata
            // so future logins don't carry claims for an unregistered user.
            try
            {
                var allKnownRoleIds = new[]
                {
                    _configuration["Auth0:RoleIds:SuperAdmin"],
                    _configuration["Auth0:RoleIds:AdminOffice"],
                    _configuration["Auth0:RoleIds:ItOffice"],
                    _configuration["Auth0:RoleIds:Auditor"]
                }.Where(r => !string.IsNullOrEmpty(r)).Select(r => r!).ToArray();

                if (allKnownRoleIds.Length > 0)
                    await _auth0Service.RemoveRolesAsync(auth0UserId, allKnownRoleIds);

                await _auth0Service.SetAppMetadataRoleAsync(auth0UserId, "");
                _logger.LogInformation("Cleaned up stale Auth0 roles/metadata for unregistered user {Auth0UserId}", LogSanitizer.Sanitize(auth0UserId));
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Could not clean up Auth0 state for unregistered user {Auth0UserId}", LogSanitizer.Sanitize(auth0UserId));
            }

            context.Result = new ObjectResult(new
            {
                error = "User not registered",
                message = "Your account is not registered in the system. Please contact an administrator.",
                auth0UserId
            })
            {
                StatusCode = 404  // User doesn't exist in database at all
            };
            return;
        }

        // Check if user is active
        if (!user.IsActive)
        {
            _logger.LogWarning("User {UserId} (Auth0: {Auth0UserId}) is inactive", user.Id, LogSanitizer.Sanitize(auth0UserId));
            context.Result = new ObjectResult(new
            {
                error = "Account inactive",
                message = "Your account is pending approval or has been deactivated. Please contact an administrator.",
                email = user.Email
            })
            {
                StatusCode = 403
            };
            return;
        }

        _logger.LogInformation("User {UserId} validated successfully", user.Id);

        // User is valid, proceed with the request
        await next();
    }
}
