using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IReportRepository
{
    Task<Report> CreateAsync(CreateReportRequest request);
    Task<Report?> GetByIdAsync(long reportId);
    Task UpdateCidAsync(long reportId, string cid, string? lighthouseTx = null);
    Task FinalizeAsync(long reportId);
    Task<PagedResult<ReportWithScanResultsResponse>> GetReportsByTenantIdAsync(int tenantId, int page = 1, int pageSize = 20);
    Task<PagedResult<ReportWithScanResultsResponse>> GetReportsByCreatedByAsync(Guid createdBy, int page = 1, int pageSize = 20);
    Task<ReportWithScanResultsResponse?> GetReportWithScanResultsAsync(long reportId);
    Task<Report?> GetByCidAsync(string cid);
}

public class ReportRepository : IReportRepository
{
    private readonly string _connectionString;
    private readonly ILogger<ReportRepository> _logger;

    public ReportRepository(DatabaseConfig dbConfig, ILogger<ReportRepository> logger)
    {
        _connectionString = dbConfig.ConnectionString;
        _logger = logger;
    }

    public async Task<Report> CreateAsync(CreateReportRequest request)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            @"INSERT INTO Report (tenant_id, student_id, source_system, filename, mime_type, byte_size, sha256, cid, lighthouse_tx, status, created_by, created_at)
              OUTPUT INSERTED.report_id, INSERTED.tenant_id, INSERTED.student_id, INSERTED.source_system, INSERTED.filename, 
                     INSERTED.mime_type, INSERTED.byte_size, INSERTED.sha256, INSERTED.cid, INSERTED.lighthouse_tx, 
                     INSERTED.status, INSERTED.created_by, INSERTED.created_at, INSERTED.finalized_at
              VALUES (@TenantId, @StudentId, @SourceSystem, @Filename, @MimeType, @ByteSize, @Sha256, @Cid, @LighthouseTx, @Status, @CreatedBy, @CreatedAt)",
            connection
        );

        command.Parameters.AddWithValue("@TenantId", request.TenantId);
        command.Parameters.AddWithValue("@StudentId", (object?)request.StudentId ?? DBNull.Value);
        command.Parameters.AddWithValue("@SourceSystem", request.SourceSystem);
        command.Parameters.AddWithValue("@Filename", request.Filename);
        command.Parameters.AddWithValue("@MimeType", request.MimeType);
        command.Parameters.AddWithValue("@ByteSize", request.ByteSize);
        command.Parameters.AddWithValue("@Sha256", request.Sha256);
        command.Parameters.AddWithValue("@Cid", (object?)request.Cid ?? DBNull.Value);
        command.Parameters.AddWithValue("@LighthouseTx", (object?)request.LighthouseTx ?? DBNull.Value);
        command.Parameters.AddWithValue("@Status", request.Status);
        // If CreatedBy is Guid.Empty (API clients), store NULL in DB to avoid FK violation
        if (request.CreatedBy == Guid.Empty)
            command.Parameters.AddWithValue("@CreatedBy", DBNull.Value);
        else
            command.Parameters.AddWithValue("@CreatedBy", request.CreatedBy);
        command.Parameters.AddWithValue("@CreatedAt", DateTime.UtcNow);

        using var reader = await command.ExecuteReaderAsync();
        await reader.ReadAsync();
        return MapReport(reader);
    }

    public async Task<Report?> GetByCidAsync(string cid)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT TOP 1 * FROM Report WHERE cid = @Cid ORDER BY created_at DESC",
            connection
        );
        command.Parameters.AddWithValue("@Cid", cid);

        using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapReport(reader) : null;
    }

    public async Task<Report?> GetByIdAsync(long reportId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT * FROM Report WHERE report_id = @ReportId",
            connection
        );
        command.Parameters.AddWithValue("@ReportId", reportId);

        using var reader = await command.ExecuteReaderAsync();
        return await reader.ReadAsync() ? MapReport(reader) : null;
    }

    public async Task UpdateCidAsync(long reportId, string cid, string? lighthouseTx = null)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "UPDATE Report SET cid = @Cid, lighthouse_tx = @LighthouseTx WHERE report_id = @ReportId",
            connection
        );
        command.Parameters.AddWithValue("@ReportId", reportId);
        command.Parameters.AddWithValue("@Cid", cid);
        command.Parameters.AddWithValue("@LighthouseTx", (object?)lighthouseTx ?? DBNull.Value);

        await command.ExecuteNonQueryAsync();
    }

    public async Task FinalizeAsync(long reportId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "UPDATE Report SET status = 2, finalized_at = @FinalizedAt WHERE report_id = @ReportId",
            connection
        );
        command.Parameters.AddWithValue("@ReportId", reportId);
        command.Parameters.AddWithValue("@FinalizedAt", DateTime.UtcNow);

        await command.ExecuteNonQueryAsync();
    }

    private static Report MapReport(SqlDataReader reader)
    {
        return new Report
        {
            ReportId = reader.GetInt64(reader.GetOrdinal("report_id")),
            TenantId = reader.GetInt32(reader.GetOrdinal("tenant_id")),
            StudentId = reader.IsDBNull(reader.GetOrdinal("student_id")) ? null : reader.GetInt64(reader.GetOrdinal("student_id")),
            SourceSystem = reader.GetString(reader.GetOrdinal("source_system")),
            Filename = reader.GetString(reader.GetOrdinal("filename")),
            MimeType = reader.GetString(reader.GetOrdinal("mime_type")),
            ByteSize = reader.GetInt64(reader.GetOrdinal("byte_size")),
            Sha256 = (byte[])reader["sha256"],
            Cid = reader.IsDBNull(reader.GetOrdinal("cid")) ? null : reader.GetString(reader.GetOrdinal("cid")),
            LighthouseTx = reader.IsDBNull(reader.GetOrdinal("lighthouse_tx")) ? null : reader.GetString(reader.GetOrdinal("lighthouse_tx")),
            Status = reader.GetByte(reader.GetOrdinal("status")),
            CreatedBy = reader.IsDBNull(reader.GetOrdinal("created_by")) ? Guid.Empty : reader.GetGuid(reader.GetOrdinal("created_by")),  // Now Guid instead of GetInt64
            CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
            FinalizedAt = reader.IsDBNull(reader.GetOrdinal("finalized_at")) ? null : reader.GetDateTime(reader.GetOrdinal("finalized_at"))
        };
    }

    public async Task<PagedResult<ReportWithScanResultsResponse>> GetReportsByTenantIdAsync(int tenantId, int page = 1, int pageSize = 20)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        int totalCount;
        using (var countCmd = new SqlCommand("SELECT COUNT(*) FROM Report WHERE tenant_id = @TenantId", connection))
        {
            countCmd.Parameters.AddWithValue("@TenantId", tenantId);
            totalCount = (int)(await countCmd.ExecuteScalarAsync() ?? 0);
        }

        var offset = (page - 1) * pageSize;

        using var command = new SqlCommand(
            @"SELECT
                r.report_id, r.tenant_id, r.student_id, r.source_system, r.filename, r.mime_type, r.byte_size,
                r.sha256, r.cid, r.lighthouse_tx, r.status, r.created_at, r.finalized_at, r.created_by,
                s.student_number, s.full_name as student_name,
                u.Email as created_by_email, u.DisplayName as created_by_name,
                sr.scan_id, sr.engine, sr.result, sr.rule_name, sr.details, sr.scanned_at
              FROM Report r
              LEFT JOIN Student s ON r.student_id = s.student_id
              LEFT JOIN Users u ON r.created_by = u.id
              LEFT JOIN ScanResult sr ON r.report_id = sr.report_id
              WHERE r.tenant_id = @TenantId
              ORDER BY r.created_at DESC
              OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY",
            connection
        );

        command.Parameters.AddWithValue("@TenantId", tenantId);
        command.Parameters.AddWithValue("@Offset", offset);
        command.Parameters.AddWithValue("@PageSize", pageSize);

        var reports = await ExecuteReportQueryAsync(command);
        return new PagedResult<ReportWithScanResultsResponse>
        {
            Data = reports,
            Page = page,
            PageSize = pageSize,
            TotalCount = totalCount
        };
    }

    public async Task<PagedResult<ReportWithScanResultsResponse>> GetReportsByCreatedByAsync(Guid createdBy, int page = 1, int pageSize = 20)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        int totalCount;
        using (var countCmd = new SqlCommand("SELECT COUNT(*) FROM Report WHERE created_by = @CreatedBy", connection))
        {
            countCmd.Parameters.AddWithValue("@CreatedBy", createdBy);
            totalCount = (int)(await countCmd.ExecuteScalarAsync() ?? 0);
        }

        var offset = (page - 1) * pageSize;

        using var command = new SqlCommand(
            @"SELECT
                r.report_id, r.tenant_id, r.student_id, r.source_system, r.filename, r.mime_type, r.byte_size,
                r.sha256, r.cid, r.lighthouse_tx, r.status, r.created_at, r.finalized_at, r.created_by,
                s.student_number, s.full_name as student_name,
                u.Email as created_by_email, u.DisplayName as created_by_name,
                sr.scan_id, sr.engine, sr.result, sr.rule_name, sr.details, sr.scanned_at
              FROM Report r
              LEFT JOIN Student s ON r.student_id = s.student_id
              LEFT JOIN Users u ON r.created_by = u.id
              LEFT JOIN ScanResult sr ON r.report_id = sr.report_id
              WHERE r.created_by = @CreatedBy
              ORDER BY r.created_at DESC
              OFFSET @Offset ROWS FETCH NEXT @PageSize ROWS ONLY",
            connection
        );

        command.Parameters.AddWithValue("@CreatedBy", createdBy);
        command.Parameters.AddWithValue("@Offset", offset);
        command.Parameters.AddWithValue("@PageSize", pageSize);

        var reports = await ExecuteReportQueryAsync(command);
        return new PagedResult<ReportWithScanResultsResponse>
        {
            Data = reports,
            Page = page,
            PageSize = pageSize,
            TotalCount = totalCount
        };
    }

    public async Task<ReportWithScanResultsResponse?> GetReportWithScanResultsAsync(long reportId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            @"SELECT 
                r.report_id, r.tenant_id, r.student_id, r.source_system, r.filename, r.mime_type, r.byte_size, 
                r.sha256, r.cid, r.lighthouse_tx, r.status, r.created_at, r.finalized_at, r.created_by,
                s.student_number, s.full_name as student_name,
                u.Email as created_by_email, u.DisplayName as created_by_name,
                sr.scan_id, sr.engine, sr.result, sr.rule_name, sr.details, sr.scanned_at
              FROM Report r
              LEFT JOIN Student s ON r.student_id = s.student_id
              LEFT JOIN Users u ON r.created_by = u.id
              LEFT JOIN ScanResult sr ON r.report_id = sr.report_id
              WHERE r.report_id = @ReportId",
            connection
        );

        command.Parameters.AddWithValue("@ReportId", reportId);

        var results = await ExecuteReportQueryAsync(command);
        return results.FirstOrDefault();
    }

    private async Task<List<ReportWithScanResultsResponse>> ExecuteReportQueryAsync(SqlCommand command)
    {
        var reportDict = new Dictionary<long, ReportWithScanResultsResponse>();

        using var reader = await command.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            var reportId = reader.GetInt64(reader.GetOrdinal("report_id"));

            if (!reportDict.ContainsKey(reportId))
            {
                var report = new ReportWithScanResultsResponse
                {
                    ReportId = reportId,
                    TenantId = reader.GetInt32(reader.GetOrdinal("tenant_id")),
                    StudentId = reader.IsDBNull(reader.GetOrdinal("student_id")) ? null : reader.GetInt64(reader.GetOrdinal("student_id")),
                    StudentNumber = reader.IsDBNull(reader.GetOrdinal("student_number")) ? null : reader.GetString(reader.GetOrdinal("student_number")),
                    StudentName = reader.IsDBNull(reader.GetOrdinal("student_name")) ? null : reader.GetString(reader.GetOrdinal("student_name")),
                    SourceSystem = reader.GetString(reader.GetOrdinal("source_system")),
                    Filename = reader.GetString(reader.GetOrdinal("filename")),
                    MimeType = reader.GetString(reader.GetOrdinal("mime_type")),
                    ByteSize = reader.GetInt64(reader.GetOrdinal("byte_size")),
                    Sha256 = Convert.ToHexString((byte[])reader["sha256"]),
                    Cid = reader.IsDBNull(reader.GetOrdinal("cid")) ? null : reader.GetString(reader.GetOrdinal("cid")),
                    LighthouseTx = reader.IsDBNull(reader.GetOrdinal("lighthouse_tx")) ? null : reader.GetString(reader.GetOrdinal("lighthouse_tx")),
                    Status = reader.GetByte(reader.GetOrdinal("status")),
                    StatusText = GetStatusText(reader.GetByte(reader.GetOrdinal("status"))),
                    CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
                    FinalizedAt = reader.IsDBNull(reader.GetOrdinal("finalized_at")) ? null : reader.GetDateTime(reader.GetOrdinal("finalized_at")),
                    CreatedBy = reader.IsDBNull(reader.GetOrdinal("created_by")) ? Guid.Empty : reader.GetGuid(reader.GetOrdinal("created_by")),
                    CreatedByEmail = reader.IsDBNull(reader.GetOrdinal("created_by_email")) ? null : reader.GetString(reader.GetOrdinal("created_by_email")),
                    CreatedByName = reader.IsDBNull(reader.GetOrdinal("created_by_name")) ? null : reader.GetString(reader.GetOrdinal("created_by_name"))
                };

                reportDict[reportId] = report;
            }

            // Add scan result if exists
            if (!reader.IsDBNull(reader.GetOrdinal("scan_id")))
            {
                var scanResult = new ScanResultDto
                {
                    ScanId = reader.GetInt64(reader.GetOrdinal("scan_id")),
                    Engine = reader.GetString(reader.GetOrdinal("engine")),
                    Result = reader.GetString(reader.GetOrdinal("result")),
                    RuleName = reader.IsDBNull(reader.GetOrdinal("rule_name")) ? null : reader.GetString(reader.GetOrdinal("rule_name")),
                    Details = reader.IsDBNull(reader.GetOrdinal("details")) ? null : reader.GetString(reader.GetOrdinal("details")),
                    ScannedAt = reader.GetDateTime(reader.GetOrdinal("scanned_at"))
                };

                reportDict[reportId].ScanResults.Add(scanResult);
            }
        }

        // Determine threat level for each report
        foreach (var report in reportDict.Values)
        {
            report.ThreatLevel = DetermineThreatLevel(report.ScanResults);
        }

        return reportDict.Values.ToList();
    }

    private string GetStatusText(byte status)
    {
        return status switch
        {
            1 => "Processing",
            2 => "Completed",
            3 => "Failed",
            _ => "Unknown"
        };
    }

    private string DetermineThreatLevel(List<ScanResultDto> scanResults)
    {
        // Check ClamAV for infection
        var clamavResult = scanResults.FirstOrDefault(sr => sr.Engine == "clamav");
        if (clamavResult?.Result == "infected")
            return "CRITICAL";

        // Check YARA results
        var yaraResult = scanResults.FirstOrDefault(sr => sr.Engine == "yara");
        if (yaraResult?.Details != null && yaraResult.Details.Contains("\"severity\":\"CRITICAL\"", StringComparison.OrdinalIgnoreCase))
            return "CRITICAL";
        if (yaraResult?.Details != null && yaraResult.Details.Contains("\"severity\":\"HIGH\"", StringComparison.OrdinalIgnoreCase))
            return "HIGH";
        if (yaraResult?.Details != null && yaraResult.Details.Contains("\"severity\":\"MEDIUM\"", StringComparison.OrdinalIgnoreCase))
            return "MEDIUM";

        // Check PDF analyzer risk score
        var pdfResult = scanResults.FirstOrDefault(sr => sr.Engine == "pdf_analyzer");
        if (pdfResult?.Details != null)
        {
            try
            {
                using var doc = System.Text.Json.JsonDocument.Parse(pdfResult.Details);
                if (doc.RootElement.TryGetProperty("RiskScore", out var riskScoreElement))
                {
                    var riskScore = riskScoreElement.GetInt32();
                    if (riskScore >= 75) return "HIGH";
                    if (riskScore >= 50) return "MEDIUM";
                    if (riskScore >= 30) return "LOW";
                }
            }
            catch
            {
                // Malformed JSON — skip PDF risk scoring
            }
        }

        // Any YARA match not classified above (unknown/custom severity) → LOW
        if (yaraResult?.Result == "suspicious")
            return "LOW";

        return "SAFE";
    }
}
