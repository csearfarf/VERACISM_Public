using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Cryptography;
using System.Text.Json;
using VERACISMAPI.Helpers;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

namespace VERACISMAPI.Controllers
{
  [ApiController]
  [Route("api/[controller]")]
  public sealed class ScanController : ControllerBase
  {
    private readonly ClamConfig _cfg;
    private readonly ILogger<ScanController> _log;
    private readonly IPdfAnalyzerService _pdfAnalyzer;
    private readonly IYaraService _yaraService;
    private readonly IStudentRepository _studentRepo;
    private readonly IReportRepository _reportRepo;
    private readonly IScanResultRepository _scanResultRepo;
    private readonly ILighthouseStorageService _lighthouseStorage;
    private readonly IUserRepository _userRepo;
    private readonly IAuditRepository _auditRepo;

    public ScanController(
      ClamConfig cfg,
      ILogger<ScanController> log,
      IPdfAnalyzerService pdfAnalyzer,
      IYaraService yaraService,
      IStudentRepository studentRepo,
      IReportRepository reportRepo,
      IScanResultRepository scanResultRepo,
      ILighthouseStorageService lighthouseStorage,
      IUserRepository userRepo,
      IAuditRepository auditRepo)
    {
      _cfg = cfg;
      _log = log;
      _pdfAnalyzer = pdfAnalyzer;
      _yaraService = yaraService;
      _studentRepo = studentRepo;
      _reportRepo = reportRepo;
      _scanResultRepo = scanResultRepo;
      _lighthouseStorage = lighthouseStorage;
      _userRepo = userRepo;
      _auditRepo = auditRepo;
    }


    /// <summary>Simple health check. Verifies clamd responds to PING. Returns current user identity.</summary>
    [HttpGet("health")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status403Forbidden)]
    [Authorize(Policy = "AdminOrTenant")]
    public async Task<IActionResult> Health(CancellationToken ct)
    {
      var isUp = await ClamClient.PingAsync(_cfg, ct);

      // Get current user identity information
      var userId = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
      var email = User.FindFirst("email")?.Value;
      var name = User.FindFirst("name")?.Value;
      var roles = User.FindAll("https://veracism.com/roles").Select(c => c.Value).ToList();

      return isUp
          ? Ok(new
          {
            clamd = "up",
            user = new
            {
              userId,
              email,
              name,
              roles,
              claims = User.Claims.Select(c => new { c.Type, c.Value }).ToList()
            }
          })
          : Problem("clamd ping failed");
    }

