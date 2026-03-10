using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Services;
using System.Text;
using System.Globalization;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Policy = "AdminOnly")]
public class AuditController : ControllerBase
{
    private readonly IAuditRepository _auditRepo;
    private readonly ILogger<AuditController> _logger;

    public AuditController(IAuditRepository auditRepo, ILogger<AuditController> logger)
    {
        _auditRepo = auditRepo;
        _logger = logger;
    }

    /// <summary>Get audit log entries. Admin only. Optionally filter by tenant.</summary>
    /// <param name="tenantId">Optional tenant ID filter (omit for all tenants)</param>
    /// <param name="page">Page number (default: 1)</param>
    /// <param name="pageSize">Page size (default: 50, max: 200)</param>
    [HttpGet("audit")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> GetAuditLog(
        [FromQuery] int? tenantId,
        [FromQuery] string? actor,
        [FromQuery] string? action,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50)
    {
        try
        {
            if (page < 1) page = 1;
            if (pageSize < 1 || pageSize > 200) pageSize = 50;

            var events = await _auditRepo.GetByTenantAsync(tenantId, actor, action, page, pageSize);
            var totalCount = await _auditRepo.GetCountByTenantAsync(tenantId, actor, action);

            return Ok(new { tenantId, page, pageSize, totalCount, count = events.Count, events });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error fetching audit log");
            return StatusCode(500, new { error = "Internal server error", details = ex.Message });
        }
    }

    /// <summary>Export audit log entries as CSV. Admin only.</summary>
    [HttpGet("audit/export/csv")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ExportAuditLogCsv(
        [FromQuery] int? tenantId,
        [FromQuery] string? actor,
        [FromQuery] string? action,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 1000)
    {
        try
        {
            if (pageSize > 10000) pageSize = 10000; // Max 10k records for export

            var events = await _auditRepo.GetByTenantAsync(tenantId, actor, action, page, pageSize);

            var csv = new StringBuilder();
            csv.AppendLine("Event ID,Timestamp,Actor UPN,Actor Client,Action,Entity Type,Entity ID,Tenant ID,Metadata");

            foreach (var evt in events)
            {
                csv.AppendLine($"\"{evt.EventId}\",\"{evt.OccurredAt:yyyy-MM-dd HH:mm:ss}\",\"{EscapeCsv(evt.ActorUpn)}\",\"{EscapeCsv(evt.ActorClient)}\",\"{EscapeCsv(evt.Action)}\",\"{EscapeCsv(evt.EntityType)}\",\"{evt.EntityId}\",\"{evt.TenantId}\",\"{EscapeCsv(evt.MetaJson)}\"");
            }

            var bytes = Encoding.UTF8.GetBytes(csv.ToString());
            var fileName = $"audit-logs-{DateTime.UtcNow:yyyyMMdd-HHmmss}.csv";

            return File(bytes, "text/csv", fileName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error exporting audit log as CSV");
            return StatusCode(500, new { error = "Export failed", details = ex.Message });
        }
    }

    /// <summary>Export audit log entries as PDF. Admin only.</summary>
    [HttpGet("audit/export/pdf")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    public async Task<IActionResult> ExportAuditLogPdf(
        [FromQuery] int? tenantId,
        [FromQuery] string? actor,
        [FromQuery] string? action,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 1000)
    {
        try
        {
            if (pageSize > 10000) pageSize = 10000; // Max 10k records for export

            var events = await _auditRepo.GetByTenantAsync(tenantId, actor, action, page, pageSize);

            // Generate simple HTML for PDF conversion
            var html = new StringBuilder();
            html.AppendLine("<!DOCTYPE html><html><head>");
            html.AppendLine("<meta charset='utf-8'>");
            html.AppendLine("<style>");
            html.AppendLine("body { font-family: Arial, sans-serif; font-size: 10px; }");
            html.AppendLine("h1 { font-size: 18px; margin-bottom: 10px; }");
            html.AppendLine("table { width: 100%; border-collapse: collapse; margin-top: 10px; }");
            html.AppendLine("th, td { border: 1px solid #ddd; padding: 6px; text-align: left; }");
            html.AppendLine("th { background-color: #f2f2f2; font-weight: bold; }");
            html.AppendLine("tr:nth-child(even) { background-color: #f9f9f9; }");
            html.AppendLine(".meta { font-size: 9px; color: #666; margin-bottom: 15px; }");
            html.AppendLine("</style>");
            html.AppendLine("</head><body>");
            html.AppendLine("<h1>VERACISM Audit Log Report</h1>");
            html.AppendLine($"<div class='meta'>Generated: {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss} UTC | Records: {events.Count}</div>");
            html.AppendLine("<table>");
            html.AppendLine("<tr><th>Timestamp</th><th>Actor</th><th>Action</th><th>Entity Type</th><th>Entity ID</th><th>Tenant ID</th></tr>");

            foreach (var evt in events)
            {
                html.AppendLine($"<tr>");
                html.AppendLine($"<td>{evt.OccurredAt:yyyy-MM-dd HH:mm:ss}</td>");
                html.AppendLine($"<td>{System.Net.WebUtility.HtmlEncode(evt.ActorUpn ?? "")}<br/><small>{System.Net.WebUtility.HtmlEncode(evt.ActorClient ?? "")}</small></td>");
                html.AppendLine($"<td>{System.Net.WebUtility.HtmlEncode(evt.Action ?? "")}</td>");
                html.AppendLine($"<td>{System.Net.WebUtility.HtmlEncode(evt.EntityType ?? "")}</td>");
                html.AppendLine($"<td>{evt.EntityId}</td>");
                html.AppendLine($"<td>{evt.TenantId}</td>");
                html.AppendLine($"</tr>");
            }

            html.AppendLine("</table>");
            html.AppendLine("</body></html>");

            var bytes = Encoding.UTF8.GetBytes(html.ToString());
            var fileName = $"audit-logs-{DateTime.UtcNow:yyyyMMdd-HHmmss}.html";

            // Return as HTML (browser can print to PDF or we can use a PDF library)
            return File(bytes, "text/html", fileName);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error exporting audit log as PDF");
            return StatusCode(500, new { error = "Export failed", details = ex.Message });
        }
    }

    private static string EscapeCsv(string? value)
    {
        if (string.IsNullOrEmpty(value)) return "";
        return value.Replace("\"", "\"\"");
    }
}
