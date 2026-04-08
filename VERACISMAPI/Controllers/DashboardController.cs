using System.Diagnostics;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api")]
public class DashboardController : ControllerBase
{
    private readonly DatabaseConfig _dbConfig;
    private readonly IUserRepository _userRepo;
    private readonly ILogger<DashboardController> _logger;
    private readonly ClamConfig _clamConfig;
    private readonly LighthouseConfig _lighthouseConfig;
    private readonly IConfiguration _configuration;
    private readonly IHttpClientFactory _httpClientFactory;

    public DashboardController(
        DatabaseConfig dbConfig,
        IUserRepository userRepo,
        ILogger<DashboardController> logger,
        ClamConfig clamConfig,
        LighthouseConfig lighthouseConfig,
        IConfiguration configuration,
        IHttpClientFactory httpClientFactory)
    {
        _dbConfig = dbConfig;
        _userRepo = userRepo;
        _logger = logger;
        _clamConfig = clamConfig;
        _lighthouseConfig = lighthouseConfig;
        _configuration = configuration;
        _httpClientFactory = httpClientFactory;
    }

    /// <summary>Admin dashboard statistics across all (or one) tenant.</summary>
    [HttpGet("admin/dashboard/stats")]
    [Authorize(Policy = "AdminOnly")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAdminStats(
        [FromQuery] int? tenantId,
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to)
    {
        try
        {
            var stats = await GetStatsAsync(tenantId, from, to, isAdmin: true);
            return Ok(stats);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching admin dashboard stats");
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Tenant dashboard statistics scoped to the caller's tenant.</summary>
    [HttpGet("tenant/dashboard/stats")]
    [Authorize(Policy = "TenantOnly")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetTenantStats(
        [FromQuery] DateTime? from,
        [FromQuery] DateTime? to)
    {
        try
        {
            var auth0UserId = User.FindFirst("sub")?.Value
                ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

            if (string.IsNullOrEmpty(auth0UserId))
                return Unauthorized(new { error = "Invalid token" });

            var user = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
            if (user?.TenantId == null)
                return BadRequest(new { error = "User is not assigned to a tenant" });

            var stats = await GetStatsAsync(user.TenantId.Value, from, to, isAdmin: false);
            return Ok(stats);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching tenant dashboard stats");
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    private async Task<object> GetStatsAsync(int? tenantId, DateTime? from, DateTime? to, bool isAdmin)
    {
        using var connection = new SqlConnection(_dbConfig.ConnectionString);
        await connection.OpenAsync();

        // Total documents
        var totalDocuments = await GetTotalDocumentsAsync(connection, tenantId, from, to);

        // Active tenants (admin only)
        int? activeTenants = null;
        if (isAdmin)
            activeTenants = await GetActiveTenantsAsync(connection);

        // Threat breakdown
        var threatBreakdown = await GetThreatBreakdownAsync(connection, tenantId, from, to);

        // Upload trends (last 30 days)
        var uploadTrends = await GetUploadTrendsAsync(connection, tenantId);

        // Recent reports (last 10)
        var recentReports = await GetRecentReportsAsync(connection, tenantId);

        // Total students
        var totalStudents = await GetTotalStudentsAsync(connection, tenantId);

        // Files verified (status = Complete)
        var filesVerified = await GetFilesVerifiedAsync(connection, tenantId, from, to);

        // Storage status (tenant only)
        object? storageStatus = isAdmin ? null : await GetStorageStatusAsync(connection, tenantId);

        // Service health (admin only) — run all checks in parallel
        object? serviceHealth = null;
        if (isAdmin)
            serviceHealth = await GetServiceHealthAsync();

        return new
        {
            totalDocuments,
            totalStudents,
            filesVerified,
            activeTenants,
            threatBreakdown,
            uploadTrends,
            recentReports,
            storageStatus,
            serviceHealth
        };
    }

    private async Task<int> GetTotalDocumentsAsync(SqlConnection connection, int? tenantId, DateTime? from, DateTime? to)
    {
        using var cmd = new SqlCommand(
            @"SELECT COUNT(*) FROM Report
              WHERE (@TenantId IS NULL OR tenant_id = @TenantId)
              AND (@From IS NULL OR created_at >= @From)
              AND (@To IS NULL OR created_at <= @To)",
            connection);
        cmd.Parameters.AddWithValue("@TenantId", (object?)tenantId ?? DBNull.Value);
        cmd.Parameters.AddWithValue("@From", (object?)from ?? DBNull.Value);
        cmd.Parameters.AddWithValue("@To", (object?)to ?? DBNull.Value);
        return (int)(await cmd.ExecuteScalarAsync() ?? 0);
    }

    private async Task<int> GetActiveTenantsAsync(SqlConnection connection)
    {
        using var cmd = new SqlCommand("SELECT COUNT(*) FROM Tenant WHERE is_active = 1", connection);
        return (int)(await cmd.ExecuteScalarAsync() ?? 0);
    }

    private async Task<object> GetThreatBreakdownAsync(SqlConnection connection, int? tenantId, DateTime? from, DateTime? to)
    {
        using var cmd = new SqlCommand(
            @"WITH ReportFlags AS (
                SELECT
                    r.report_id,
                    MAX(CASE WHEN sr.engine = 'clamav' AND sr.result = 'infected' THEN 1 ELSE 0 END) AS is_infected,
                    MAX(CASE WHEN sr.engine = 'yara'   AND sr.result = 'suspicious' THEN 1 ELSE 0 END) AS is_suspicious
                FROM Report r
                LEFT JOIN ScanResult sr ON sr.report_id = r.report_id
                WHERE (@TenantId IS NULL OR r.tenant_id = @TenantId)
                  AND (@From IS NULL OR r.created_at >= @From)
                  AND (@To   IS NULL OR r.created_at <= @To)
                GROUP BY r.report_id
              )
              SELECT
                SUM(CASE WHEN is_infected = 1                          THEN 1 ELSE 0 END) AS critical_count,
                SUM(CASE WHEN is_infected = 0 AND is_suspicious = 1    THEN 1 ELSE 0 END) AS suspicious_count,
                SUM(CASE WHEN is_infected = 0 AND is_suspicious = 0    THEN 1 ELSE 0 END) AS clean_count
              FROM ReportFlags",
            connection);
        cmd.Parameters.AddWithValue("@TenantId", (object?)tenantId ?? DBNull.Value);
        cmd.Parameters.AddWithValue("@From", (object?)from ?? DBNull.Value);
        cmd.Parameters.AddWithValue("@To", (object?)to ?? DBNull.Value);

        using var reader = await cmd.ExecuteReaderAsync();
        if (await reader.ReadAsync())
        {
            return new
            {
                critical = reader.IsDBNull(0) ? 0 : reader.GetInt32(0),
                suspicious = reader.IsDBNull(1) ? 0 : reader.GetInt32(1),
                safe = reader.IsDBNull(2) ? 0 : reader.GetInt32(2)
            };
        }
        return new { critical = 0, suspicious = 0, safe = 0 };
    }

    private async Task<List<object>> GetUploadTrendsAsync(SqlConnection connection, int? tenantId)
    {
        using var cmd = new SqlCommand(
            @"SELECT CAST(created_at AS DATE) AS upload_date, COUNT(*) AS upload_count
              FROM Report
              WHERE created_at >= DATEADD(day, -30, GETUTCDATE())
              AND (@TenantId IS NULL OR tenant_id = @TenantId)
              GROUP BY CAST(created_at AS DATE)
              ORDER BY upload_date",
            connection);
        cmd.Parameters.AddWithValue("@TenantId", (object?)tenantId ?? DBNull.Value);

        var trends = new List<object>();
        using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            trends.Add(new
            {
                date = reader.GetDateTime(0).ToString("yyyy-MM-dd"),
                count = reader.GetInt32(1)
            });
        }
        return trends;
    }

    private async Task<List<object>> GetRecentReportsAsync(SqlConnection connection, int? tenantId)
    {
        using var cmd = new SqlCommand(
            @"SELECT TOP 10 report_id, filename, status, created_at
              FROM Report
              WHERE (@TenantId IS NULL OR tenant_id = @TenantId)
              ORDER BY created_at DESC",
            connection);
        cmd.Parameters.AddWithValue("@TenantId", (object?)tenantId ?? DBNull.Value);

        var reports = new List<object>();
        using var reader = await cmd.ExecuteReaderAsync();
        while (await reader.ReadAsync())
        {
            reports.Add(new
            {
                reportId = reader.GetInt64(0),
                filename = reader.GetString(1),
                status = reader.GetByte(2),
                createdAt = reader.GetDateTime(3)
            });
        }
        return reports;
    }

    private async Task<int> GetTotalStudentsAsync(SqlConnection connection, int? tenantId)
    {
        using var cmd = new SqlCommand(
            "SELECT COUNT(*) FROM Student WHERE (@TenantId IS NULL OR tenant_id = @TenantId)",
            connection);
        cmd.Parameters.AddWithValue("@TenantId", (object?)tenantId ?? DBNull.Value);
        return (int)(await cmd.ExecuteScalarAsync() ?? 0);
    }

    private async Task<int> GetFilesVerifiedAsync(SqlConnection connection, int? tenantId, DateTime? from, DateTime? to)
    {
        using var cmd = new SqlCommand(
            @"SELECT COUNT(*) FROM Report
              WHERE status = 2
              AND (@TenantId IS NULL OR tenant_id = @TenantId)
              AND (@From IS NULL OR created_at >= @From)
              AND (@To IS NULL OR created_at <= @To)",
            connection);
        cmd.Parameters.AddWithValue("@TenantId", (object?)tenantId ?? DBNull.Value);
        cmd.Parameters.AddWithValue("@From", (object?)from ?? DBNull.Value);
        cmd.Parameters.AddWithValue("@To", (object?)to ?? DBNull.Value);
        return (int)(await cmd.ExecuteScalarAsync() ?? 0);
    }

    private async Task<object> GetStorageStatusAsync(SqlConnection connection, int? tenantId)
    {
        using var cmd = new SqlCommand(
            @"SELECT
                SUM(CASE WHEN cid IS NOT NULL THEN 1 ELSE 0 END) AS pinned,
                SUM(CASE WHEN status = 1 THEN 1 ELSE 0 END) AS pending,
                SUM(CASE WHEN cid IS NULL AND status != 1 THEN 1 ELSE 0 END) AS failed
              FROM Report
              WHERE (@TenantId IS NULL OR tenant_id = @TenantId)",
            connection);
        cmd.Parameters.AddWithValue("@TenantId", (object?)tenantId ?? DBNull.Value);
        using var reader = await cmd.ExecuteReaderAsync();
        if (await reader.ReadAsync())
        {
            return new
            {
                pinned = reader.IsDBNull(0) ? 0 : reader.GetInt32(0),
                pending = reader.IsDBNull(1) ? 0 : reader.GetInt32(1),
                failed = reader.IsDBNull(2) ? 0 : reader.GetInt32(2)
            };
        }
        return new { pinned = 0, pending = 0, failed = 0 };
    }

    private async Task<object> GetServiceHealthAsync()
    {
        var timeout = TimeSpan.FromSeconds(5);

        var clamTask = CheckClamAvHealthAsync(timeout);
        var yaraTask = CheckYaraHealthAsync(timeout);
        var lighthouseTask = CheckLighthouseHealthAsync(timeout);
        var databaseTask = CheckDatabaseHealthAsync(timeout);

        await Task.WhenAll(clamTask, yaraTask, lighthouseTask, databaseTask);

        return new
        {
            clamav = await clamTask,
            yara = await yaraTask,
            lighthouse = await lighthouseTask,
            database = await databaseTask
        };
    }

    private async Task<object> CheckClamAvHealthAsync(TimeSpan timeout)
    {
        var sw = Stopwatch.StartNew();
        try
        {
            using var cts = new CancellationTokenSource(timeout);
            var ok = await ClamClient.PingAsync(_clamConfig, cts.Token);
            sw.Stop();
            return new { name = "ClamAV", status = ok ? "healthy" : "unreachable", latencyMs = sw.ElapsedMilliseconds };
        }
        catch (Exception ex)
        {
            sw.Stop();
            _logger.LogDebug(ex, "ClamAV health check failed ({Host}:{Port})", _clamConfig.Host, _clamConfig.Port);
            return new { name = "ClamAV", status = "unreachable", latencyMs = sw.ElapsedMilliseconds };
        }
    }

    private async Task<object> CheckYaraHealthAsync(TimeSpan timeout)
    {
        var sw = Stopwatch.StartNew();
        try
        {
            var yaraExePath = _configuration["Yara:ExePath"] ?? "";
            if (!System.IO.File.Exists(yaraExePath))
            {
                sw.Stop();
                return new { name = "YARA", status = "unreachable", latencyMs = sw.ElapsedMilliseconds };
            }

            var psi = new ProcessStartInfo
            {
                FileName = yaraExePath,
                Arguments = "--version",
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true
            };
            using var p = new Process { StartInfo = psi };
            p.Start();
            using var cts = new CancellationTokenSource(timeout);
            await p.WaitForExitAsync(cts.Token);
            var output = await p.StandardOutput.ReadToEndAsync(cts.Token);
            sw.Stop();
            return new
            {
                name = "YARA",
                status = string.IsNullOrWhiteSpace(output) ? "unreachable" : "healthy",
                latencyMs = sw.ElapsedMilliseconds
            };
        }
        catch (Exception ex)
        {
            sw.Stop();
            _logger.LogDebug(ex, "YARA health check failed");
            return new { name = "YARA", status = "unreachable", latencyMs = sw.ElapsedMilliseconds };
        }
    }

    private async Task<object> CheckLighthouseHealthAsync(TimeSpan timeout)
    {
        var sw = Stopwatch.StartNew();
        try
        {
            using var cts = new CancellationTokenSource(timeout);
            var client = _httpClientFactory.CreateClient();
            client.Timeout = timeout;
            var response = await client.GetAsync($"{_lighthouseConfig.ServiceUrl}/health", cts.Token);
            sw.Stop();

            if (response.IsSuccessStatusCode)
                return new { name = "Lighthouse", status = "healthy", latencyMs = sw.ElapsedMilliseconds };

            return new { name = "Lighthouse", status = "degraded", latencyMs = sw.ElapsedMilliseconds };
        }
        catch (Exception ex)
        {
            sw.Stop();
            _logger.LogDebug(ex, "Lighthouse health check failed ({ServiceUrl})", _lighthouseConfig.ServiceUrl);
            return new { name = "Lighthouse", status = "unreachable", latencyMs = sw.ElapsedMilliseconds };
        }
    }

    private async Task<object> CheckDatabaseHealthAsync(TimeSpan timeout)
    {
        var sw = Stopwatch.StartNew();
        try
        {
            using var cts = new CancellationTokenSource(timeout);
            using var connection = new SqlConnection(_dbConfig.ConnectionString);
            await connection.OpenAsync(cts.Token);
            using var cmd = new SqlCommand("SELECT 1", connection);
            await cmd.ExecuteScalarAsync(cts.Token);
            sw.Stop();
            return new { name = "Database", status = "healthy", latencyMs = sw.ElapsedMilliseconds };
        }
        catch (Exception ex)
        {
            sw.Stop();
            _logger.LogDebug(ex, "Database health check failed");
            return new { name = "Database", status = "unreachable", latencyMs = sw.ElapsedMilliseconds };
        }
    }
}
