using System.Text.Json;

namespace VERACISMAPI.Models;

public class ApiClient
{
    public long ClientId { get; set; }
    public int TenantId { get; set; }
    public Guid? UserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string ScopeJson { get; set; } = "[]";
    public List<string> Scopes => JsonSerializer.Deserialize<List<string>>(ScopeJson) ?? [];
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
    public string? ApiKeyPrefix { get; set; }
}

public class CreateApiClientRequest
{
    public string Name { get; set; } = string.Empty;
    public List<string> Scopes { get; set; } = [];
}

public class CreateApiClientResponse
{
    public long ClientId { get; set; }
    public int TenantId { get; set; }
    public Guid? UserId { get; set; }
    public string Name { get; set; } = string.Empty;
    public List<string> Scopes { get; set; } = [];
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public string? ApiKeyPrefix { get; set; }
    /// <summary>Raw API key — returned ONCE at creation time. Store it safely.</summary>
    public string ApiKey { get; set; } = string.Empty;
}

public class UpdateApiClientRequest
{
    public string? Name { get; set; }
    public string? ScopeJson { get; set; }
}
