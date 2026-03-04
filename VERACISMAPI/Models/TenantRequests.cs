namespace VERACISMAPI.Models;

public class CreateTenantRequest
{
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
}

public class UpdateTenantRequest
{
    public string? Code { get; set; }
    public string? Name { get; set; }
}

public class UpdateTenantStatusRequest
{
    public bool IsActive { get; set; }
}
