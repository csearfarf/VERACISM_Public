namespace VERACISMAPI.Models;

public class ApiClient
{
    public long ClientId { get; set; }
    public int TenantId { get; set; }
    public string Name { get; set; } = string.Empty;
    public string ScopeJson { get; set; } = "[]";
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; }
}

public class CreateApiClientRequest
{
    public string Name { get; set; } = string.Empty;
    public string ScopeJson { get; set; } = "[]";
}

public class UpdateApiClientRequest
{
    public string? Name { get; set; }
    public string? ScopeJson { get; set; }
}
