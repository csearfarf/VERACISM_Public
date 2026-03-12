using System.Collections.Concurrent;
using System.Threading;

namespace VERACISMAPI.Services;

public class BackgroundUploadJob
{
    public string TempPath { get; set; } = string.Empty;
    public string FileName { get; set; } = string.Empty;
    public long ReportId { get; set; }
    public int TenantId { get; set; }
    public string ActorUpn { get; set; } = string.Empty;
}

public interface IBackgroundUploadQueue
{
    void Enqueue(BackgroundUploadJob job);
    Task<BackgroundUploadJob?> DequeueAsync(CancellationToken ct);
}

public class BackgroundUploadQueue : IBackgroundUploadQueue
{
    private readonly ConcurrentQueue<BackgroundUploadJob> _items = new();
    private readonly SemaphoreSlim _signal = new(0);

    public void Enqueue(BackgroundUploadJob job)
    {
        _items.Enqueue(job);
        _signal.Release();
    }

    public async Task<BackgroundUploadJob?> DequeueAsync(CancellationToken ct)
    {
        await _signal.WaitAsync(ct);
        if (_items.TryDequeue(out var job)) return job;
        return null;
    }
}
