using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IRoleRepository
{
    Task<IEnumerable<Role>> GetAllAsync();
    Task<Role?> GetByIdAsync(int id);
    Task<Role?> GetByCodeAsync(string code);
}

public class RoleRepository : IRoleRepository
{
    private readonly string _connectionString;
    private readonly ILogger<RoleRepository> _logger;

    public RoleRepository(DatabaseConfig dbConfig, ILogger<RoleRepository> logger)
    {
        _connectionString = dbConfig.ConnectionString;
        _logger = logger;
    }

    public async Task<IEnumerable<Role>> GetAllAsync()
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT * FROM Role ORDER BY role_id ASC",
            connection
        );

        using var reader = await command.ExecuteReaderAsync();

        var roles = new List<Role>();
        while (await reader.ReadAsync())
        {
            roles.Add(MapRole(reader));
        }

        return roles;
    }

    public async Task<Role?> GetByIdAsync(int id)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT * FROM Role WHERE role_id = @Id",
            connection
        );
        command.Parameters.AddWithValue("@Id", id);

        using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapRole(reader) : null;
    }

    public async Task<Role?> GetByCodeAsync(string code)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT * FROM Role WHERE code = @Code",
            connection
        );
        command.Parameters.AddWithValue("@Code", code);

        using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapRole(reader) : null;
    }

    private Role MapRole(SqlDataReader reader)
    {
        return new Role
        {
            Id = reader.GetInt32(reader.GetOrdinal("role_id")),
            Code = reader.GetString(reader.GetOrdinal("code")),
            Description = reader.GetString(reader.GetOrdinal("description"))
        };
    }
}
