using System.Text;
using System.Text.Json;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IAuth0Service
{
  Task<string> CreateUserAsync(string email, string password, string displayName);
  Task UpdateUserAsync(string auth0UserId, string? displayName, string? profileImage);
  Task DeleteUserAsync(string auth0UserId);
  Task AssignRoleToUserAsync(string auth0UserId, string role);
  Task AssignRoleByIdAsync(string auth0UserId, string roleId, string roleName);
  Task<List<string>> SearchUsersByEmailAsync(string email);
  Task<string> GetManagementApiTokenAsync();
  Task SendPasswordResetEmailAsync(string email);
  Task SetAppMetadataRoleAsync(string auth0UserId, string roleName);
  Task RemoveRolesAsync(string auth0UserId, string[] roleIds);
}

public class Auth0Service : IAuth0Service
{
  private readonly Auth0Config _config;
  private readonly ILogger<Auth0Service> _logger;
  private readonly HttpClient _httpClient;
  private string? _cachedToken;
  private DateTime _tokenExpiry = DateTime.MinValue;

  public Auth0Service(Auth0Config config, ILogger<Auth0Service> logger, HttpClient httpClient)
  {
    _config = config;
    _logger = logger;
    _httpClient = httpClient;
  }

  public async Task<string> GetManagementApiTokenAsync()
  {
    // Return cached token if still valid
    if (!string.IsNullOrEmpty(_cachedToken) && DateTime.UtcNow < _tokenExpiry)
    {
      _logger.LogInformation("Using cached Auth0 Management API token");
      return _cachedToken;
    }

    _logger.LogInformation("Requesting new Auth0 Management API token from {Domain}", _config.Domain);

    // Use ManagementClientId/Secret if available, otherwise fall back to ClientId/Secret
    var clientId = !string.IsNullOrEmpty(_config.ManagementClientId)
        ? _config.ManagementClientId
        : _config.ClientId;

    var clientSecret = !string.IsNullOrEmpty(_config.ManagementClientSecret)
        ? _config.ManagementClientSecret
        : _config.ClientSecret;

    if (string.IsNullOrEmpty(clientId) || string.IsNullOrEmpty(clientSecret))
    {
      throw new InvalidOperationException(
          "Auth0 Management API credentials not configured. Please set ManagementClientId and ManagementClientSecret in appsettings.json");
    }

    var tokenRequest = new
    {
      client_id = clientId,
      client_secret = clientSecret,
      audience = $"https://{_config.Domain}/api/v2/",
      grant_type = "client_credentials"
    };

    var content = new StringContent(
        JsonSerializer.Serialize(tokenRequest),
        Encoding.UTF8,
        "application/json"
    );

    try
    {
      var response = await _httpClient.PostAsync(
          $"https://{_config.Domain}/oauth/token",
          content
      );

      var responseContent = await response.Content.ReadAsStringAsync();

      if (!response.IsSuccessStatusCode)
      {
        _logger.LogError(
            "Failed to get Management API token. Status: {Status}, Response: {Response}",
            response.StatusCode, responseContent);
        throw new Exception($"Failed to get Management API token: {response.StatusCode} - {responseContent}");
      }

      var tokenResponse = JsonSerializer.Deserialize<JsonElement>(responseContent);

      _cachedToken = tokenResponse.GetProperty("access_token").GetString();
      var expiresIn = tokenResponse.GetProperty("expires_in").GetInt32();
      _tokenExpiry = DateTime.UtcNow.AddSeconds(expiresIn - 60);

      _logger.LogInformation("Successfully obtained Auth0 Management API token, expires in {Seconds}s", expiresIn);

      return _cachedToken ?? throw new Exception("Failed to get management API token");
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Exception while getting Management API token");
      throw;
    }
  }

  public async Task<string> CreateUserAsync(string email, string password, string displayName)
  {
    try
    {
      var token = await GetManagementApiTokenAsync();

      var userRequest = new
      {
        email,
        password,
        connection = "Username-Password-Authentication",
        name = displayName,
        email_verified = false, // User should verify email
        user_metadata = new
        {
          display_name = displayName
        },
        app_metadata = new
        {
          role = "tenant" // Default role
        }
      };

      var content = new StringContent(
          JsonSerializer.Serialize(userRequest),
          Encoding.UTF8,
          "application/json"
      );

      _httpClient.DefaultRequestHeaders.Clear();
      _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {token}");

      var response = await _httpClient.PostAsync(
          $"https://{_config.Domain}/api/v2/users",
          content
      );

      var responseContent = await response.Content.ReadAsStringAsync();

      if (!response.IsSuccessStatusCode)
      {
        _logger.LogError("Auth0 user creation failed. Status: {Status}, Response: {Response}",
            response.StatusCode, responseContent);
        throw new Exception($"Failed to create user in Auth0: {response.StatusCode} - {responseContent}");
      }

      var userResponse = JsonSerializer.Deserialize<JsonElement>(responseContent);
      var auth0UserId = userResponse.GetProperty("user_id").GetString();

      _logger.LogInformation("User created in Auth0: {Auth0UserId}, Email: {Email}", auth0UserId, email);
      return auth0UserId ?? throw new Exception("Auth0 user_id not returned");
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error creating user in Auth0 for email: {Email}", email);
      throw;
    }
  }