    // ── NEW: GET /api/scan/file-upload-config ─────────────────────────
    /// <summary>
    /// Returns YARA and ClamAV service status plus file upload limits.
    /// Used by the tenant file-upload page on load.
    /// Restricted to tenant and app_integrator roles (via AdminOrTenant policy).
    /// </summary>
    [HttpGet("file-upload-config")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [Authorize(Policy = "AdminOrTenant")]
    public async Task<IActionResult> GetFileUploadConfig(CancellationToken ct)
    {
      // ── ClamAV status ──
      bool clamavOnline;
      try
      {
        clamavOnline = await ClamClient.PingAsync(_cfg, ct);
      }
      catch
      {
        clamavOnline = false;
      }

      // ── YARA status ──
      var yaraExePath = HttpContext.RequestServices
          .GetRequiredService<IConfiguration>()["Yara:ExePath"] ?? "";
      var yaraRulesDir = HttpContext.RequestServices
          .GetRequiredService<IConfiguration>()["Yara:RulesDir"] ?? "";

      bool yaraAvailable = System.IO.File.Exists(yaraExePath);
      int enabledRulesCount = 0;

      if (Directory.Exists(yaraRulesDir))
      {
        enabledRulesCount = Directory.GetFiles(yaraRulesDir, "*.yar")
            .Count(f => !f.EndsWith(".disabled", StringComparison.OrdinalIgnoreCase));
      }

      // YARA is "active" when the binary exists AND there is at least one enabled rule
      bool yaraActive = yaraAvailable && enabledRulesCount > 0;

      return Ok(new
      {
        yara = new
        {
          active = yaraActive,
          enabledRulesCount
        },
        clamav = new
        {
          active = clamavOnline
        },
        fileLimits = new
        {
          maxFileSizeBytes = _cfg.MaxFileBytes,
          maxFileSizeMB = _cfg.MaxFileBytes / (1024 * 1024)
        }
      });
    }

    /// <summary>Scan uploaded files using ClamAV + YARA + PDF phishing analysis. Stores results in Lighthouse and database.</summary>
    /// <param name="files">Upload using multipart/form-data. Default key is FILES.</param>
    /// <param name="studentNumber">Student number (optional)</param>
    [HttpPost("scan-upload")]
    // Allow larger multipart uploads (200 MB)
    [RequestSizeLimit(209_715_200)]
    [RequestFormLimits(MultipartBodyLengthLimit = 209_715_200)]
    [Authorize(Policy = "AdminOrTenant")]
    public async Task<IActionResult> Scan(
      [FromForm(Name = "FILES")] List<IFormFile> files,
      [FromForm] string? studentNumber,
      [FromForm] long? parentReportId,
      [FromForm] string? documentLabel,
      CancellationToken ct)
    {
      if (files is null || files.Count == 0)
        return BadRequest(new { error = "no files" });

      // Get Auth0 user ID from access token (sub claim)
      var auth0UserId = User.FindFirst("sub")?.Value
        ?? User.FindFirst("https://veracism.com/user_id")?.Value
        ?? User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;

      if (string.IsNullOrEmpty(auth0UserId))
      {
        _log.LogError("No Auth0 user ID found in token");
        return Unauthorized(new { error = "Invalid token", message = "User ID not found in authentication token" });
      }

      // Get the user from database using Auth0UserId
      var user = await _userRepo.GetByAuth0UserIdAsync(auth0UserId);
      if (user == null)
      {
        // Try by email as fallback
        var email = User.FindFirst("https://veracism.com/email")?.Value
          ?? User.FindFirst("email")?.Value;

        if (!string.IsNullOrEmpty(email))
        {
          user = await _userRepo.GetByEmailAsync(email);
        }

        if (user == null)
        {
          _log.LogError("User not found in database: Auth0UserId={Auth0UserId}", auth0UserId);
          return NotFound(new { error = "User not found in database" });
        }
      }

      // Get tenantId from the user record
      if (user.TenantId == null)
      {
        _log.LogError("User does not have a tenant assigned: UserId={UserId}, TenantId=null", user.Id);
        return BadRequest(new { error = "User is not assigned to a tenant", message = "Please contact administrator to assign you to a tenant" });
      }

      var tenantId = user.TenantId.Value;
      var currentUserId = user.Id;

      _log.LogInformation("Scan initiated by user: {UserId}, TenantId: {TenantId}",
        currentUserId, tenantId);

      // Lookup student if student number is provided
      Student? student = null;
      if (!string.IsNullOrWhiteSpace(studentNumber))
      {
        student = await _studentRepo.GetByStudentNumberAsync(tenantId, studentNumber);
        if (student == null)
        {
          _log.LogWarning("Student not found: TenantId={TenantId}, StudentNumber={StudentNumber}", tenantId, LogSanitizer.Sanitize(studentNumber));
          return BadRequest(new { error = "student_not_found", studentNumber });
        }
        _log.LogInformation("Student found: {StudentId} - {FullName}", student.StudentId, student.FullName);
      }

      // Resolve versioning: if parentReportId provided, validate and find root
      long? resolvedParentId = null;
      string? resolvedDocumentLabel = documentLabel;

      if (parentReportId.HasValue)
      {
        var parentReport = await _reportRepo.GetByIdAsync(parentReportId.Value);
        if (parentReport == null)
          return BadRequest(new { error = "parent_report_not_found", parentReportId });
        if (parentReport.TenantId != tenantId)
          return BadRequest(new { error = "parent_report_tenant_mismatch" });

        // Star pattern: always point to root (resolve one level if needed)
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

          if (f.Length == 0 || f.Length > _cfg.MaxFileBytes)
          {
            results.Add(new { file = f.FileName, ok = false, reason = "invalid_size" });
            continue;
          }

          // Save file temporarily for all scans (stream directly to disk to avoid double-buffering)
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
              _log.LogWarning("Blocked path traversal attempt in temp file path: {Path}", resolvedTempPath);
              return BadRequest(new { error = "Invalid file name." });
          }
          tempFiles.Add(resolvedTempPath);

          // Stream upload to temp file
          var tSaveStart = DateTime.UtcNow;
          using (var targetFs = System.IO.File.Create(resolvedTempPath))
          using (var src = f.OpenReadStream())
          {
            await src.CopyToAsync(targetFs, ct);
            await targetFs.FlushAsync(ct);
          }
          _log.LogInformation("Saved upload to temp file in {ElapsedMs}ms", (DateTime.UtcNow - tSaveStart).TotalMilliseconds);

          // Calculate SHA256 hash from file stream
          var tHashStart = DateTime.UtcNow;
          byte[] sha256Hash;
          using (var sha256 = SHA256.Create())
          using (var fsForHash = System.IO.File.OpenRead(resolvedTempPath))
          {
            sha256Hash = sha256.ComputeHash(fsForHash);
          }
          _log.LogInformation("Computed SHA256 for {FileName} in {ElapsedMs}ms", LogSanitizer.Sanitize(safeFileName), (DateTime.UtcNow - tHashStart).TotalMilliseconds);

          // Step 1: ClamAV scan (all files) - use file stream
          var tClamStart = DateTime.UtcNow;
          using var clamStream = System.IO.File.OpenRead(resolvedTempPath);
          var clamResult = await ClamClient.ScanPathAsync(clamStream, f.FileName, _cfg, ct);
          _log.LogInformation("ClamAV scan for {FileName} completed in {ElapsedMs}ms (infected={Infected})", LogSanitizer.Sanitize(safeFileName), (DateTime.UtcNow - tClamStart).TotalMilliseconds, clamResult.Infected);
          _log.LogInformation("ClamAV scan complete: {FileName}, Infected: {Infected}", LogSanitizer.Sanitize(safeFileName), clamResult.Infected);

          // Step 2: YARA scan (all files)
          YaraScanResult? yaraResult = null;
          try
          {
            _log.LogInformation("Running YARA scan: {FileName}", LogSanitizer.Sanitize(safeFileName));
            yaraResult = await _yaraService.ScanFileAsync(resolvedTempPath, ct);
            _log.LogInformation("YARA scan complete: {FileName}, Matches: {MatchCount}",
              LogSanitizer.Sanitize(safeFileName), yaraResult.Matches.Count);
          }
          catch (Exception ex)
          {
            _log.LogError(ex, "Error during YARA scan: {FileName}", LogSanitizer.Sanitize(safeFileName));
            // Continue even if YARA scan fails
          }

          // Step 3: PDF phishing analysis (only for PDF files)
          PdfAnalysisResult? pdfAnalysis = null;
          if (Path.GetExtension(f.FileName).Equals(".pdf", StringComparison.OrdinalIgnoreCase))
          {
            try
            {
              _log.LogInformation("Analyzing PDF for phishing: {FileName}", LogSanitizer.Sanitize(safeFileName));
              pdfAnalysis = await _pdfAnalyzer.AnalyzePdfAsync(resolvedTempPath);
              _log.LogInformation("PDF analysis complete: {FileName}, RiskScore: {RiskScore}",
                LogSanitizer.Sanitize(safeFileName), pdfAnalysis.RiskScore);
            }
            catch (Exception ex)
            {
              _log.LogError(ex, "Error analyzing PDF: {FileName}", LogSanitizer.Sanitize(safeFileName));
              // Continue even if PDF analysis fails
            }
          }

          // Determine threat level
          var threatLevel = DetermineThreatLevel(clamResult.Infected, yaraResult, pdfAnalysis);

          // Step 4: Create Report record in database
          var mimeType = f.ContentType ?? "application/octet-stream";

          // Compute next version number for this file (inside loop so batch uploads get sequential versions)
          int nextVersionNumber = 1;
          if (resolvedParentId.HasValue)
            nextVersionNumber = await _reportRepo.GetNextVersionNumberAsync(resolvedParentId.Value);

          var createReportRequest = new CreateReportRequest
          {
            TenantId = tenantId,
            StudentId = student?.StudentId,
            SourceSystem = "VERACISM_SCAN",
            Filename = f.FileName,
            MimeType = mimeType,
            ByteSize = f.Length,
            Sha256 = sha256Hash,
            Status = 1, // Processing
            CreatedBy = currentUserId,
            ParentReportId = resolvedParentId,
            VersionNumber = nextVersionNumber,
            DocumentLabel = resolvedDocumentLabel
          };

          var report = await _reportRepo.CreateAsync(createReportRequest);
          _log.LogInformation("Report created: ReportId={ReportId}, FileName={FileName}", report.ReportId, LogSanitizer.Sanitize(safeFileName));

          // Step 5: Store scan results in ScanResult table
          // ClamAV result
          await _scanResultRepo.CreateAsync(new CreateScanResultRequest
          {
            ReportId = report.ReportId,
            Engine = "clamav",
            Result = clamResult.Infected ? "infected" : "clean",
            RuleName = clamResult.Signature,
            Details = clamResult.Raw
          });

          // YARA results
          if (yaraResult != null)
          {
            var yaraResultType = yaraResult.IsMatch ? "suspicious" : "clean";
            var yaraDetails = JsonSerializer.Serialize(new
            {
              matches = yaraResult.Matches.Select(m => new
              {
                m.RuleName,
                m.Severity,
                m.Category,
                m.Description
              }).ToList(),
              rawOutput = yaraResult.RawOutput
            });

            await _scanResultRepo.CreateAsync(new CreateScanResultRequest
            {
              ReportId = report.ReportId,
              Engine = "yara",
              Result = yaraResultType,
              RuleName = yaraResult.Matches.FirstOrDefault()?.RuleName,
              Details = yaraDetails
            });
          }

          // PDF Analysis results
          if (pdfAnalysis != null)
          {
            var pdfResultType = pdfAnalysis.IsSuspicious ? "suspicious" : "clean";
            var pdfDetails = JsonSerializer.Serialize(new
            {
              pdfAnalysis.RiskScore,
              pdfAnalysis.SuspiciousIndicators,
              pdfAnalysis.ExtractedUrls,
              pdfAnalysis.SuspiciousKeywords
            });

            await _scanResultRepo.CreateAsync(new CreateScanResultRequest
            {
              ReportId = report.ReportId,
              Engine = "pdf_analyzer",
              Result = pdfResultType,
              Details = pdfDetails
            });
          }

          // Step 6: Upload to Lighthouse encrypted storage only if SAFE or LOW with no YARA matches
          string? lighthouseCid = null;
          if ((threatLevel == "SAFE" || threatLevel == "LOW") && yaraResult?.IsMatch != true)
          {
            try
            {
              _log.LogInformation("Uploading encrypted to Lighthouse: {FileName}", LogSanitizer.Sanitize(safeFileName));

              // If the client requested background upload, enqueue and return (report finalized now)
              var backgroundFlag = false;
              if (Request?.Form != null && Request.Form.ContainsKey("background"))
              {
                var v = Request.Form["background"].FirstOrDefault();
                backgroundFlag = string.Equals(v, "true", StringComparison.OrdinalIgnoreCase) || v == "1";
              }

              if (backgroundFlag)
              {
                // Enqueue background upload job
                try
                {
                  var uploadJob = new Services.BackgroundUploadJob
                  {
                    TempPath = tempPath,
                    FileName = f.FileName,
                    ReportId = report.ReportId,
                    TenantId = tenantId,
                    ActorUpn = user.Email ?? auth0UserId
                  };
                  var queue = HttpContext.RequestServices.GetRequiredService<Services.IBackgroundUploadQueue>();
                  queue.Enqueue(uploadJob);
                  _log.LogInformation("Enqueued background upload job for ReportId={ReportId}, File={FileName}", report.ReportId, LogSanitizer.Sanitize(safeFileName));
                  // Prevent the controller-finally cleanup from deleting the temp file
                  try { tempFiles.Remove(resolvedTempPath); } catch { }
                }
                catch (Exception qEx)
                {
                  _log.LogError(qEx, "Failed to enqueue background upload job for {FileName}", LogSanitizer.Sanitize(safeFileName));
                }
              }
              else
              {
                var tUploadStart = DateTime.UtcNow;
                using var uploadStream = System.IO.File.OpenRead(resolvedTempPath);
                var uploadResponse = await _lighthouseStorage.UploadFileAsync(uploadStream, f.FileName, ct);
                lighthouseCid = uploadResponse.Hash;

                await _reportRepo.UpdateCidAsync(report.ReportId, lighthouseCid);
                _log.LogInformation("File uploaded to Lighthouse (encrypted): {FileName}, CID: {CID} in {ElapsedMs}ms", LogSanitizer.Sanitize(safeFileName), lighthouseCid, (DateTime.UtcNow - tUploadStart).TotalMilliseconds);
              }
            }
            catch (Exception ex)
            {
              _log.LogError(ex, "Error uploading to encrypted Lighthouse: {FileName}", LogSanitizer.Sanitize(safeFileName));
              // Continue even if upload fails
            }
          }
          else
          {
            _log.LogWarning("File not uploaded to Lighthouse: {FileName}, ThreatLevel: {ThreatLevel}, YaraMatch: {YaraMatch}",
              LogSanitizer.Sanitize(safeFileName), threatLevel, yaraResult?.IsMatch == true);
          }

          // Step 7: Finalize the report
          await _reportRepo.FinalizeAsync(report.ReportId);

          // Fire-and-forget audit event
          _ = _auditRepo.LogAsync(new CreateAuditEventRequest
          {
            TenantId = tenantId,
            ActorUpn = user.Email ?? auth0UserId,
            Action = "document.uploaded",
            EntityType = "Report",
            EntityId = report.ReportId,
            MetaJson = JsonSerializer.Serialize(new
            {
              filename = f.FileName,
              threatLevel,
              cid = lighthouseCid
            })
          });

          // Build result
          var result = new
          {
            file = f.FileName,
            reportId = report.ReportId,
            tenantId = tenantId,
            studentId = student?.StudentId,
            studentName = student?.FullName,
            clamav = new
            {
              infected = clamResult.Infected,
              signature = clamResult.Signature,
              raw = clamResult.Raw
            },
            yara = yaraResult != null ? new
            {
              isMatch = yaraResult.IsMatch,
              matches = yaraResult.Matches.Select(m => new
              {
                ruleName = m.RuleName,
                severity = m.Severity,
                category = m.Category,
                description = m.Description
              }).ToList()
            } : null,
            pdfAnalysis = pdfAnalysis != null ? new
            {
              isSuspicious = pdfAnalysis.IsSuspicious,
              riskScore = pdfAnalysis.RiskScore,
              suspiciousIndicators = pdfAnalysis.SuspiciousIndicators,
              extractedUrls = pdfAnalysis.ExtractedUrls,
              suspiciousKeywords = pdfAnalysis.SuspiciousKeywords
            } : null,
            threatLevel,
            lighthouse = new
            {
              uploaded = lighthouseCid != null,
              cid = lighthouseCid
            },
            sha256 = Convert.ToHexString(sha256Hash)
          };

          results.Add(result);
        }

        return Ok(new { requestId = Guid.NewGuid().ToString("n"), tenantId, results });
      }
      finally
      {
        // Cleanup temp files
        foreach (var tempFile in tempFiles)
        {
          try
          {
            if (System.IO.File.Exists(tempFile))
              System.IO.File.Delete(tempFile);
          }
          catch (Exception ex)
          {
            _log.LogWarning(ex, "Failed to delete temp file: {TempFile}", tempFile);
          }
        }
      }
    }

    /// <summary>Determine overall threat level based on ClamAV, YARA, and PDF analysis</summary>
    private string DetermineThreatLevel(bool clamInfected, YaraScanResult? yaraResult, PdfAnalysisResult? pdfAnalysis)
    {
      // CRITICAL: Known malware detected by ClamAV
      if (clamInfected)
        return "CRITICAL";

      // CRITICAL: YARA detected shellcode or critical exploit patterns
      if (yaraResult?.Matches.Any(m => m.Severity == "CRITICAL") == true)
        return "CRITICAL";

      // HIGH: YARA detected high-severity threats OR high PDF risk score
      if (yaraResult?.Matches.Any(m => m.Severity == "HIGH") == true || pdfAnalysis?.RiskScore >= 75)
        return "HIGH";

      // MEDIUM: YARA detected medium threats OR medium PDF risk score
      if (yaraResult?.Matches.Any(m => m.Severity == "MEDIUM") == true || pdfAnalysis?.RiskScore >= 50)
        return "MEDIUM";

      // LOW: Any YARA match not already classified above (unknown/custom severity), or moderate PDF risk
      if (yaraResult?.IsMatch == true)
        return "LOW";

      if (pdfAnalysis?.RiskScore >= 30)
        return "LOW";

      // SAFE: No threats detected
      return "SAFE";
    }
  }
}
