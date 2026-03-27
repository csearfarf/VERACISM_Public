using Microsoft.Data.SqlClient;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IApiClientRepository
{
    Task<(List<ApiClient> data, int total)> GetByTenantAsync(int tenantId, int page = 1, int pageSize = 20);
    Task<ApiClient?> GetByIdAsync(long clientId);
    Task<(ApiClient client, string rawApiKey)> CreateAsync(int tenantId, CreateApiClientRequest request, Guid? userId = null);
    Task<ApiClient?> GetByUserIdAsync(Guid userId);
    Task<ApiClient?> GetByApiKeyHashAsync(string apiKeyHash);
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

    public async Task<(List<ApiClient> data, int total)> GetByTenantAsync(int tenantId, int page = 1, int pageSize = 20)
    {
        const int maxPageSize = 100;
        pageSize = Math.Clamp(pageSize, 1, maxPageSize);
        page = Math.Max(page, 1);
        var offset = (page - 1) * pageSize;

        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        // Get total count
        using var countCmd = new SqlCommand(
            "SELECT COUNT(*) FROM ApiClient WHERE tenant_id = @TenantId",
            connection);
        countCmd.Parameters.AddWithValue("@TenantId", tenantId);
        var total = (int)(await countCmd.ExecuteScalarAsync())!;

        // Get paginated results
        using var cmd = new SqlCommand(
            "SELECT client_id, tenant_id, UserID, name, scope_json, is_active, created_at, api_key_prefix FROM ApiClient WHERE tenant_id = @TenantId ORDER BY created_at DESC OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY",
            connection);
        cmd.Parameters.AddWithValue("@TenantId", tenantId);
        cmd.Parameters.AddWithValue("@Offset", offset);
        cmd.Parameters.AddWithValue("@PageSize", pageSize);

        var results = new List<ApiClient>();
        using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
            results.Add(MapApiClient(reader));
        return (results, total);
    }

    public async Task<ApiClient?> GetByIdAsync(long clientId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var cmd = new SqlCommand(
            "SELECT client_id, tenant_id, UserID, name, scope_json, is_active, created_at, api_key_prefix FROM ApiClient WHERE client_id = @ClientId",
            connection);
        cmd.Parameters.AddWithValue("@ClientId", clientId);

        using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapApiClient(reader) : null;
    }

    public async Task<(ApiClient client, string rawApiKey)> CreateAsync(int tenantId, CreateApiClientRequest request, Guid? userId = null)
    {
        var (rawKey, hash, prefix) = GenerateApiKey();
        var scopeJson = JsonSerializer.Serialize(request.Scopes);

        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var cmd = new SqlCommand(
            @"INSERT INTO ApiClient (tenant_id, UserID, name, scope_json, is_active, api_key_hash, api_key_prefix)
              OUTPUT INSERTED.client_id, INSERTED.tenant_id, INSERTED.UserID, INSERTED.name, INSERTED.scope_json, INSERTED.is_active, INSERTED.created_at, INSERTED.api_key_prefix
              VALUES (@TenantId, @UserId, @Name, @ScopeJson, 1, @ApiKeyHash, @ApiKeyPrefix)",
            connection);
        cmd.Parameters.AddWithValue("@TenantId", tenantId);
        cmd.Parameters.AddWithValue("@UserId", userId.HasValue ? (object)userId.Value.ToString() : DBNull.Value);
        cmd.Parameters.AddWithValue("@Name", request.Name);
        cmd.Parameters.AddWithValue("@ScopeJson", scopeJson);
        cmd.Parameters.AddWithValue("@ApiKeyHash", hash);
        cmd.Parameters.AddWithValue("@ApiKeyPrefix", prefix);

        using var reader = await cmd.ExecuteReaderAsync();
        await reader.ReadAsync();
        return (MapApiClient(reader), rawKey);
    }

    public async Task<ApiClient?> GetByUserIdAsync(Guid userId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var cmd = new SqlCommand(
            "SELECT client_id, tenant_id, UserID, name, scope_json, is_active, created_at, api_key_prefix FROM ApiClient WHERE UserID = @UserId AND is_active = 1",
            connection);
        cmd.Parameters.AddWithValue("@UserId", userId.ToString());

        using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapApiClient(reader) : null;
    }

    public async Task<ApiClient?> GetByApiKeyHashAsync(string apiKeyHash)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var cmd = new SqlCommand(
            "SELECT client_id, tenant_id, UserID, name, scope_json, is_active, created_at, api_key_prefix FROM ApiClient WHERE api_key_hash = @Hash AND is_active = 1",
            connection);
        cmd.Parameters.AddWithValue("@Hash", apiKeyHash);

        using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapApiClient(reader) : null;
    }

    public async Task<ApiClient?> UpdateAsync(long clientId, int tenantId, UpdateApiClientRequest request)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var cmd = new SqlCommand(
            @"UPDATE ApiClient SET
                name = COALESCE(@Name, name),
                scope_json = COALESCE(@ScopeJson, scope_json)
              OUTPUT INSERTED.client_id, INSERTED.tenant_id, INSERTED.UserID, INSERTED.name, INSERTED.scope_json, INSERTED.is_active, INSERTED.created_at, INSERTED.api_key_prefix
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

    private static (string rawKey, string hash, string prefix) GenerateApiKey()
    {
        var bytes = RandomNumberGenerator.GetBytes(32);
        var raw = "vcism_" + Convert.ToBase64String(bytes)
            .Replace("+", "-")
            .Replace("/", "_")
            .TrimEnd('=');
        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(raw))).ToLowerInvariant();
        var prefix = raw[..Math.Min(16, raw.Length)];
        return (raw, hash, prefix);
    }

    private static ApiClient MapApiClient(SqlDataReader reader) => new()
    {
        ClientId = reader.GetInt64(reader.GetOrdinal("client_id")),
        TenantId = reader.GetInt32(reader.GetOrdinal("tenant_id")),
        UserId = reader.IsDBNull(reader.GetOrdinal("UserID")) ? null : Guid.Parse(reader.GetString(reader.GetOrdinal("UserID"))),
        Name = reader.GetString(reader.GetOrdinal("name")),
        ScopeJson = reader.GetString(reader.GetOrdinal("scope_json")),
        IsActive = reader.GetBoolean(reader.GetOrdinal("is_active")),
        CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
        ApiKeyPrefix = reader.IsDBNull(reader.GetOrdinal("api_key_prefix")) ? null : reader.GetString(reader.GetOrdinal("api_key_prefix"))
    };
}
