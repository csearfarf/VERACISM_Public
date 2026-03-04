using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface ITenantRepository
{
    Task<Tenant?> GetByIdAsync(int id);
    Task<Tenant?> GetByNameAsync(string name);
    Task<Tenant> CreateAsync(Tenant tenant);
    Task<IEnumerable<Tenant>> GetAllAsync(bool includeInactive = false);
    Task<Tenant?> UpdateAsync(int tenantId, string? code, string? name);
    Task<bool> SetStatusAsync(int tenantId, bool isActive);
}

public class TenantRepository : ITenantRepository
{
    private readonly string _connectionString;
    private readonly ILogger<TenantRepository> _logger;

    public TenantRepository(DatabaseConfig dbConfig, ILogger<TenantRepository> logger)
    {
        _connectionString = dbConfig.ConnectionString;
        _logger = logger;
    }

    public async Task<Tenant?> GetByIdAsync(int id)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT * FROM Tenant WHERE tenant_id = @Id",
            connection
        );
        command.Parameters.AddWithValue("@Id", id);

        using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapTenant(reader) : null;
    }

    public async Task<Tenant?> GetByNameAsync(string name)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT * FROM Tenant WHERE name = @Name",
            connection
        );
        command.Parameters.AddWithValue("@Name", name);

        using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapTenant(reader) : null;
    }

    public async Task<Tenant> CreateAsync(Tenant tenant)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        // Generate unique code for the tenant
        tenant.Code = await GenerateUniqueTenantCodeAsync(connection, tenant.Name);
        tenant.CreatedAt = DateTime.UtcNow;

        using var command = new SqlCommand(
            @"INSERT INTO Tenant (code, name, is_active, created_at)
              OUTPUT INSERTED.tenant_id, INSERTED.code, INSERTED.name, INSERTED.is_active, INSERTED.created_at
              VALUES (@Code, @Name, @IsActive, @CreatedAt);",
            connection
        );

        command.Parameters.AddWithValue("@Code", tenant.Code);
        command.Parameters.AddWithValue("@Name", tenant.Name);
        command.Parameters.AddWithValue("@IsActive", tenant.IsActive);
        command.Parameters.AddWithValue("@CreatedAt", tenant.CreatedAt);

        using var reader = await command.ExecuteReaderAsync();
        await reader.ReadAsync();
        return MapTenant(reader);
    }

    public async Task<IEnumerable<Tenant>> GetAllAsync(bool includeInactive = false)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        var query = includeInactive
            ? "SELECT * FROM Tenant ORDER BY created_at DESC"
            : "SELECT * FROM Tenant WHERE is_active = 1 ORDER BY created_at DESC";

        using var command = new SqlCommand(query, connection);
        using var reader = await command.ExecuteReaderAsync();

        var tenants = new List<Tenant>();
        while (await reader.ReadAsync())
        {
            tenants.Add(MapTenant(reader));
        }

        return tenants;
    }

    public async Task<Tenant?> UpdateAsync(int tenantId, string? code, string? name)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            @"UPDATE Tenant
              SET code = COALESCE(@Code, code),
                  name = COALESCE(@Name, name)
              OUTPUT INSERTED.tenant_id, INSERTED.code, INSERTED.name, INSERTED.is_active, INSERTED.created_at
              WHERE tenant_id = @TenantId",
            connection
        );
        command.Parameters.AddWithValue("@TenantId", tenantId);
        command.Parameters.AddWithValue("@Code", (object?)code ?? DBNull.Value);
        command.Parameters.AddWithValue("@Name", (object?)name ?? DBNull.Value);

        using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapTenant(reader) : null;
    }

    public async Task<bool> SetStatusAsync(int tenantId, bool isActive)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "UPDATE Tenant SET is_active = @IsActive WHERE tenant_id = @TenantId",
            connection
        );
        command.Parameters.AddWithValue("@TenantId", tenantId);
        command.Parameters.AddWithValue("@IsActive", isActive);

        return await command.ExecuteNonQueryAsync() > 0;
    }

    private Tenant MapTenant(SqlDataReader reader)
    {
        return new Tenant
        {
            Id = reader.GetInt32(reader.GetOrdinal("tenant_id")),
            Code = reader.GetString(reader.GetOrdinal("code")),
            Name = reader.GetString(reader.GetOrdinal("name")),
            IsActive = reader.GetBoolean(reader.GetOrdinal("is_active")),
            CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at"))
        };
    }

    private async Task<string> GenerateUniqueTenantCodeAsync(SqlConnection connection, string name)
    {
        // Generate base code from organization name
        var baseCode = GenerateTenantCode(name);
        
        // Check if code already exists
        var code = baseCode;
        var suffix = 1;
        
        while (await CodeExistsAsync(connection, code))
        {
            // If code exists, add numeric suffix
            code = $"{baseCode}{suffix}";
            suffix++;
            
            // Safety limit to prevent infinite loop
            if (suffix > 999)
            {
                // Fall back to random GUID-based code
                code = Guid.NewGuid().ToString("N").Substring(0, 10).ToUpper();
                break;
            }
        }
        
        return code;
    }

    private async Task<bool> CodeExistsAsync(SqlConnection connection, string code)
    {
        using var command = new SqlCommand(
            "SELECT COUNT(*) FROM Tenant WHERE code = @Code",
            connection
        );
        command.Parameters.AddWithValue("@Code", code);
        
        var count = (int)await command.ExecuteScalarAsync();
        return count > 0;
    }

    private string GenerateTenantCode(string name)
    {
        // Generate code from organization name
        // e.g., "International School Manila" -> "ISM"
        var words = name.Split(' ', StringSplitOptions.RemoveEmptyEntries);
        if (words.Length == 1)
        {
            return name.Substring(0, Math.Min(3, name.Length)).ToUpper();
        }

        var code = string.Join("", words.Select(w => w[0])).ToUpper();
        return code.Substring(0, Math.Min(10, code.Length)); // Max 10 characters
    }
}
