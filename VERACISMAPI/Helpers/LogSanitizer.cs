namespace VERACISMAPI.Helpers;

public static class LogSanitizer
{
    public static string Sanitize(string? input) =>
        input == null ? "" : input.Replace("\r", "").Replace("\n", "").Replace("\t", " ");

    public static string MaskEmail(string? email)
    {
        if (string.IsNullOrWhiteSpace(email)) return "";
        var at = email.IndexOf('@');
        if (at <= 0) return "***";
        var domain = email[(at + 1)..]
            .Replace("\r", "").Replace("\n", "").Replace("\t", " ").Trim();
        var safeDomain = string.IsNullOrEmpty(domain) ? "@***" : "@" + domain;
        return email[0] + "***" + safeDomain;
    }
}
