using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IAuditRepository
{
    Task LogAsync(CreateAuditEventRequest request);
    Task<List<AuditEvent>> GetByTenantAsync(int? tenantId, int page = 1, int pageSize = 50);
    Task<int> GetCountByTenantAsync(int? tenantId);
}

public class AuditRepository : IAuditRepository
{
    private readonly string _connectionString;
    private readonly ILogger<AuditRepository> _logger;

    public AuditRepository(DatabaseConfig dbConfig, ILogger<AuditRepository> logger)
    {
        _connectionString = dbConfig.ConnectionString;
        _logger = logger;
    }

    public async Task LogAsync(CreateAuditEventRequest request)
    {
        try
        {
            using var connection = new SqlConnection(_connectionString);
            await connection.OpenAsync();

            using var command = new SqlCommand(
                @"INSERT INTO AuditEvent (tenant_id, actor_upn, actor_client, action, entity_type, entity_id, meta_json, occurred_at)
                  VALUES (@TenantId, @ActorUpn, @ActorClient, @Action, @EntityType, @EntityId, @MetaJson, @OccurredAt)",
                connection
            );

            command.Parameters.AddWithValue("@TenantId", request.TenantId);
            command.Parameters.AddWithValue("@ActorUpn", (object?)request.ActorUpn ?? DBNull.Value);
            command.Parameters.AddWithValue("@ActorClient", (object?)request.ActorClient ?? DBNull.Value);
            command.Parameters.AddWithValue("@Action", request.Action);
            command.Parameters.AddWithValue("@EntityType", request.EntityType);
            command.Parameters.AddWithValue("@EntityId", request.EntityId);
            command.Parameters.AddWithValue("@MetaJson", (object?)request.MetaJson ?? DBNull.Value);
            command.Parameters.AddWithValue("@OccurredAt", DateTime.UtcNow);

            await command.ExecuteNonQueryAsync();
        }
        catch (Exception ex)
        {
            // Audit failures must never crash business logic
            _logger.LogError(ex, "Failed to write audit event: {Action} on {EntityType}/{EntityId}",
                request.Action, request.EntityType, request.EntityId);
        }
    }

    public async Task<List<AuditEvent>> GetByTenantAsync(int? tenantId, int page = 1, int pageSize = 50)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        var offset = (page - 1) * pageSize;
        var sql = tenantId.HasValue
            ? @"SELECT audit_id, tenant_id, actor_upn, actor_client, action, entity_type, entity_id, meta_json, occurred_at
                FROM AuditEvent WHERE tenant_id = @TenantId
                ORDER BY occurred_at DESC
                OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY"
            : @"SELECT audit_id, tenant_id, actor_upn, actor_client, action, entity_type, entity_id, meta_json, occurred_at
                FROM AuditEvent
                ORDER BY occurred_at DESC
                OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY";

        using var command = new SqlCommand(sql, connection);
        if (tenantId.HasValue) command.Parameters.AddWithValue("@TenantId", tenantId.Value);
        command.Parameters.AddWithValue("@Offset", offset);
        command.Parameters.AddWithValue("@PageSize", pageSize);

        var events = new List<AuditEvent>();
        using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
            events.Add(MapAuditEvent(reader));
        return events;
    }

    public async Task<int> GetCountByTenantAsync(int? tenantId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        var sql = tenantId.HasValue
            ? "SELECT COUNT(*) FROM AuditEvent WHERE tenant_id = @TenantId"
            : "SELECT COUNT(*) FROM AuditEvent";

        using var command = new SqlCommand(sql, connection);
        if (tenantId.HasValue) command.Parameters.AddWithValue("@TenantId", tenantId.Value);

        return (int)(await command.ExecuteScalarAsync() ?? 0);
    }

    private static AuditEvent MapAuditEvent(SqlDataReader reader)
    {
        return new AuditEvent
        {
            EventId = reader.GetInt64(reader.GetOrdinal("audit_id")),
            TenantId = reader.GetInt32(reader.GetOrdinal("tenant_id")),
            ActorUpn = reader.IsDBNull(reader.GetOrdinal("actor_upn")) ? null : reader.GetString(reader.GetOrdinal("actor_upn")),
            ActorClient = reader.IsDBNull(reader.GetOrdinal("actor_client")) ? null : reader.GetString(reader.GetOrdinal("actor_client")),
            Action = reader.GetString(reader.GetOrdinal("action")),
            EntityType = reader.GetString(reader.GetOrdinal("entity_type")),
            EntityId = reader.GetInt64(reader.GetOrdinal("entity_id")),
            MetaJson = reader.IsDBNull(reader.GetOrdinal("meta_json")) ? null : reader.GetString(reader.GetOrdinal("meta_json")),
            OccurredAt = reader.GetDateTime(reader.GetOrdinal("occurred_at"))
        };
    }
}
