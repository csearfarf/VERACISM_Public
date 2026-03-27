using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Cryptography;
using System.Text.Json;
using VERACISMAPI.Helpers;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers;

/// <summary>
/// External API v1 — authenticated via X-API-Key header.
/// Endpoints documented at /docs in the frontend.
/// </summary>
[ApiController]
[Route("api/v1")]
[Authorize(Policy = "ApiKeyOnly")]
public class V1Controller : ControllerBase
{
    private readonly IReportRepository _reportRepo;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly LighthouseConfig _lighthouseConfig;
    private readonly ILogger<V1Controller> _logger;
    private readonly ClamConfig _clamConfig;
    private readonly IPdfAnalyzerService _pdfAnalyzer;
    private readonly IYaraService _yaraService;
    private readonly IStudentRepository _studentRepo;
    private readonly IScanResultRepository _scanResultRepo;
    private readonly ILighthouseStorageService _lighthouseStorage;
    private readonly IAuditRepository _auditRepo;

    public V1Controller(
        IReportRepository reportRepo,
        IHttpClientFactory httpClientFactory,
        LighthouseConfig lighthouseConfig,
        ILogger<V1Controller> logger,
        ClamConfig clamConfig,
        IPdfAnalyzerService pdfAnalyzer,
        IYaraService yaraService,
        IStudentRepository studentRepo,
        IScanResultRepository scanResultRepo,
        ILighthouseStorageService lighthouseStorage,
        IAuditRepository auditRepo)
    {
        _reportRepo = reportRepo;
        _httpClientFactory = httpClientFactory;
        _lighthouseConfig = lighthouseConfig;
        _logger = logger;
        _clamConfig = clamConfig;
        _pdfAnalyzer = pdfAnalyzer;
        _yaraService = yaraService;
        _studentRepo = studentRepo;
        _scanResultRepo = scanResultRepo;
        _lighthouseStorage = lighthouseStorage;
        _auditRepo = auditRepo;
    }

    private int CallerTenantId =>
        int.TryParse(User.FindFirst("tenant_id")?.Value, out var id) ? id : 0;

    private bool HasScope(string scope) =>
        User.HasClaim("scope", scope);

    /// <summary>Get scan report by CID. Requires read:reports scope.</summary>
    [HttpGet("reports/{cid}")]
    public async Task<IActionResult> GetReportByCid(string cid)
    {
        if (!HasScope("read:reports"))
            return Forbid();

        try
        {
            var report = await _reportRepo.GetByCidAsync(cid);
            if (report == null || report.TenantId != CallerTenantId)
                return NotFound(new { error = "Report not found" });

            // Get the full report with scan results to include threat level
            var fullReport = await _reportRepo.GetReportWithScanResultsAsync(report.ReportId);

            return Ok(new
            {
                cid = report.Cid,
                sha256 = Convert.ToHexString(report.Sha256).ToLowerInvariant(),
                filename = report.Filename,
                size = report.ByteSize,
                mimeType = report.MimeType,
                threatLevel = fullReport?.ThreatLevel ?? "UNKNOWN",
                status = report.Status == 2 ? "complete" : "processing",
                uploadedAt = report.CreatedAt,
                verificationUrl = $"/verify/{report.Cid}"
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "V1 GetReportByCid error for CID {Cid}", LogSanitizer.Sanitize(cid));
            return StatusCode(500, new { error = "Internal server error" });
        }
    }

    /// <summary>Verify a document by CID. Returns verification status.</summary>
    [HttpGet("verify")]
    [AllowAnonymous]
    public async Task<IActionResult> Verify([FromQuery] string cid)
    {
        if (string.IsNullOrWhiteSpace(cid))
            return BadRequest(new { error = "cid query parameter is required" });

        try
        {
            var report = await _reportRepo.GetByCidAsync(cid);
            if (report == null)
                return Ok(new { verified = false, cid, message = "No record found for this CID" });

            var fullReport = await _reportRepo.GetReportWithScanResultsAsync(report.ReportId);

            return Ok(new
            {
                verified = report.Status == 2,
                cid = report.Cid,
                sha256 = Convert.ToHexString(report.Sha256).ToLowerInvariant(),
                threatLevel = fullReport?.ThreatLevel ?? "UNKNOWN",
                uploadedAt = report.CreatedAt
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "V1 Verify error for CID {Cid}", LogSanitizer.Sanitize(cid));
            return StatusCode(500, new { error = "Internal server error" });
        }
    }

    /// <summary>Download a document by CID via Lighthouse proxy. Requires read:reports scope.</summary>
    [HttpGet("reports/{cid}/download")]
    public async Task<IActionResult> DownloadByCid(string cid)
    {
        if (!HasScope("read:reports"))
            return Forbid();

        try
        {
            var report = await _reportRepo.GetByCidAsync(cid);
            if (report == null || report.TenantId != CallerTenantId)
                return NotFound(new { error = "Report not found" });

            var url = $"{_lighthouseConfig.ServiceUrl}/download-encrypted/{cid}";
            if (!string.IsNullOrWhiteSpace(report.Filename))
                url += $"?filename={Uri.EscapeDataString(report.Filename)}";

            var httpClient = _httpClientFactory.CreateClient();
            httpClient.Timeout = TimeSpan.FromMinutes(5);
            if (!string.IsNullOrEmpty(_lighthouseConfig.InternalApiKey))
                httpClient.DefaultRequestHeaders.Add("x-api-key", _lighthouseConfig.InternalApiKey);

            var response = await httpClient.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                var errorContent = await response.Content.ReadAsStringAsync();
                _logger.LogError("Lighthouse download failed for CID {Cid}: {StatusCode} - {Error}",
                    LogSanitizer.Sanitize(cid), response.StatusCode, errorContent);
                return StatusCode(502, new { error = "Failed to retrieve file from storage" });
            }

            var fileContent = await response.Content.ReadAsByteArrayAsync();
            var contentType = response.Content.Headers.ContentType?.MediaType ?? "application/octet-stream";
            var downloadFilename = report.Filename ?? $"{cid}.bin";

            return File(fileContent, contentType, downloadFilename);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "V1 DownloadByCid error for CID {Cid}", LogSanitizer.Sanitize(cid));
            return StatusCode(500, new { error = "Failed to retrieve file" });
        }
    }

