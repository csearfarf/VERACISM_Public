namespace VERACISMAPI.Models;

public class Auth0Config
{
  // API configuration (for validating user JWTs)
  public string Domain { get; set; } = string.Empty;
  public string Audience { get; set; } = string.Empty;

  // M2M configuration (for calling Auth0 Management API)
  public string ManagementClientId { get; set; } = string.Empty;
  public string ManagementClientSecret { get; set; } = string.Empty;
  public string ManagementApiAudience { get; set; } = string.Empty;

  // Legacy support (if using same app for both)
  public string ClientId { get; set; } = string.Empty;
  public string ClientSecret { get; set; } = string.Empty;
}