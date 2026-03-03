using iText.Kernel.Pdf;
using iText.Kernel.Pdf.Canvas.Parser;
using iText.Kernel.Pdf.Canvas.Parser.Listener;
using System.Text.RegularExpressions;

namespace VERACISMAPI.Services;

public class PdfAnalyzerService : IPdfAnalyzerService
{
    private readonly ILogger<PdfAnalyzerService> _logger;

    // Suspicious keywords often found in phishing PDFs
    private static readonly string[] PhishingKeywords = new[]
    {
        "verify your account",
        "confirm your identity",
        "suspended account",
        "unusual activity",
        "click here immediately",
        "urgent action required",
        "verify payment",
        "update billing",
        "claim your prize",
        "you have won",
        "reset password",
        "confirm password",
        "social security number",
        "bank account number",
        "credit card",
        "cvv",
        "security code",
        "tax refund",
        "irs",
        "paypal",
        "amazon security",
        "microsoft security",
        "google security"
    };

    // Suspicious URL patterns
    private static readonly string[] SuspiciousUrlPatterns = new[]
    {
        @"bit\.ly",
        @"tinyurl\.com",
        @"goo\.gl",
        @"\d+\.\d+\.\d+\.\d+", // IP addresses instead of domains
        @"[a-z0-9-]+\.xyz$",
        @"[a-z0-9-]+\.top$",
        @"[a-z0-9-]+\.tk$",
        @"[a-z0-9-]+\.ml$"
    };

    public PdfAnalyzerService(ILogger<PdfAnalyzerService> logger)
    {
        _logger = logger;
    }

    public async Task<PdfAnalysisResult> AnalyzePdfAsync(string filePath)
    {
        var result = new PdfAnalysisResult();

        try
        {
            using var pdfReader = new PdfReader(filePath);
            using var pdfDocument = new PdfDocument(pdfReader);

            // Extract all text from PDF
            var fullText = ExtractTextFromPdf(pdfDocument);

            // Extract URLs from PDF
            result.ExtractedUrls = ExtractUrls(fullText);

            // Check for suspicious keywords
            result.SuspiciousKeywords = FindSuspiciousKeywords(fullText);

            // Check for suspicious URLs
            var suspiciousUrls = FindSuspiciousUrls(result.ExtractedUrls);

            // Calculate risk score
            result.RiskScore = CalculateRiskScore(result.SuspiciousKeywords, suspiciousUrls, fullText);

            // Build indicator list
            if (result.SuspiciousKeywords.Any())
            {
                result.SuspiciousIndicators.Add($"Contains {result.SuspiciousKeywords.Count} suspicious keywords");
            }

            if (suspiciousUrls.Any())
            {
                result.SuspiciousIndicators.Add($"Contains {suspiciousUrls.Count} suspicious URLs");
                result.SuspiciousIndicators.AddRange(suspiciousUrls.Select(url => $"Suspicious URL: {url}"));
            }

            if (result.ExtractedUrls.Count > 10)
            {
                result.SuspiciousIndicators.Add($"Unusually high number of URLs: {result.ExtractedUrls.Count}");
            }

            // Check for forms (often used in phishing)
            if (HasInteractiveForms(pdfDocument))
            {
                result.SuspiciousIndicators.Add("Contains interactive forms (potential credential harvesting)");
                result.RiskScore += 15;
            }

            // Check for JavaScript (can be used for malicious actions)
            if (ContainsJavaScript(pdfDocument))
            {
                result.SuspiciousIndicators.Add("Contains JavaScript code (potential malicious behavior)");
                result.RiskScore += 20;
            }

            // Determine if suspicious
            result.IsSuspicious = result.RiskScore >= 50;

            _logger.LogInformation(
                "PDF analysis complete: {FileName}, RiskScore: {RiskScore}, Suspicious: {IsSuspicious}",
                Path.GetFileName(filePath), result.RiskScore, result.IsSuspicious);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Error analyzing PDF: {FileName}", filePath);
            throw;
        }

        return result;
    }

    private string ExtractTextFromPdf(PdfDocument pdfDocument)
    {
        var text = new System.Text.StringBuilder();

        for (int i = 1; i <= pdfDocument.GetNumberOfPages(); i++)
        {
            var page = pdfDocument.GetPage(i);
            var strategy = new SimpleTextExtractionStrategy();
            var pageText = PdfTextExtractor.GetTextFromPage(page, strategy);
            text.AppendLine(pageText);
        }

        return text.ToString().ToLowerInvariant();
    }

    private List<string> ExtractUrls(string text)
    {
        var urls = new List<string>();
        var urlPattern = @"https?://[^\s<>""]+|www\.[^\s<>""]+";
        var matches = Regex.Matches(text, urlPattern, RegexOptions.IgnoreCase);

        foreach (Match match in matches)
        {
            urls.Add(match.Value);
        }

        return urls;
    }

    private List<string> FindSuspiciousKeywords(string text)
    {
        var found = new List<string>();

        foreach (var keyword in PhishingKeywords)
        {
            if (text.Contains(keyword, StringComparison.OrdinalIgnoreCase))
            {
                found.Add(keyword);
            }
        }

        return found;
    }

    private List<string> FindSuspiciousUrls(List<string> urls)
    {
        var suspicious = new List<string>();

        foreach (var url in urls)
        {
            foreach (var pattern in SuspiciousUrlPatterns)
            {
                if (Regex.IsMatch(url, pattern, RegexOptions.IgnoreCase))
                {
                    suspicious.Add(url);
                    break;
                }
            }
        }

        return suspicious;
    }

    private int CalculateRiskScore(List<string> suspiciousKeywords, List<string> suspiciousUrls, string fullText)
    {
        int score = 0;

        // Suspicious keywords (5 points each, max 50)
        score += Math.Min(suspiciousKeywords.Count * 5, 50);

        // Suspicious URLs (10 points each, max 40)
        score += Math.Min(suspiciousUrls.Count * 10, 40);

        // High urgency language
        if (fullText.Contains("urgent") || fullText.Contains("immediately") || fullText.Contains("act now"))
        {
            score += 10;
        }

        // Requests for sensitive info
        if (fullText.Contains("password") || fullText.Contains("ssn") || fullText.Contains("credit card"))
        {
            score += 15;
        }

        return Math.Min(score, 100);
    }

    private bool HasInteractiveForms(PdfDocument pdfDocument)
    {
        try
        {
            // Check if PDF catalog has AcroForm dictionary (indicates interactive forms)
            var catalog = pdfDocument.GetCatalog();
            var acroForm = catalog.GetPdfObject().GetAsDictionary(PdfName.AcroForm);

            if (acroForm != null)
            {
                var fields = acroForm.GetAsArray(PdfName.Fields);
                return fields != null && fields.Size() > 0;
            }

            return false;
        }
        catch
        {
            return false;
        }
    }

    private bool ContainsJavaScript(PdfDocument pdfDocument)
    {
        try
        {
            var catalog = pdfDocument.GetCatalog();
            var names = catalog.GetPdfObject().GetAsDictionary(iText.Kernel.Pdf.PdfName.Names);
            if (names != null)
            {
                var js = names.GetAsDictionary(iText.Kernel.Pdf.PdfName.JavaScript);
                return js != null;
            }
            return false;
        }
        catch
        {
            return false;
        }
    }
}
