using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IApiClientRepository
{
    Task<List<ApiClient>> GetByTenantAsync(int tenantId);
    Task<ApiClient?> GetByIdAsync(long clientId);
    Task<ApiClient> CreateAsync(int tenantId, CreateApiClientRequest request);
    Task<ApiClient?> UpdateAsync(long clientId, int tenantId, UpdateApiClientRequest request);
    Task<bool> SetStatusAsync(long clientId, int tenantId, bool isActive);
    Task<bool> DeleteAsync(long clientId, int tenantId);
}

public class ApiClientRepository : IApiClientRepository
{
    private readonly string _connectionString;
    private readonly ILogger<ApiClientRepository> _logger;

    public ApiClientRepository(DatabaseConfig dbConfig, ILogger<ApiClientRepository> logger)
    {
        _connectionString = dbConfig.ConnectionString;
        _logger = logger;
    }

    public async Task<List<ApiClient>> GetByTenantAsync(int tenantId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var cmd = new SqlCommand(
            "SELECT client_id, tenant_id, name, scope_json, is_active, created_at FROM ApiClient WHERE tenant_id = @TenantId ORDER BY created_at DESC",
            connection);
        cmd.Parameters.AddWithValue("@TenantId", tenantId);

        var results = new List<ApiClient>();
        using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
            results.Add(MapApiClient(reader));
        return results;
    }

    public async Task<ApiClient?> GetByIdAsync(long clientId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var cmd = new SqlCommand(
            "SELECT client_id, tenant_id, name, scope_json, is_active, created_at FROM ApiClient WHERE client_id = @ClientId",
            connection);
        cmd.Parameters.AddWithValue("@ClientId", clientId);

        using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapApiClient(reader) : null;
    }

    public async Task<ApiClient> CreateAsync(int tenantId, CreateApiClientRequest request)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var cmd = new SqlCommand(
            @"INSERT INTO ApiClient (tenant_id, name, scope_json, is_active)
              OUTPUT INSERTED.client_id, INSERTED.tenant_id, INSERTED.name, INSERTED.scope_json, INSERTED.is_active, INSERTED.created_at
              VALUES (@TenantId, @Name, @ScopeJson, 1)",
            connection);
        cmd.Parameters.AddWithValue("@TenantId", tenantId);
        cmd.Parameters.AddWithValue("@Name", request.Name);
        cmd.Parameters.AddWithValue("@ScopeJson", request.ScopeJson);

        using var reader = await cmd.ExecuteReaderAsync();
        await reader.ReadAsync();
        return MapApiClient(reader);
    }

    public async Task<ApiClient?> UpdateAsync(long clientId, int tenantId, UpdateApiClientRequest request)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var cmd = new SqlCommand(
            @"UPDATE ApiClient SET
                name = COALESCE(@Name, name),
                scope_json = COALESCE(@ScopeJson, scope_json)
              OUTPUT INSERTED.client_id, INSERTED.tenant_id, INSERTED.name, INSERTED.scope_json, INSERTED.is_active, INSERTED.created_at
              WHERE client_id = @ClientId AND tenant_id = @TenantId",
            connection);
        cmd.Parameters.AddWithValue("@ClientId", clientId);
        cmd.Parameters.AddWithValue("@TenantId", tenantId);
        cmd.Parameters.AddWithValue("@Name", (object?)request.Name ?? DBNull.Value);
        cmd.Parameters.AddWithValue("@ScopeJson", (object?)request.ScopeJson ?? DBNull.Value);

        using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapApiClient(reader) : null;
    }

    public async Task<bool> SetStatusAsync(long clientId, int tenantId, bool isActive)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var cmd = new SqlCommand(
            "UPDATE ApiClient SET is_active = @IsActive WHERE client_id = @ClientId AND tenant_id = @TenantId",
            connection);
        cmd.Parameters.AddWithValue("@ClientId", clientId);
        cmd.Parameters.AddWithValue("@TenantId", tenantId);
        cmd.Parameters.AddWithValue("@IsActive", isActive);

        return await cmd.ExecuteNonQueryAsync() > 0;
    }

    public async Task<bool> DeleteAsync(long clientId, int tenantId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var cmd = new SqlCommand(
            "DELETE FROM ApiClient WHERE client_id = @ClientId AND tenant_id = @TenantId",
            connection);
        cmd.Parameters.AddWithValue("@ClientId", clientId);
        cmd.Parameters.AddWithValue("@TenantId", tenantId);

        return await cmd.ExecuteNonQueryAsync() > 0;
    }

    private static ApiClient MapApiClient(SqlDataReader reader) => new()
    {
        ClientId = reader.GetInt64(reader.GetOrdinal("client_id")),
        TenantId = reader.GetInt32(reader.GetOrdinal("tenant_id")),
        Name = reader.GetString(reader.GetOrdinal("name")),
        ScopeJson = reader.GetString(reader.GetOrdinal("scope_json")),
        IsActive = reader.GetBoolean(reader.GetOrdinal("is_active")),
        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
    };
}