  public async Task UpdateUserAsync(string auth0UserId, string? displayName, string? profileImage)
  {
    try
    {
      var token = await GetManagementApiTokenAsync();

      var updateRequest = new Dictionary<string, object>();

      if (!string.IsNullOrEmpty(displayName))
      {
        //updateRequest["name"] = displayName;
        updateRequest["user_metadata"] = new { display_name = displayName };
      }

      if (!string.IsNullOrEmpty(profileImage))
      {
        updateRequest["picture"] = profileImage;
      }

      var content = new StringContent(
          JsonSerializer.Serialize(updateRequest),
          Encoding.UTF8,
          "application/json"
      );

      _httpClient.DefaultRequestHeaders.Clear();
      _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {token}");

      var response = await _httpClient.PatchAsync(
          $"https://{_config.Domain}/api/v2/users/{Uri.EscapeDataString(auth0UserId)}",
          content
      );

      if (!response.IsSuccessStatusCode)
      {
        var error = await response.Content.ReadAsStringAsync();
        _logger.LogError("Auth0 user update failed: {Error}", error);
        throw new Exception($"Failed to update user in Auth0: {error}");
      }

      _logger.LogInformation("User updated in Auth0: {Auth0UserId}", auth0UserId);
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error updating user in Auth0");
      throw;
    }
  }

  public async Task DeleteUserAsync(string auth0UserId)
  {
    try
    {
      var token = await GetManagementApiTokenAsync();

      _httpClient.DefaultRequestHeaders.Clear();
      _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {token}");

      var response = await _httpClient.DeleteAsync(
          $"https://{_config.Domain}/api/v2/users/{Uri.EscapeDataString(auth0UserId)}"
      );

      if (!response.IsSuccessStatusCode)
      {
        var error = await response.Content.ReadAsStringAsync();
        _logger.LogError("Auth0 user deletion failed: {Error}", error);
        throw new Exception($"Failed to delete user in Auth0: {error}");
      }

      _logger.LogInformation("User deleted in Auth0: {Auth0UserId}", auth0UserId);
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error deleting user in Auth0");
      throw;
    }
  }

  public async Task AssignRoleToUserAsync(string auth0UserId, string role)
  {
    try
    {
      var token = await GetManagementApiTokenAsync();

      // Step 1: Update app_metadata with role
      var updateRequest = new
      {
        app_metadata = new
        {
          role
        }
      };

      var content = new StringContent(
          JsonSerializer.Serialize(updateRequest),
          Encoding.UTF8,
          "application/json"
      );

      _httpClient.DefaultRequestHeaders.Clear();
      _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {token}");

      var response = await _httpClient.PatchAsync(
          $"https://{_config.Domain}/api/v2/users/{Uri.EscapeDataString(auth0UserId)}",
          content
      );

      if (!response.IsSuccessStatusCode)
      {
        var error = await response.Content.ReadAsStringAsync();
        _logger.LogError("Auth0 app_metadata update failed: {Error}", error);
        _logger.LogWarning("Failed to update app_metadata, but continuing with Auth0 Role assignment");
      }
      else
      {
        _logger.LogInformation("✅ app_metadata.role = '{Role}' set for user {Auth0UserId}", role, auth0UserId);
      }

      // Step 2: Get the Auth0 Role ID for the role name
      _logger.LogInformation("Getting Auth0 Role ID for role '{Role}'...", role);
      var roleId = await GetRoleIdByNameAsync(role);

      if (string.IsNullOrEmpty(roleId))
      {
        _logger.LogWarning("No Auth0 Role found with name '{Role}'. Please create this role in Auth0 Dashboard.", role);
        return;
      }

      _logger.LogInformation("Found Auth0 Role ID: {RoleId} for role '{Role}'", roleId, role);

      // Step 3: Assign the Auth0 Role to the user
      var roleAssignRequest = new
      {
        roles = new[] { roleId }
      };

      var roleContent = new StringContent(
          JsonSerializer.Serialize(roleAssignRequest),
          Encoding.UTF8,
          "application/json"
      );

      _httpClient.DefaultRequestHeaders.Clear();
      _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {token}");

      var roleResponse = await _httpClient.PostAsync(
          $"https://{_config.Domain}/api/v2/users/{Uri.EscapeDataString(auth0UserId)}/roles",
          roleContent
      );

      if (!roleResponse.IsSuccessStatusCode)
      {
        var roleError = await roleResponse.Content.ReadAsStringAsync();
        _logger.LogError("Auth0 RBAC role assignment failed: {Error}", roleError);
        throw new Exception($"Failed to assign Auth0 Role: {roleError}");
      }

      _logger.LogInformation("✅ Successfully assigned Auth0 Role '{Role}' (ID: {RoleId}) to user {Auth0UserId}", role, roleId, auth0UserId);
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error assigning role in Auth0");
      throw;
    }
  }

