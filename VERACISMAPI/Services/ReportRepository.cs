using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IReportRepository
{
    Task<Report> CreateAsync(CreateReportRequest request);
    Task<Report?> GetByIdAsync(long reportId);
    Task UpdateCidAsync(long reportId, string cid, string? lighthouseTx = null);
    Task FinalizeAsync(long reportId);
    Task<PagedResult<ReportWithScanResultsResponse>> GetReportsByTenantIdAsync(int tenantId, int page = 1, int pageSize = 20, bool latestOnly = true, bool includeDeleted = false);
    Task<PagedResult<ReportWithScanResultsResponse>> GetReportsByCreatedByAsync(Guid createdBy, int page = 1, int pageSize = 20, bool latestOnly = true, bool includeDeleted = false);
    Task<ReportWithScanResultsResponse?> GetReportWithScanResultsAsync(long reportId);
    Task<Report?> GetByCidAsync(string cid);
    Task<List<ReportWithScanResultsResponse>> GetVersionHistoryAsync(long reportId);
    Task<int> GetNextVersionNumberAsync(long rootId);
    Task<int> SoftDeleteChainAsync(long reportId, int tenantId);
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
            @"INSERT INTO Report (tenant_id, student_id, source_system, filename, mime_type, byte_size, sha256, cid, lighthouse_tx, status, created_by, created_at, parent_report_id, version_number, document_label)
              OUTPUT INSERTED.report_id, INSERTED.tenant_id, INSERTED.student_id, INSERTED.source_system, INSERTED.filename,
                     INSERTED.mime_type, INSERTED.byte_size, INSERTED.sha256, INSERTED.cid, INSERTED.lighthouse_tx,
                     INSERTED.status, INSERTED.created_by, INSERTED.created_at, INSERTED.finalized_at,
                     INSERTED.parent_report_id, INSERTED.version_number, INSERTED.document_label
              VALUES (@TenantId, @StudentId, @SourceSystem, @Filename, @MimeType, @ByteSize, @Sha256, @Cid, @LighthouseTx, @Status, @CreatedBy, @CreatedAt, @ParentReportId, @VersionNumber, @DocumentLabel)",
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
        command.Parameters.AddWithValue("@ParentReportId", (object?)request.ParentReportId ?? DBNull.Value);
        command.Parameters.AddWithValue("@VersionNumber", request.VersionNumber);
        command.Parameters.AddWithValue("@DocumentLabel", (object?)request.DocumentLabel ?? DBNull.Value);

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
            CreatedBy = reader.IsDBNull(reader.GetOrdinal("created_by")) ? Guid.Empty : reader.GetGuid(reader.GetOrdinal("created_by")),
            CreatedAt = reader.GetDateTime(reader.GetOrdinal("created_at")),
            FinalizedAt = reader.IsDBNull(reader.GetOrdinal("finalized_at")) ? null : reader.GetDateTime(reader.GetOrdinal("finalized_at")),
            ParentReportId = reader.IsDBNull(reader.GetOrdinal("parent_report_id")) ? null : reader.GetInt64(reader.GetOrdinal("parent_report_id")),
            VersionNumber = reader.GetInt32(reader.GetOrdinal("version_number")),
            DocumentLabel = reader.IsDBNull(reader.GetOrdinal("document_label")) ? null : reader.GetString(reader.GetOrdinal("document_label"))
        };
    }

    public async Task<PagedResult<ReportWithScanResultsResponse>> GetReportsByTenantIdAsync(int tenantId, int page = 1, int pageSize = 20, bool latestOnly = true, bool includeDeleted = false)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        var deletedFilter = includeDeleted ? "" : "AND r.status != 4";

        var latestOnlyClause = latestOnly
            ? @"AND NOT EXISTS (
                SELECT 1 FROM Report r2
                WHERE r2.parent_report_id = COALESCE(r.parent_report_id, r.report_id)
                  AND r2.version_number > r.version_number)"
            : "";

        int totalCount;
        using (var countCmd = new SqlCommand(
            $"SELECT COUNT(*) FROM Report r WHERE r.tenant_id = @TenantId {deletedFilter} {latestOnlyClause}",
            connection))
        {
            countCmd.Parameters.AddWithValue("@TenantId", tenantId);
            totalCount = (int)(await countCmd.ExecuteScalarAsync() ?? 0);
        }

        var offset = (page - 1) * pageSize;

        using var command = new SqlCommand(
            $@"SELECT
                r.report_id, r.tenant_id, r.student_id, r.source_system, r.filename, r.mime_type, r.byte_size,
                r.sha256, r.cid, r.lighthouse_tx, r.status, r.created_at, r.finalized_at, r.created_by,
                r.parent_report_id, r.version_number, r.document_label,
                s.student_number, s.full_name as student_name,
                u.Email as created_by_email, u.DisplayName as created_by_name,
                sr.scan_id, sr.engine, sr.result, sr.rule_name, sr.details, sr.scanned_at,
                (SELECT COUNT(*) FROM Report r2
                 WHERE r2.report_id = COALESCE(r.parent_report_id, r.report_id)
                    OR r2.parent_report_id = COALESCE(r.parent_report_id, r.report_id)) AS total_versions,
                CASE WHEN NOT EXISTS (
                    SELECT 1 FROM Report r3
                    WHERE r3.parent_report_id = COALESCE(r.parent_report_id, r.report_id)
                      AND r3.version_number > r.version_number
                ) THEN 1 ELSE 0 END AS is_latest_version
              FROM Report r
              LEFT JOIN Student s ON r.student_id = s.student_id
              LEFT JOIN Users u ON r.created_by = u.id
              LEFT JOIN ScanResult sr ON r.report_id = sr.report_id
              WHERE r.tenant_id = @TenantId {deletedFilter}
              {latestOnlyClause}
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

    public async Task<PagedResult<ReportWithScanResultsResponse>> GetReportsByCreatedByAsync(Guid createdBy, int page = 1, int pageSize = 20, bool latestOnly = true, bool includeDeleted = false)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        var deletedFilter = includeDeleted ? "" : "AND r.status != 4";

        var latestOnlyClause = latestOnly
            ? @"AND NOT EXISTS (
                SELECT 1 FROM Report r2
                WHERE r2.parent_report_id = COALESCE(r.parent_report_id, r.report_id)
                  AND r2.version_number > r.version_number)"
            : "";

        int totalCount;
        using (var countCmd = new SqlCommand(
            $"SELECT COUNT(*) FROM Report r WHERE r.created_by = @CreatedBy {deletedFilter} {latestOnlyClause}",
            connection))
        {
            countCmd.Parameters.AddWithValue("@CreatedBy", createdBy);
            totalCount = (int)(await countCmd.ExecuteScalarAsync() ?? 0);
        }

        var offset = (page - 1) * pageSize;

        using var command = new SqlCommand(
            $@"SELECT
                r.report_id, r.tenant_id, r.student_id, r.source_system, r.filename, r.mime_type, r.byte_size,
                r.sha256, r.cid, r.lighthouse_tx, r.status, r.created_at, r.finalized_at, r.created_by,
                r.parent_report_id, r.version_number, r.document_label,
                s.student_number, s.full_name as student_name,
                u.Email as created_by_email, u.DisplayName as created_by_name,
                sr.scan_id, sr.engine, sr.result, sr.rule_name, sr.details, sr.scanned_at,
                (SELECT COUNT(*) FROM Report r2
                 WHERE r2.report_id = COALESCE(r.parent_report_id, r.report_id)
                    OR r2.parent_report_id = COALESCE(r.parent_report_id, r.report_id)) AS total_versions,
                CASE WHEN NOT EXISTS (
                    SELECT 1 FROM Report r3
                    WHERE r3.parent_report_id = COALESCE(r.parent_report_id, r.report_id)
                      AND r3.version_number > r.version_number
                ) THEN 1 ELSE 0 END AS is_latest_version
              FROM Report r
              LEFT JOIN Student s ON r.student_id = s.student_id
              LEFT JOIN Users u ON r.created_by = u.id
              LEFT JOIN ScanResult sr ON r.report_id = sr.report_id
              WHERE r.created_by = @CreatedBy {deletedFilter}
              {latestOnlyClause}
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
                r.parent_report_id, r.version_number, r.document_label,
                s.student_number, s.full_name as student_name,
                u.Email as created_by_email, u.DisplayName as created_by_name,
                sr.scan_id, sr.engine, sr.result, sr.rule_name, sr.details, sr.scanned_at,
                (SELECT COUNT(*) FROM Report r2
                 WHERE r2.report_id = COALESCE(r.parent_report_id, r.report_id)
                    OR r2.parent_report_id = COALESCE(r.parent_report_id, r.report_id)) AS total_versions,
                CASE WHEN NOT EXISTS (
                    SELECT 1 FROM Report r3
                    WHERE r3.parent_report_id = COALESCE(r.parent_report_id, r.report_id)
                      AND r3.version_number > r.version_number
                ) THEN 1 ELSE 0 END AS is_latest_version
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
                    CreatedByName = reader.IsDBNull(reader.GetOrdinal("created_by_name")) ? null : reader.GetString(reader.GetOrdinal("created_by_name")),
                    ParentReportId = reader.IsDBNull(reader.GetOrdinal("parent_report_id")) ? null : reader.GetInt64(reader.GetOrdinal("parent_report_id")),
                    VersionNumber = reader.GetInt32(reader.GetOrdinal("version_number")),
                    DocumentLabel = reader.IsDBNull(reader.GetOrdinal("document_label")) ? null : reader.GetString(reader.GetOrdinal("document_label")),
                    TotalVersions = reader.IsDBNull(reader.GetOrdinal("total_versions")) ? 1 : reader.GetInt32(reader.GetOrdinal("total_versions")),
                    IsLatestVersion = reader.GetInt32(reader.GetOrdinal("is_latest_version")) == 1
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

    public async Task<List<ReportWithScanResultsResponse>> GetVersionHistoryAsync(long reportId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            @"SELECT
                r.report_id, r.tenant_id, r.student_id, r.source_system, r.filename, r.mime_type, r.byte_size,
                r.sha256, r.cid, r.lighthouse_tx, r.status, r.created_at, r.finalized_at, r.created_by,
                r.parent_report_id, r.version_number, r.document_label,
                s.student_number, s.full_name as student_name,
                u.Email as created_by_email, u.DisplayName as created_by_name,
                sr.scan_id, sr.engine, sr.result, sr.rule_name, sr.details, sr.scanned_at,
                (SELECT COUNT(*) FROM Report r2
                 WHERE r2.report_id = COALESCE(r.parent_report_id, r.report_id)
                    OR r2.parent_report_id = COALESCE(r.parent_report_id, r.report_id)) AS total_versions,
                CASE WHEN NOT EXISTS (
                    SELECT 1 FROM Report r3
                    WHERE r3.parent_report_id = COALESCE(r.parent_report_id, r.report_id)
                      AND r3.version_number > r.version_number
                ) THEN 1 ELSE 0 END AS is_latest_version
              FROM Report r
              LEFT JOIN Student s ON r.student_id = s.student_id
              LEFT JOIN Users u ON r.created_by = u.Id
              LEFT JOIN ScanResult sr ON r.report_id = sr.report_id
              WHERE r.report_id = COALESCE(
                  (SELECT parent_report_id FROM Report WHERE report_id = @ReportId),
                  @ReportId
              ) OR r.parent_report_id = COALESCE(
                  (SELECT parent_report_id FROM Report WHERE report_id = @ReportId),
                  @ReportId
              )
              ORDER BY r.version_number ASC, r.report_id ASC",
            connection
        );

        command.Parameters.AddWithValue("@ReportId", reportId);
        return await ExecuteReportQueryAsync(command);
    }

    public async Task<int> GetNextVersionNumberAsync(long rootId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        using var command = new SqlCommand(
            "SELECT COALESCE(MAX(version_number), 0) + 1 FROM Report WHERE report_id = @RootId OR parent_report_id = @RootId",
            connection
        );
        command.Parameters.AddWithValue("@RootId", rootId);
        return (int)(await command.ExecuteScalarAsync() ?? 1);
    }

    public async Task<int> SoftDeleteChainAsync(long reportId, int tenantId)
    {
        using var connection = new SqlConnection(_connectionString);
        await connection.OpenAsync();

        // Resolve to root id first
        using var rootCmd = new SqlCommand(
            "SELECT COALESCE(parent_report_id, report_id) FROM Report WHERE report_id = @ReportId AND tenant_id = @TenantId",
            connection
        );
        rootCmd.Parameters.AddWithValue("@ReportId", reportId);
        rootCmd.Parameters.AddWithValue("@TenantId", tenantId);

        var rootIdObj = await rootCmd.ExecuteScalarAsync();
        if (rootIdObj == null || rootIdObj == DBNull.Value)
            return 0; // Not found or wrong tenant

        var rootId = (long)rootIdObj;

        // Mark root + all children as status 4 (Deleted) for this tenant
        using var deleteCmd = new SqlCommand(
            @"UPDATE Report SET status = 4
              WHERE tenant_id = @TenantId
                AND (report_id = @RootId OR parent_report_id = @RootId)",
            connection
        );
        deleteCmd.Parameters.AddWithValue("@TenantId", tenantId);
        deleteCmd.Parameters.AddWithValue("@RootId", rootId);

        return await deleteCmd.ExecuteNonQueryAsync();
    }

    private string GetStatusText(byte status)
    {
        return status switch
        {
            1 => "Processing",
            2 => "Completed",
            3 => "Failed",
            4 => "Deleted",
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
