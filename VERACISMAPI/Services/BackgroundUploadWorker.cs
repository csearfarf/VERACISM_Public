using Microsoft.Extensions.Hosting;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public class BackgroundUploadWorker : BackgroundService
{
    private readonly IServiceProvider _sp;
    private readonly ILogger<BackgroundUploadWorker> _logger;
    private readonly IBackgroundUploadQueue _queue;

    public BackgroundUploadWorker(IServiceProvider sp, IBackgroundUploadQueue queue, ILogger<BackgroundUploadWorker> logger)
    {
        _sp = sp;
        _queue = queue;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        _logger.LogInformation("BackgroundUploadWorker started");
        while (!stoppingToken.IsCancellationRequested)
        {
            BackgroundUploadJob? job = null;
            try
            {
                job = await _queue.DequeueAsync(stoppingToken);
                if (job == null) continue;

                _logger.LogInformation("Processing upload job: ReportId={ReportId}, File={File}", job.ReportId, job.FileName);

                using var scope = _sp.CreateScope();
                var lighthouse = scope.ServiceProvider.GetRequiredService<ILighthouseStorageService>();
                var reportRepo = scope.ServiceProvider.GetRequiredService<IReportRepository>();
                var auditRepo = scope.ServiceProvider.GetRequiredService<IAuditRepository>();

                try
                {
                    using var fs = System.IO.File.OpenRead(job.TempPath);
                    var t0 = DateTime.UtcNow;
                    var resp = await lighthouse.UploadFileAsync(fs, job.FileName, stoppingToken);
                    var cid = resp.Hash;
                    await reportRepo.UpdateCidAsync(job.ReportId, cid);
                    _logger.LogInformation("Background upload finished: ReportId={ReportId}, CID={CID} in {ElapsedMs}ms", job.ReportId, cid, (DateTime.UtcNow - t0).TotalMilliseconds);

                    // Fire audit (best-effort)
                    _ = auditRepo.LogAsync(new CreateAuditEventRequest
                    {
                        TenantId = job.TenantId,
                        ActorUpn = job.ActorUpn,
                        Action = "document.uploaded.background",
                        EntityType = "Report",
                        EntityId = job.ReportId,
                        MetaJson = System.Text.Json.JsonSerializer.Serialize(new { file = job.FileName, cid })
                    });
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Background upload failed for ReportId={ReportId}, File={File}", job.ReportId, job.FileName);
                }
                finally
                {
                    try { if (System.IO.File.Exists(job.TempPath)) System.IO.File.Delete(job.TempPath); } catch { }
                }
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error in BackgroundUploadWorker while processing job {Job}", job?.ReportId);
            }
        }
        _logger.LogInformation("BackgroundUploadWorker stopping");
    }
}
