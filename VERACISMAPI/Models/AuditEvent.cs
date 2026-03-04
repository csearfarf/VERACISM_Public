namespace VERACISMAPI.Models;

public class AuditEvent
{
    public long EventId { get; set; }
    public int TenantId { get; set; }
    public string? ActorUpn { get; set; }
    public string? ActorClient { get; set; }
    public string Action { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public long EntityId { get; set; }
    public string? MetaJson { get; set; }
    public DateTime OccurredAt { get; set; }
}

public class CreateAuditEventRequest
{
    public int TenantId { get; set; }
    public string? ActorUpn { get; set; }
    public string? ActorClient { get; set; }
    public string Action { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public long EntityId { get; set; }
    public string? MetaJson { get; set; }
}
