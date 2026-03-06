namespace VERACISMAPI.Models;

public class MailgunConfig
{
    public string Key { get; set; } = string.Empty;
    public string Domain { get; set; } = string.Empty;
    public string FromEmail { get; set; } = string.Empty;
    public string FromName { get; set; } = "VERACISM";
}
