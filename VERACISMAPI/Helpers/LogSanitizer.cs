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
        return email[0] + "***" + email[at..];
    }
}