    /// <summary>Scan and store uploaded documents. Requires write:reports scope.</summary>
    [HttpPost("scan-upload")]
    [RequestSizeLimit(209_715_200)]
    [RequestFormLimits(MultipartBodyLengthLimit = 209_715_200)]
    public async Task<IActionResult> ScanUpload(
        [FromForm(Name = "FILES")] List<IFormFile> files,
        [FromForm] string? studentNumber,
        [FromForm] long? parentReportId,
        [FromForm] string? documentLabel,
        CancellationToken ct)
    {
        if (!HasScope("write:reports"))
            return Forbid();

        if (files is null || files.Count == 0)
            return BadRequest(new { error = "no files" });

        var tenantId = CallerTenantId;
        if (tenantId == 0)
            return Unauthorized(new { error = "tenant_id not found in API key claims" });

        var actorUpn = User.FindFirst("sub")?.Value ?? "apiclient";

        // Lookup student if provided
        Student? student = null;
        if (!string.IsNullOrWhiteSpace(studentNumber))
        {
            student = await _studentRepo.GetByStudentNumberAsync(tenantId, studentNumber);
            if (student == null)
                return BadRequest(new { error = "student_not_found", studentNumber });
        }

        // Resolve versioning parent (validate tenant ownership, resolve to root)
        long? resolvedParentId = null;
        string? resolvedDocumentLabel = documentLabel;

        if (parentReportId.HasValue)
        {
            var parentReport = await _reportRepo.GetByIdAsync(parentReportId.Value);
            if (parentReport == null)
                return BadRequest(new { error = "parent_report_not_found", parentReportId });
            if (parentReport.TenantId != tenantId)
                return Forbid();  // API key cannot version another tenant's report

            // Star pattern: always point to root
            resolvedParentId = parentReport.ParentReportId ?? parentReport.ReportId;
            resolvedDocumentLabel ??= parentReport.DocumentLabel;
        }

        var results = new List<object>(files.Count);
        var tempFiles = new List<string>();

        try
        {
            foreach (var f in files)
            {
                var (isAllowed, rejectionReason) = FileValidationHelper.ValidateFileType(f.FileName);
                if (!isAllowed)
                {
                    results.Add(new { file = f.FileName, ok = false, reason = rejectionReason });
                    continue;
                }

                if (f.Length == 0 || f.Length > _clamConfig.MaxFileBytes)
                {
                    results.Add(new { file = f.FileName, ok = false, reason = "invalid_size" });
                    continue;
                }

                var safeFileName = Path.GetFileName(f.FileName); // kept for logs/metadata only
                var rawExt = Path.GetExtension(f.FileName);
                var safeExt = rawExt.Length > 1 && rawExt.Length <= 10 &&
                              rawExt.All(c => char.IsLetter(c) || c == '.')
                    ? rawExt.ToLowerInvariant() : "";
                var tempPath = Path.Combine(Path.GetTempPath(), $"{Guid.NewGuid():N}{safeExt}");
                var resolvedTempPath = Path.GetFullPath(tempPath);
                var resolvedTempBase = Path.GetFullPath(Path.GetTempPath());
                if (!resolvedTempPath.StartsWith(resolvedTempBase, StringComparison.OrdinalIgnoreCase))
                {
                    _logger.LogWarning("Blocked path traversal attempt in temp file path: {Path}", resolvedTempPath);
                    return BadRequest(new { error = "Invalid file name." });
                }
                tempFiles.Add(resolvedTempPath);

                using (var targetFs = System.IO.File.Create(resolvedTempPath))
                using (var src = f.OpenReadStream())
                    await src.CopyToAsync(targetFs, ct);

                byte[] sha256Hash;
                using (var sha256 = SHA256.Create())
                using (var fsForHash = System.IO.File.OpenRead(resolvedTempPath))
                    sha256Hash = sha256.ComputeHash(fsForHash);

                // ClamAV scan
                using var clamStream = System.IO.File.OpenRead(resolvedTempPath);
                var clamResult = await ClamClient.ScanPathAsync(clamStream, f.FileName, _clamConfig, ct);

                // YARA scan
                YaraScanResult? yaraResult = null;
                try { yaraResult = await _yaraService.ScanFileAsync(resolvedTempPath, ct); }
                catch (Exception ex) { _logger.LogError(ex, "YARA scan error: {FileName}", LogSanitizer.Sanitize(safeFileName)); }

                // PDF phishing analysis
                PdfAnalysisResult? pdfAnalysis = null;
                if (Path.GetExtension(f.FileName).Equals(".pdf", StringComparison.OrdinalIgnoreCase))
                {
                    try { pdfAnalysis = await _pdfAnalyzer.AnalyzePdfAsync(resolvedTempPath); }
                    catch (Exception ex) { _logger.LogError(ex, "PDF analysis error: {FileName}", LogSanitizer.Sanitize(safeFileName)); }
                }

                var threatLevel = DetermineThreatLevelV1(clamResult.Infected, yaraResult, pdfAnalysis);

                int nextVersionNumber = 1;
                if (resolvedParentId.HasValue)
                    nextVersionNumber = await _reportRepo.GetNextVersionNumberAsync(resolvedParentId.Value);

                var report = await _reportRepo.CreateAsync(new CreateReportRequest
                {
                    TenantId = tenantId,
                    StudentId = student?.StudentId,
                    SourceSystem = "API_V1",
                    Filename = f.FileName,
                    MimeType = f.ContentType ?? "application/octet-stream",
                    ByteSize = f.Length,
                    Sha256 = sha256Hash,
                    Status = 1,
                    CreatedBy = Guid.TryParse(User.FindFirst("user_id")?.Value, out var uid) ? uid : Guid.Empty,
                    ParentReportId = resolvedParentId,
                    VersionNumber = nextVersionNumber,
                    DocumentLabel = resolvedDocumentLabel
                });

                await _scanResultRepo.CreateAsync(new CreateScanResultRequest
                {
                    ReportId = report.ReportId,
                    Engine = "clamav",
                    Result = clamResult.Infected ? "infected" : "clean",
                    RuleName = clamResult.Signature,
                    Details = clamResult.Raw
                });

                if (yaraResult != null)
                {
                    await _scanResultRepo.CreateAsync(new CreateScanResultRequest
                    {
                        ReportId = report.ReportId,
                        Engine = "yara",
                        Result = yaraResult.IsMatch ? "suspicious" : "clean",
                        RuleName = yaraResult.Matches.FirstOrDefault()?.RuleName,
                        Details = JsonSerializer.Serialize(new
                        {
                            matches = yaraResult.Matches.Select(m => new { m.RuleName, m.Severity, m.Category, m.Description }),
                            rawOutput = yaraResult.RawOutput
                        })
                    });
                }

                if (pdfAnalysis != null)
                {
                    await _scanResultRepo.CreateAsync(new CreateScanResultRequest
                    {
                        ReportId = report.ReportId,
                        Engine = "pdf_analyzer",
                        Result = pdfAnalysis.IsSuspicious ? "suspicious" : "clean",
                        Details = JsonSerializer.Serialize(new
                        {
                            pdfAnalysis.RiskScore,
                            pdfAnalysis.SuspiciousIndicators,
                            pdfAnalysis.ExtractedUrls,
                            pdfAnalysis.SuspiciousKeywords
                        })
                    });
                }

                string? lighthouseCid = null;
                if ((threatLevel == "SAFE" || threatLevel == "LOW") && yaraResult?.IsMatch != true)
                {
                    try
                    {
                        using var uploadStream = System.IO.File.OpenRead(resolvedTempPath);
                        var uploadResponse = await _lighthouseStorage.UploadFileAsync(uploadStream, f.FileName, ct);
                        lighthouseCid = uploadResponse.Hash;
                        await _reportRepo.UpdateCidAsync(report.ReportId, lighthouseCid);
                    }
                    catch (Exception ex)
                    {
                        _logger.LogError(ex, "Lighthouse upload error: {FileName}", LogSanitizer.Sanitize(safeFileName));
                    }
                }

                await _reportRepo.FinalizeAsync(report.ReportId);

                _ = _auditRepo.LogAsync(new CreateAuditEventRequest
                {
                    TenantId = tenantId,
                    ActorUpn = actorUpn,
                    Action = "document.uploaded",
                    EntityType = "Report",
                    EntityId = report.ReportId,
                    MetaJson = JsonSerializer.Serialize(new { filename = f.FileName, threatLevel, cid = lighthouseCid, source = "api_v1" })
                });

                results.Add(new
                {
                    file = f.FileName,
                    reportId = report.ReportId,
                    studentId = student?.StudentId,
                    clamav = new { infected = clamResult.Infected, signature = clamResult.Signature },
                    yara = yaraResult != null ? new
                    {
                        isMatch = yaraResult.IsMatch,
                        matches = yaraResult.Matches.Select(m => new { ruleName = m.RuleName, severity = m.Severity, category = m.Category })
                    } : null,
                    pdfAnalysis = pdfAnalysis != null ? new
                    {
                        isSuspicious = pdfAnalysis.IsSuspicious,
                        riskScore = pdfAnalysis.RiskScore
                    } : null,
                    threatLevel,
                    lighthouse = new { uploaded = lighthouseCid != null, cid = lighthouseCid },
                    sha256 = Convert.ToHexString(sha256Hash),
                    verificationUrl = lighthouseCid != null ? $"/verify/{lighthouseCid}" : null,
                    versionNumber = nextVersionNumber,
                    parentReportId = resolvedParentId,
                    documentLabel = resolvedDocumentLabel
                });
            }

            return Ok(new { requestId = Guid.NewGuid().ToString("n"), tenantId, results });
        }
        finally
        {
            foreach (var tempFile in tempFiles)
            {
                try { if (System.IO.File.Exists(tempFile)) System.IO.File.Delete(tempFile); }
                catch (Exception ex) { _logger.LogWarning(ex, "Failed to delete temp file: {TempFile}", tempFile); }
            }
        }
    }