  /// <summary>
  /// Assign Auth0 RBAC role by role ID directly (faster, no search needed)
  /// </summary>
  public async Task AssignRoleByIdAsync(string auth0UserId, string roleId, string roleName)
  {
    try
    {
      var token = await GetManagementApiTokenAsync();

      _logger.LogInformation("Assigning Auth0 Role '{RoleName}' (ID: {RoleId}) to user {Auth0UserId}...", roleName, roleId, auth0UserId);

      // Assign the Auth0 Role to the user
      var roleAssignRequest = new
      {
        roles = new[] { roleId }
      };

      var roleContent = new StringContent(
          JsonSerializer.Serialize(roleAssignRequest),
          Encoding.UTF8,
          "application/json"
      );

      _httpClient.DefaultRequestHeaders.Clear();
      _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {token}");

      var roleResponse = await _httpClient.PostAsync(
          $"https://{_config.Domain}/api/v2/users/{Uri.EscapeDataString(auth0UserId)}/roles",
          roleContent
      );

      if (!roleResponse.IsSuccessStatusCode)
      {
        var roleError = await roleResponse.Content.ReadAsStringAsync();
        _logger.LogError("Auth0 RBAC role assignment failed: {Error}", roleError);
        throw new Exception($"Failed to assign Auth0 Role '{roleName}' (ID: {roleId}): {roleError}");
      }

      _logger.LogInformation("✅ Successfully assigned Auth0 Role '{RoleName}' (ID: {RoleId}) to user {Auth0UserId}", roleName, roleId, auth0UserId);
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error assigning Auth0 role by ID");
      throw;
    }
  }

  private async Task<string?> GetRoleIdByNameAsync(string roleName)
  {
    try
    {
      var token = await GetManagementApiTokenAsync();

      _httpClient.DefaultRequestHeaders.Clear();
      _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {token}");

      var response = await _httpClient.GetAsync(
          $"https://{_config.Domain}/api/v2/roles?name_filter={Uri.EscapeDataString(roleName)}"
      );

      if (!response.IsSuccessStatusCode)
      {
        var error = await response.Content.ReadAsStringAsync();
        _logger.LogWarning("Failed to get Auth0 roles: {Error}", error);
        return null;
      }

      var content = await response.Content.ReadAsStringAsync();
      var roles = JsonSerializer.Deserialize<List<JsonElement>>(content);

      if (roles != null && roles.Count > 0)
      {
        // Look for exact match first
        foreach (var role in roles)
        {
          if (role.TryGetProperty("name", out var nameElement))
          {
            var name = nameElement.GetString();
            if (name?.Equals(roleName, StringComparison.OrdinalIgnoreCase) == true)
            {
              if (role.TryGetProperty("id", out var idElement))
              {
                return idElement.GetString();
              }
            }
          }
        }

        // If no exact match, return first role (case-insensitive match)
        if (roles[0].TryGetProperty("id", out var firstId))
        {
          return firstId.GetString();
        }
      }

      _logger.LogWarning("No Auth0 Role found with name '{RoleName}'", roleName);
      return null;
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error getting Auth0 role ID for '{RoleName}'", roleName);
      return null;
    }
  }

  /// <summary>
  /// Search Auth0 for users by email
  /// </summary>
  public async Task<List<string>> SearchUsersByEmailAsync(string email)
  {
    try
    {
      var token = await GetManagementApiTokenAsync();

      var request = new HttpRequestMessage(HttpMethod.Get,
          $"https://{_config.Domain}/api/v2/users?q=email:\"{email}\"&search_engine=v3");
      request.Headers.Add("Authorization", $"Bearer {token}");

      var response = await _httpClient.SendAsync(request);

      if (!response.IsSuccessStatusCode)
      {
        var error = await response.Content.ReadAsStringAsync();
        _logger.LogWarning("Auth0 user search failed: {Error}", error);
        return new List<string>();
      }

      var content = await response.Content.ReadAsStringAsync();
      var users = JsonSerializer.Deserialize<List<JsonElement>>(content);

      var userIds = new List<string>();
      if (users != null)
      {
        foreach (var user in users)
        {
          if (user.TryGetProperty("user_id", out var userIdElement))
          {
            var userId = userIdElement.GetString();
            if (!string.IsNullOrEmpty(userId))
            {
              userIds.Add(userId);
            }
          }
        }
      }

      _logger.LogInformation("Found {Count} Auth0 users for email {Email}", userIds.Count, email);
      return userIds;
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error searching Auth0 users by email");
      return new List<string>();
    }
  }

