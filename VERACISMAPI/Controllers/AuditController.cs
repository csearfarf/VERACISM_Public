using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Services;
using System.Text;
using System.Globalization;
using iText.Kernel.Pdf;
using iText.Layout;
using iText.Layout.Element;
using iText.Layout.Properties;
using iText.Kernel.Colors;
using iText.Kernel.Font;
using iText.IO.Font.Constants;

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

            using var ms = new MemoryStream();
            using (var writer = new PdfWriter(ms))
            using (var pdfDoc = new PdfDocument(writer))
            using (var document = new Document(pdfDoc, iText.Kernel.Geom.PageSize.A4.Rotate()))
            {
                document.SetMargins(30, 30, 30, 30);

                var boldFont = PdfFontFactory.CreateFont(StandardFonts.HELVETICA_BOLD);
                var normalFont = PdfFontFactory.CreateFont(StandardFonts.HELVETICA);

                // Title
                document.Add(new Paragraph("VERACISM Audit Log Report")
                    .SetFont(boldFont)
                    .SetFontSize(16)
                    .SetMarginBottom(4));

                // Metadata line
                document.Add(new Paragraph($"Generated: {DateTime.UtcNow:yyyy-MM-dd HH:mm:ss} UTC  |  Records: {events.Count}")
                    .SetFont(normalFont)
                    .SetFontSize(8)
                    .SetFontColor(ColorConstants.GRAY)
                    .SetMarginBottom(12));

                // Table
                var table = new Table(UnitValue.CreatePercentArray(new float[] { 15, 20, 15, 15, 10, 10 }))
                    .UseAllAvailableWidth();

                // Header row
                var headerBg = new DeviceRgb(41, 50, 65); // dark blue-grey
                string[] headers = { "Timestamp", "Actor", "Action", "Entity Type", "Entity ID", "Tenant ID" };
                foreach (var h in headers)
                {
                    table.AddHeaderCell(new Cell()
                        .Add(new Paragraph(h).SetFont(boldFont).SetFontSize(8).SetFontColor(ColorConstants.WHITE))
                        .SetBackgroundColor(headerBg)
                        .SetPadding(5));
                }

                // Data rows
                var altBg = new DeviceRgb(245, 245, 245);
                int rowIndex = 0;
                foreach (var evt in events)
                {
                    var bg = rowIndex % 2 == 1 ? altBg : null;

                    void AddCell(string text)
                    {
                        var cell = new Cell()
                            .Add(new Paragraph(text ?? "").SetFont(normalFont).SetFontSize(7))
                            .SetPadding(4);
                        if (bg != null) cell.SetBackgroundColor(bg);
                        table.AddCell(cell);
                    }

                    AddCell(evt.OccurredAt.ToString("yyyy-MM-dd HH:mm:ss"));
                    // Actor cell: UPN + optional client on second line
                    var actorText = evt.ActorUpn ?? "";
                    if (!string.IsNullOrEmpty(evt.ActorClient))
                        actorText += $"\n{evt.ActorClient}";
                    AddCell(actorText);
                    AddCell(evt.Action ?? "");
                    AddCell(evt.EntityType ?? "");
                    AddCell(evt.EntityId.ToString());
                    AddCell(evt.TenantId.ToString());

                    rowIndex++;
                }

                document.Add(table);
            }

            var pdfBytes = ms.ToArray();
            var fileName = $"audit-logs-{DateTime.UtcNow:yyyyMMdd-HHmmss}.pdf";

            return File(pdfBytes, "application/pdf", fileName);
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
