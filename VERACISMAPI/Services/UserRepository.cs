using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IUserRepository
{
  Task<User?> GetByIdAsync(Guid id);
  Task<User?> GetByAuth0UserIdAsync(string auth0UserId);
  Task<User?> GetByEmailAsync(string email);
  Task<IEnumerable<User>> GetAllAsync(bool includeInactive = false);
  Task<User> CreateAsync(User user);
  Task<User> UpdateAsync(User user);
  Task<bool> DeleteAsync(Guid id);
  Task UpdateLastLoginAsync(string auth0UserId);
}

public class UserRepository : IUserRepository
{
  private readonly string _connectionString;
  private readonly ILogger<UserRepository> _logger;

  public UserRepository(DatabaseConfig dbConfig, ILogger<UserRepository> logger)
  {
    _connectionString = dbConfig.ConnectionString;
    _logger = logger;
  }

  public async Task<User?> GetByIdAsync(Guid id)
  {
    using var connection = new SqlConnection(_connectionString);
    await connection.OpenAsync();

    using var command = new SqlCommand(
        "SELECT * FROM Users WHERE Id = @Id",
        connection
    );
    command.Parameters.AddWithValue("@Id", id);

    using var reader = await command.ExecuteReaderAsync();
    return await reader.ReadAsync() ? MapUser(reader) : null;
  }

  public async Task<User?> GetByAuth0UserIdAsync(string auth0UserId)
  {
    using var connection = new SqlConnection(_connectionString);
    await connection.OpenAsync();

    using var command = new SqlCommand(
        "SELECT * FROM Users WHERE Auth0UserId = @Auth0UserId",
        connection
    );
    command.Parameters.AddWithValue("@Auth0UserId", auth0UserId);

    using var reader = await command.ExecuteReaderAsync();
    return await reader.ReadAsync() ? MapUser(reader) : null;
  }

  public async Task<User?> GetByEmailAsync(string email)
  {
    using var connection = new SqlConnection(_connectionString);
    await connection.OpenAsync();

    using var command = new SqlCommand(
        "SELECT * FROM Users WHERE Email = @Email",
        connection
    );
    command.Parameters.AddWithValue("@Email", email);

    using var reader = await command.ExecuteReaderAsync();
    return await reader.ReadAsync() ? MapUser(reader) : null;
  }

  public async Task<IEnumerable<User>> GetAllAsync(bool includeInactive = false)
  {
    using var connection = new SqlConnection(_connectionString);
    await connection.OpenAsync();

    var query = includeInactive
        ? @"SELECT u.*, t.Name as TenantName, r.code as RoleCode 
                FROM Users u 
                LEFT JOIN Tenant t ON u.TenantId = t.tenant_id 
                LEFT JOIN Role r ON CAST(u.Role AS INT) = r.role_id
                ORDER BY u.CreatedAt DESC"
        : @"SELECT u.*, t.Name as TenantName, r.code as RoleCode 
                FROM Users u 
                LEFT JOIN Tenant t ON u.TenantId = t.tenant_id 
                LEFT JOIN Role r ON CAST(u.Role AS INT) = r.role_id
                WHERE u.IsActive = 1 
                ORDER BY u.CreatedAt DESC";

    using var command = new SqlCommand(query, connection);
    using var reader = await command.ExecuteReaderAsync();

    var users = new List<User>();
    while (await reader.ReadAsync())
    {
      users.Add(MapUserWithJoins(reader));
    }

    return users;
  }

  public async Task<User> CreateAsync(User user)
  {
    using var connection = new SqlConnection(_connectionString);
    await connection.OpenAsync();

    using var command = new SqlCommand(
        @"INSERT INTO Users 
                (Id, Auth0UserId, Email, DisplayName, Role, IsActive, CreatedAt, UpdatedAt, TenantId, Preferences, ProfileImage)
              VALUES 
                (@Id, @Auth0UserId, @Email, @DisplayName, @Role, @IsActive, @CreatedAt, @UpdatedAt, @TenantId, @Preferences, @ProfileImage);
              SELECT * FROM Users WHERE Id = @Id;",
        connection
    );

    user.Id = Guid.NewGuid();
    user.CreatedAt = DateTime.UtcNow;
    user.UpdatedAt = DateTime.UtcNow;

    command.Parameters.AddWithValue("@Id", user.Id);
    command.Parameters.AddWithValue("@Auth0UserId", user.Auth0UserId);
    command.Parameters.AddWithValue("@Email", user.Email);
    command.Parameters.AddWithValue("@DisplayName", (object?)user.DisplayName ?? DBNull.Value);
    command.Parameters.AddWithValue("@Role", user.Role);
    command.Parameters.AddWithValue("@IsActive", user.IsActive);
    command.Parameters.AddWithValue("@CreatedAt", user.CreatedAt);
    command.Parameters.AddWithValue("@UpdatedAt", user.UpdatedAt);
    command.Parameters.AddWithValue("@TenantId", (object?)user.TenantId ?? DBNull.Value);
    command.Parameters.AddWithValue("@Preferences", (object?)user.Preferences ?? DBNull.Value);
    command.Parameters.AddWithValue("@ProfileImage", (object?)user.ProfileImage ?? DBNull.Value);

    using var reader = await command.ExecuteReaderAsync();
    await reader.ReadAsync();
    return MapUser(reader);
  }