  /// <summary>
  /// Sends Auth0's built-in "Set your password" email to the user via the
  /// Authentication API POST /dbconnections/change_password.
  /// No Management API token needed. Auth0 delivers the email automatically.
  /// </summary>
  public async Task SendPasswordResetEmailAsync(string email)
  {
    try
    {
      var clientId = !string.IsNullOrEmpty(_config.ClientId)
          ? _config.ClientId
          : _config.ManagementClientId;

      var resetRequest = new
      {
        client_id = clientId,
        email,
        connection = "Username-Password-Authentication"
      };

      var content = new StringContent(
          JsonSerializer.Serialize(resetRequest),
          Encoding.UTF8,
          "application/json"
      );

      // This endpoint is unauthenticated — clear any leftover auth headers
      _httpClient.DefaultRequestHeaders.Clear();

      var response = await _httpClient.PostAsync(
          $"https://{_config.Domain}/dbconnections/change_password",
          content
      );

      var responseContent = await response.Content.ReadAsStringAsync();

      if (!response.IsSuccessStatusCode)
      {
        _logger.LogError("Auth0 password reset email failed. Status: {Status}, Response: {Response}",
            response.StatusCode, responseContent);
        throw new Exception($"Failed to send password reset email: {response.StatusCode} - {responseContent}");
      }

      _logger.LogInformation("Password reset email sent to {Email}", email);
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error sending password reset email to {Email}", email);
      throw;
    }
  }

  /// <summary>
  /// Sets app_metadata.role on an Auth0 user via the Management API.
  /// </summary>
  public async Task SetAppMetadataRoleAsync(string auth0UserId, string roleName)
  {
    try
    {
      var token = await GetManagementApiTokenAsync();

      var payload = new { app_metadata = new { role = roleName } };

      var content = new StringContent(
          JsonSerializer.Serialize(payload),
          Encoding.UTF8,
          "application/json"
      );

      _httpClient.DefaultRequestHeaders.Clear();
      _httpClient.DefaultRequestHeaders.Add("Authorization", $"Bearer {token}");

      var response = await _httpClient.PatchAsync(
          $"https://{_config.Domain}/api/v2/users/{Uri.EscapeDataString(auth0UserId)}",
          content
      );

      if (!response.IsSuccessStatusCode)
      {
        var error = await response.Content.ReadAsStringAsync();
        _logger.LogError("Failed to set app_metadata for {Auth0UserId}: {Error}", auth0UserId, error);
        throw new Exception($"Failed to set app_metadata: {error}");
      }

      _logger.LogInformation("app_metadata.role = '{Role}' set for {Auth0UserId}", roleName, auth0UserId);
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error setting app_metadata for {Auth0UserId}", auth0UserId);
      throw;
    }
  }

  /// <summary>
  /// Removes one or more Auth0 RBAC roles from a user via DELETE /api/v2/users/{id}/roles.
  /// </summary>
  public async Task RemoveRolesAsync(string auth0UserId, string[] roleIds)
  {
    try
    {
      if (roleIds == null || roleIds.Length == 0) return;

      var token = await GetManagementApiTokenAsync();

      var payload = new { roles = roleIds };
      var content = new StringContent(
          JsonSerializer.Serialize(payload),
          Encoding.UTF8,
          "application/json"
      );

      var request = new HttpRequestMessage(HttpMethod.Delete,
          $"https://{_config.Domain}/api/v2/users/{Uri.EscapeDataString(auth0UserId)}/roles")
      {
          Content = content
      };
      request.Headers.Add("Authorization", $"Bearer {token}");

      var response = await _httpClient.SendAsync(request);

      if (!response.IsSuccessStatusCode)
      {
        var error = await response.Content.ReadAsStringAsync();
        _logger.LogWarning("Could not remove roles from {Auth0UserId}: {Error}", auth0UserId, error);
      }
      else
      {
        _logger.LogInformation("Removed roles [{Roles}] from {Auth0UserId}",
            string.Join(", ", roleIds), auth0UserId);
      }
    }
    catch (Exception ex)
    {
      _logger.LogError(ex, "Error removing roles from {Auth0UserId}", auth0UserId);
      throw;
    }
  }
}