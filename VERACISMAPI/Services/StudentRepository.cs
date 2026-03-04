using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IStudentRepository
{
    Task<Student?> GetByIdAsync(long studentId);
    Task<Student?> GetByStudentNumberAsync(int tenantId, string studentNumber);
    Task<List<Student>> GetAllByTenantAsync(int tenantId, int page = 1, int pageSize = 20);
    Task<int> GetCountByTenantAsync(int tenantId);
    Task<Student> CreateAsync(int tenantId, CreateStudentRequest request);
    Task<Student?> UpdateAsync(int tenantId, long studentId, UpdateStudentRequest request);
    Task<bool> DeleteAsync(int tenantId, long studentId);
}

public class StudentRepository : IStudentRepository
{
    private readonly string _connectionString;
    private readonly ILogger<StudentRepository> _logger;

    public StudentRepository(DatabaseConfig dbConfig, ILogger<StudentRepository> logger)
    {
        _connectionString = dbConfig.ConnectionString;
        _logger = logger;
    }

    public async Task<Student?> GetByIdAsync(long studentId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT student_id, tenant_id, ext_ref, full_name, student_number, is_active, created_at FROM [VERACISM].[dbo].[Student] WHERE student_id = @StudentId",
            connection
        );
        command.Parameters.AddWithValue("@StudentId", studentId);

        using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapStudent(reader) : null;
    }

    public async Task<Student?> GetByStudentNumberAsync(int tenantId, string studentNumber)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT TOP 1 student_id, tenant_id, ext_ref, full_name, student_number, is_active, created_at FROM [VERACISM].[dbo].[Student] WHERE tenant_id = @TenantId AND student_number = @StudentNumber",
            connection
        );
        command.Parameters.AddWithValue("@TenantId", tenantId);
        command.Parameters.AddWithValue("@StudentNumber", studentNumber);

        using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapStudent(reader) : null;
    }

    public async Task<List<Student>> GetAllByTenantAsync(int tenantId, int page = 1, int pageSize = 20)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        var offset = (page - 1) * pageSize;

        using var command = new SqlCommand(
            @"SELECT student_id, tenant_id, ext_ref, full_name, student_number, is_active, created_at
              FROM [VERACISM].[dbo].[Student]
              WHERE tenant_id = @TenantId AND is_active = 1
              ORDER BY full_name
              OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY",
            connection
        );
        command.Parameters.AddWithValue("@TenantId", tenantId);
        command.Parameters.AddWithValue("@Offset", offset);
        command.Parameters.AddWithValue("@PageSize", pageSize);

        var students = new List<Student>();
        using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
            students.Add(MapStudent(reader));
        return students;
    }

    public async Task<int> GetCountByTenantAsync(int tenantId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT COUNT(*) FROM [VERACISM].[dbo].[Student] WHERE tenant_id = @TenantId AND is_active = 1",
            connection
        );
        command.Parameters.AddWithValue("@TenantId", tenantId);

        return (int)(await command.ExecuteScalarAsync() ?? 0);
    }

    public async Task<Student> CreateAsync(int tenantId, CreateStudentRequest request)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            @"INSERT INTO [VERACISM].[dbo].[Student] (tenant_id, student_number, full_name, ext_ref, is_active, created_at)
              OUTPUT INSERTED.student_id, INSERTED.tenant_id, INSERTED.ext_ref, INSERTED.full_name,
                     INSERTED.student_number, INSERTED.is_active, INSERTED.created_at
              VALUES (@TenantId, @StudentNumber, @FullName, @ExtRef, 1, @CreatedAt)",
            connection
        );
        command.Parameters.AddWithValue("@TenantId", tenantId);
        command.Parameters.AddWithValue("@StudentNumber", request.StudentNumber);
        command.Parameters.AddWithValue("@FullName", request.FullName);
        command.Parameters.AddWithValue("@ExtRef", (object?)(request.ExtRef ?? request.StudentNumber));
        command.Parameters.AddWithValue("@CreatedAt", DateTime.UtcNow);

        using var reader = await command.ExecuteReaderAsync();
        await reader.ReadAsync();
        return MapStudent(reader);
    }

    public async Task<Student?> UpdateAsync(int tenantId, long studentId, UpdateStudentRequest request)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            @"UPDATE [VERACISM].[dbo].[Student]
              SET student_number = COALESCE(@StudentNumber, student_number),
                  full_name = COALESCE(@FullName, full_name),
                  ext_ref = COALESCE(@ExtRef, ext_ref),
                  is_active = COALESCE(@IsActive, is_active)
              OUTPUT INSERTED.student_id, INSERTED.tenant_id, INSERTED.ext_ref, INSERTED.full_name,
                     INSERTED.student_number, INSERTED.is_active, INSERTED.created_at
              WHERE student_id = @StudentId AND tenant_id = @TenantId",
            connection
        );
        command.Parameters.AddWithValue("@StudentId", studentId);
        command.Parameters.AddWithValue("@TenantId", tenantId);
        command.Parameters.AddWithValue("@StudentNumber", (object?)request.StudentNumber ?? DBNull.Value);
        command.Parameters.AddWithValue("@FullName", (object?)request.FullName ?? DBNull.Value);
        command.Parameters.AddWithValue("@ExtRef", (object?)request.ExtRef ?? DBNull.Value);
        command.Parameters.AddWithValue("@IsActive", request.IsActive.HasValue ? (object)request.IsActive.Value : DBNull.Value);

        using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapStudent(reader) : null;
    }

    public async Task<bool> DeleteAsync(int tenantId, long studentId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "UPDATE [VERACISM].[dbo].[Student] SET is_active = 0 WHERE student_id = @StudentId AND tenant_id = @TenantId",
            connection
        );
        command.Parameters.AddWithValue("@StudentId", studentId);
        command.Parameters.AddWithValue("@TenantId", tenantId);

        return await command.ExecuteNonQueryAsync() > 0;
    }

    private static Student MapStudent(SqlDataReader reader)
    {
        return new Student
        {
            StudentId = reader.GetInt64(reader.GetOrdinal("student_id")),
            TenantId = reader.GetInt32(reader.GetOrdinal("tenant_id")),
            ExternalReference = reader.IsDBNull(reader.GetOrdinal("ext_ref")) ? string.Empty : reader.GetString(reader.GetOrdinal("ext_ref")),
            FullName = reader.GetString(reader.GetOrdinal("full_name")),
            StudentNumber = reader.IsDBNull(reader.GetOrdinal("student_number")) ? string.Empty : reader.GetString(reader.GetOrdinal("student_number")),
            IsActive = !reader.IsDBNull(reader.GetOrdinal("is_active")) && reader.GetBoolean(reader.GetOrdinal("is_active")),
            CreatedAt = reader.IsDBNull(reader.GetOrdinal("created_at")) ? DateTime.MinValue : reader.GetDateTime(reader.GetOrdinal("created_at"))
        };
    }
}