  public async Task<User> UpdateAsync(User user)
  {
    using var connection = new SqlConnection(_connectionString);
    await connection.OpenAsync();

    user.UpdatedAt = DateTime.UtcNow;

    using var command = new SqlCommand(
        @"UPDATE Users 
              SET Auth0UserId = @Auth0UserId,
                  DisplayName = @DisplayName,
                  Role = @Role,
                  IsActive = @IsActive,
                  UpdatedAt = @UpdatedAt,
                  TenantId = @TenantId,
                  Preferences = @Preferences,
                  ProfileImage = @ProfileImage
              WHERE Id = @Id;
              SELECT * FROM Users WHERE Id = @Id;",
        connection
    );

    command.Parameters.AddWithValue("@Id", user.Id);
    command.Parameters.AddWithValue("@Auth0UserId", user.Auth0UserId);
    command.Parameters.AddWithValue("@DisplayName", (object?)user.DisplayName ?? DBNull.Value);
    command.Parameters.AddWithValue("@Role", user.Role);
    command.Parameters.AddWithValue("@IsActive", user.IsActive);
    command.Parameters.AddWithValue("@UpdatedAt", user.UpdatedAt);
    command.Parameters.AddWithValue("@TenantId", (object?)user.TenantId ?? DBNull.Value);
    command.Parameters.AddWithValue("@Preferences", (object?)user.Preferences ?? DBNull.Value);
    command.Parameters.AddWithValue("@ProfileImage", (object?)user.ProfileImage ?? DBNull.Value);

    using var reader = await command.ExecuteReaderAsync();
    await reader.ReadAsync();
    return MapUser(reader);
  }

  public async Task<bool> DeleteAsync(Guid id)
  {
    using var connection = new SqlConnection(_connectionString);
    await connection.OpenAsync();

    using var command = new SqlCommand(
        "DELETE FROM Users WHERE Id = @Id",
        connection
    );
    command.Parameters.AddWithValue("@Id", id);

    var rowsAffected = await command.ExecuteNonQueryAsync();
    return rowsAffected > 0;
  }

  public async Task UpdateLastLoginAsync(string auth0UserId)
  {
    using var connection = new SqlConnection(_connectionString);
    await connection.OpenAsync();

    using var command = new SqlCommand(
        "UPDATE Users SET LastLoginAt = @LastLoginAt WHERE Auth0UserId = @Auth0UserId",
        connection
    );
    command.Parameters.AddWithValue("@LastLoginAt", DateTime.UtcNow);
    command.Parameters.AddWithValue("@Auth0UserId", auth0UserId);

    await command.ExecuteNonQueryAsync();
  }

  private User MapUser(SqlDataReader reader)
  {
    return new User
    {
      Id = reader.GetGuid(reader.GetOrdinal("Id")),
      Auth0UserId = reader.GetString(reader.GetOrdinal("Auth0UserId")),
      Email = reader.GetString(reader.GetOrdinal("Email")),
      DisplayName = reader.IsDBNull(reader.GetOrdinal("DisplayName")) ? null : reader.GetString(reader.GetOrdinal("DisplayName")),
      Role = reader.GetString(reader.GetOrdinal("Role")),
      IsActive = reader.GetBoolean(reader.GetOrdinal("IsActive")),
      CreatedAt = reader.GetDateTime(reader.GetOrdinal("CreatedAt")),
      UpdatedAt = reader.GetDateTime(reader.GetOrdinal("UpdatedAt")),
      LastLoginAt = reader.IsDBNull(reader.GetOrdinal("LastLoginAt")) ? null : reader.GetDateTime(reader.GetOrdinal("LastLoginAt")),
      TenantId = reader.IsDBNull(reader.GetOrdinal("TenantId")) ? null : reader.GetInt32(reader.GetOrdinal("TenantId")), // Reverted back to GetInt32
      Preferences = reader.IsDBNull(reader.GetOrdinal("Preferences")) ? null : reader.GetString(reader.GetOrdinal("Preferences")),
      ProfileImage = reader.IsDBNull(reader.GetOrdinal("ProfileImage")) ? null : reader.GetString(reader.GetOrdinal("ProfileImage"))
    };
  }

  private User MapUserWithJoins(SqlDataReader reader)
  {
    var user = MapUser(reader);

    // Add TenantName if available from joined query
    try
    {
      var tenantNameOrdinal = reader.GetOrdinal("TenantName");
      user.TenantName = reader.IsDBNull(tenantNameOrdinal) ? null : reader.GetString(tenantNameOrdinal);
    }
    catch
    {
      // TenantName column not in result set, leave as null
    }

    // Add RoleCode if available from joined query
    try
    {
      var roleCodeOrdinal = reader.GetOrdinal("RoleCode");
      user.RoleCode = reader.IsDBNull(roleCodeOrdinal) ? null : reader.GetString(roleCodeOrdinal);
    }
    catch
    {
      // RoleCode column not in result set, leave as null
    }

    return user;
  }
}