    private static string DetermineThreatLevelV1(bool clamInfected, YaraScanResult? yaraResult, PdfAnalysisResult? pdfAnalysis)
    {
        if (clamInfected) return "CRITICAL";
        if (yaraResult?.Matches.Any(m => m.Severity == "CRITICAL") == true) return "CRITICAL";
        if (yaraResult?.Matches.Any(m => m.Severity == "HIGH") == true || pdfAnalysis?.RiskScore >= 75) return "HIGH";
        if (yaraResult?.Matches.Any(m => m.Severity == "MEDIUM") == true || pdfAnalysis?.RiskScore >= 50) return "MEDIUM";
        if (yaraResult?.IsMatch == true) return "LOW";
        if (pdfAnalysis?.RiskScore >= 30) return "LOW";
        return "SAFE";
    }

    /// <summary>Check IPFS storage status for a CID. Requires read:reports scope.</summary>
    [HttpGet("storage/{cid}/status")]
    public async Task<IActionResult> StorageStatus(string cid)
    {
        if (!HasScope("read:reports"))
            return Forbid();

        try
        {
            var report = await _reportRepo.GetByCidAsync(cid);
            if (report == null || report.TenantId != CallerTenantId)
                return NotFound(new { error = "Report not found" });

            return Ok(new
            {
                cid,
                status = report.Status == 2 ? "pinned" : "processing",
                accessible = report.Status == 2,
                size = report.ByteSize,
                pinnedAt = report.FinalizedAt ?? report.CreatedAt
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "V1 StorageStatus error for CID {Cid}", LogSanitizer.Sanitize(cid));
            return StatusCode(500, new { error = "Internal server error" });
        }
    }
}
