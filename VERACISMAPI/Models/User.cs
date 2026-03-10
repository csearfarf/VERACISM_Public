namespace VERACISMAPI.Models;

public class User
{
  public Guid Id { get; set; }
  public string Auth0UserId { get; set; } = string.Empty;
  public string Email { get; set; } = string.Empty;
  public string? DisplayName { get; set; }
  public string Role { get; set; } = "2";
  public string? RoleCode { get; set; }  // Role code from joined Role table
  public bool IsActive { get; set; } = true;
  public DateTime CreatedAt { get; set; }
  public DateTime UpdatedAt { get; set; }
  public DateTime? LastLoginAt { get; set; }
  public int? TenantId { get; set; }  // Reverted back to int?
  public string? TenantName { get; set; }  // Tenant name from joined table
  public string? Preferences { get; set; }
  public string? ProfileImage { get; set; }
}

public class RegisterUserRequest
{
  public string OrganizationName { get; set; } = string.Empty;
  public string EmailAddress { get; set; } = string.Empty;
  public string FullName { get; set; } = string.Empty;
}

public class LinkAuth0UserRequest
{
  public string Email { get; set; } = string.Empty;
  public string Auth0UserId { get; set; } = string.Empty;
}

public class UpdateUserRequest
{
  public string? DisplayName { get; set; }
  public bool? IsActive { get; set; }
  public string? RoleCode { get; set; }

  public int? Role { get; set; }
  public string? ProfileImage { get; set; }
  public string? Preferences { get; set; }
  public int? TenantId { get; set; }  // Reverted back to int?
}

public class InviteUserRequest
{
  public string Email { get; set; } = string.Empty;
  public string DisplayName { get; set; } = string.Empty;
  public List<string> Scopes { get; set; } = [];
}

public class UpdateTenantUserRequest
{
  public string? Email { get; set; }
  public string? DisplayName { get; set; }
  public List<string>? Scopes { get; set; }
}

public class AdminInviteTenantUserRequest
{
  public string Email { get; set; } = string.Empty;
  public string DisplayName { get; set; } = string.Empty;
  /// <summary>ID of an existing tenant. Required when TenantName is not provided.</summary>
  public int? TenantId { get; set; }
  /// <summary>Name of a new tenant to create. Required when TenantId is not provided.</summary>
  public string? TenantName { get; set; }
}

public class AcceptUserRequest
{
  public Guid UserId { get; set; }
  public string Role { get; set; } = "tenant"; // admin or tenant
  public int? TenantId { get; set; }  // Reverted back to int?
}

public class UserResponse
{
  public Guid Id { get; set; }
  public string Auth0UserId { get; set; } = string.Empty;
  public string Email { get; set; } = string.Empty;
  public string? DisplayName { get; set; }
  public string Role { get; set; } = string.Empty;
  public string? RoleCode { get; set; }  // Role code from joined Role table
  public bool IsActive { get; set; }
  public DateTime CreatedAt { get; set; }
  public DateTime? LastLoginAt { get; set; }
  public int? TenantId { get; set; }  // Reverted back to int?
  public string? TenantName { get; set; }  // Tenant name from joined table
  public string? ProfileImage { get; set; }
}
