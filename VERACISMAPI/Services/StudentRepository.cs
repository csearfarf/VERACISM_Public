using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IStudentRepository
{
    Task<Student?> GetByIdAsync(long studentId);
    Task<Student?> GetByStudentNumberAsync(int tenantId, string studentNumber);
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
            "SELECT TOP 1000 student_id, tenant_id, ext_ref, full_name, student_number FROM [VERACISM].[dbo].[Student] WHERE student_id = @StudentId",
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
            "SELECT TOP 1 student_id, tenant_id, ext_ref, full_name, student_number FROM [VERACISM].[dbo].[Student] WHERE tenant_id = @TenantId AND student_number = @StudentNumber",
            connection
        );
        command.Parameters.AddWithValue("@TenantId", tenantId);
        command.Parameters.AddWithValue("@StudentNumber", studentNumber);

        using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapStudent(reader) : null;
    }

    private static Student MapStudent(SqlDataReader reader)
    {
        return new Student
        {
            StudentId = reader.GetInt64(reader.GetOrdinal("student_id")),
            TenantId = reader.GetInt32(reader.GetOrdinal("tenant_id")),
            ExternalReference = reader.IsDBNull(reader.GetOrdinal("ext_ref")) ? string.Empty : reader.GetString(reader.GetOrdinal("ext_ref")),
            FullName = reader.GetString(reader.GetOrdinal("full_name")),
            StudentNumber = reader.GetString(reader.GetOrdinal("student_number"))
        };
    }
}
