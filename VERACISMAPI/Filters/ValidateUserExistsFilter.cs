using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using VERACISMAPI.Services;

namespace VERACISMAPI.Filters;

/// <summary>
/// Action filter that verifies the authenticated user exists in database and is active
/// </summary>
public class ValidateUserExistsFilter : IAsyncActionFilter
{
    private readonly IUserRepository _userRepository;
    private readonly ILogger<ValidateUserExistsFilter> _logger;

    public ValidateUserExistsFilter(IUserRepository userRepository, ILogger<ValidateUserExistsFilter> logger)
    {
        _userRepository = userRepository;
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

        _logger.LogInformation("Auth0 user ID found: {Auth0UserId}", auth0UserId);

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
                _logger.LogInformation("User not found by Auth0UserId, trying by email: {Email}", email);
                user = await _userRepository.GetByEmailAsync(email);

                // If found by email and has "pending" auth0UserId, update it with real one
                if (user != null && user.Auth0UserId?.StartsWith("pending|") == true)
                {
                    _logger.LogInformation("Updating Auth0UserId from {OldId} to {NewId} for user {Email}",
                        user.Auth0UserId, auth0UserId, email);

                    user.Auth0UserId = auth0UserId;
                    await _userRepository.UpdateAsync(user);
                }
            }
            else
            {
                _logger.LogWarning("No email claim found in token. Available claims: {Claims}",
                    string.Join(", ", context.HttpContext.User.Claims.Select(c => $"{c.Type}={c.Value}")));
            }
        }

        if (user == null)
        {
            _logger.LogWarning("User {Auth0UserId} authenticated with Auth0 but not found in database", auth0UserId);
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
            _logger.LogWarning("User {Email} (Auth0: {Auth0UserId}) is inactive", user.Email, auth0UserId);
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

        _logger.LogInformation("User {Email} validated successfully", user.Email);

        // User is valid, proceed with the request
        await next();
    }
}
