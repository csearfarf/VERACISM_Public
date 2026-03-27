namespace VERACISMAPI.Helpers;

public static class FileValidationHelper
{
    private static readonly HashSet<string> AllowedExtensions = new(StringComparer.OrdinalIgnoreCase)
    {
        ".pdf",
        ".jpg", ".jpeg",
        ".png",
        ".gif",
        ".webp",
        ".doc", ".docx",
        ".xls", ".xlsx",
        ".ppt", ".pptx",
        ".odt", ".ods", ".odp",
        ".txt",
        ".csv"
    };

    public static (bool IsAllowed, string? RejectionReason) ValidateFileType(string fileName)
    {
        var extension = Path.GetExtension(fileName);
        if (string.IsNullOrEmpty(extension))
            return (false, "unsupported_file_type");

        if (!AllowedExtensions.Contains(extension))
            return (false, "unsupported_file_type");

        return (true, null);
    }
}
