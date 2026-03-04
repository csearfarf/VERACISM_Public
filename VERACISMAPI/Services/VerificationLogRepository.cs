using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IVerificationLogRepository
{
    Task<VerificationLog> CreateAsync(CreateVerificationLogRequest request);
    Task<List<VerificationLog>> GetByCidAsync(string cid);
    Task<List<VerificationLog>> GetByReportIdAsync(long reportId);
}

public class VerificationLogRepository : IVerificationLogRepository
{
    private readonly string _connectionString;
    private readonly ILogger<VerificationLogRepository> _logger;

    public VerificationLogRepository(DatabaseConfig dbConfig, ILogger<VerificationLogRepository> logger)
    {
        _connectionString = dbConfig.ConnectionString;
        _logger = logger;
    }

    public async Task<VerificationLog> CreateAsync(CreateVerificationLogRequest request)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            @"INSERT INTO VerificationLog (report_id, cid_checked, sha256_checked, is_match, filfox_ref, verified_by, verified_at)
              OUTPUT INSERTED.verify_id, INSERTED.report_id, INSERTED.cid_checked, INSERTED.sha256_checked,
                     INSERTED.is_match, INSERTED.filfox_ref, INSERTED.verified_by, INSERTED.verified_at
              VALUES (@ReportId, @CidChecked, @Sha256Checked, @IsMatch, @FilfoxRef, @VerifiedBy, @VerifiedAt)",
            connection
        );

        command.Parameters.AddWithValue("@ReportId", request.ReportId);
        command.Parameters.AddWithValue("@CidChecked", request.CidChecked);
        command.Parameters.AddWithValue("@Sha256Checked", request.Sha256Checked);
        command.Parameters.AddWithValue("@IsMatch", request.IsMatch);
        command.Parameters.AddWithValue("@FilfoxRef", (object?)request.FilfoxRef ?? DBNull.Value);
        command.Parameters.AddWithValue("@VerifiedBy", request.VerifiedBy);
        command.Parameters.AddWithValue("@VerifiedAt", DateTime.UtcNow);

        using var reader = await command.ExecuteReaderAsync();
        await reader.ReadAsync();
        return MapVerificationLog(reader);
    }

    public async Task<List<VerificationLog>> GetByCidAsync(string cid)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT * FROM VerificationLog WHERE cid_checked = @Cid ORDER BY verified_at DESC",
            connection
        );
        command.Parameters.AddWithValue("@Cid", cid);

        return await ExecuteListQueryAsync(command);
    }

    public async Task<List<VerificationLog>> GetByReportIdAsync(long reportId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT * FROM VerificationLog WHERE report_id = @ReportId ORDER BY verified_at DESC",
            connection
        );
        command.Parameters.AddWithValue("@ReportId", reportId);

        return await ExecuteListQueryAsync(command);
    }

    private async Task<List<VerificationLog>> ExecuteListQueryAsync(SqlCommand command)
    {
        var results = new List<VerificationLog>();
        using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
            results.Add(MapVerificationLog(reader));
        return results;
    }

    private static VerificationLog MapVerificationLog(SqlDataReader reader)
    {
        return new VerificationLog
        {
            VerifyId = reader.GetInt64(reader.GetOrdinal("verify_id")),
            ReportId = reader.GetInt64(reader.GetOrdinal("report_id")),
            CidChecked = reader.GetString(reader.GetOrdinal("cid_checked")),
            Sha256Checked = (byte[])reader["sha256_checked"],
            FilfoxRef = reader.IsDBNull(reader.GetOrdinal("filfox_ref")) ? null : reader.GetString(reader.GetOrdinal("filfox_ref")),
            IsMatch = reader.GetBoolean(reader.GetOrdinal("is_match")),
            VerifiedBy = reader.GetString(reader.GetOrdinal("verified_by")),
            VerifiedAt = reader.GetDateTime(reader.GetOrdinal("verified_at"))
        };
    }
}
