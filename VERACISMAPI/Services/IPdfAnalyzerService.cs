namespace VERACISMAPI.Services;

public interface IPdfAnalyzerService
{
    /// <summary>
    /// Analyzes a PDF file for suspicious content patterns (phishing, social engineering)
    /// </summary>
    Task<PdfAnalysisResult> AnalyzePdfAsync(string filePath);
}

public class PdfAnalysisResult
{
    public bool IsSuspicious { get; set; }
    public int RiskScore { get; set; } // 0-100
    public List<string> SuspiciousIndicators { get; set; } = new();
    public List<string> ExtractedUrls { get; set; } = new();
    public List<string> SuspiciousKeywords { get; set; } = new();
}
