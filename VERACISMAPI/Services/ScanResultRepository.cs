using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IScanResultRepository
{
    Task CreateAsync(CreateScanResultRequest request);
    Task<IEnumerable<ScanResultLog>> GetByReportIdAsync(long reportId);
}

public class ScanResultRepository : IScanResultRepository
{
    private readonly string _connectionString;
    private readonly ILogger<ScanResultRepository> _logger;

    public ScanResultRepository(DatabaseConfig dbConfig, ILogger<ScanResultRepository> logger)
    {
        _connectionString = dbConfig.ConnectionString;
        _logger = logger;
    }

    public async Task CreateAsync(CreateScanResultRequest request)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            @"INSERT INTO ScanResult (report_id, engine, result, rule_name, details, scanned_at)
              VALUES (@ReportId, @Engine, @Result, @RuleName, @Details, @ScannedAt)",
            connection
        );

        command.Parameters.AddWithValue("@ReportId", request.ReportId);
        command.Parameters.AddWithValue("@Engine", request.Engine);
        command.Parameters.AddWithValue("@Result", request.Result);
        command.Parameters.AddWithValue("@RuleName", (object?)request.RuleName ?? DBNull.Value);
        command.Parameters.AddWithValue("@Details", (object?)request.Details ?? DBNull.Value);
        command.Parameters.AddWithValue("@ScannedAt", DateTime.UtcNow);

        await command.ExecuteNonQueryAsync();
    }

    public async Task<IEnumerable<ScanResultLog>> GetByReportIdAsync(long reportId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT * FROM ScanResult WHERE report_id = @ReportId ORDER BY scanned_at",
            connection
        );
        command.Parameters.AddWithValue("@ReportId", reportId);

        var results = new List<ScanResultLog>();
        using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            results.Add(MapScanResult(reader));
        }
        return results;
    }

    private static ScanResultLog MapScanResult(SqlDataReader reader)
    {
        return new ScanResultLog
        {
            ScanId = reader.GetInt64(reader.GetOrdinal("scan_id")),
            ReportId = reader.GetInt64(reader.GetOrdinal("report_id")),
            Engine = reader.GetString(reader.GetOrdinal("engine")),
            Result = reader.GetString(reader.GetOrdinal("result")),
            RuleName = reader.IsDBNull(reader.GetOrdinal("rule_name")) ? null : reader.GetString(reader.GetOrdinal("rule_name")),
            Details = reader.IsDBNull(reader.GetOrdinal("details")) ? null : reader.GetString(reader.GetOrdinal("details")),
            ScannedAt = reader.GetDateTime(reader.GetOrdinal("scanned_at"))
        };
    }
}
