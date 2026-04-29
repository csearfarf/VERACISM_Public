using System.Net.Http.Headers;
using System.Text;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IEmailService
{
    Task SendRegistrationEmailAsync(string toEmail, string displayName, string organizationName);
    Task SendActivationEmailAsync(string toEmail, string displayName);
    Task SendTenantInviteEmailAsync(string toEmail, string displayName, string invitedByName);
}

public class EmailService : IEmailService
{
    private readonly EmailConfig _config;
    private readonly MailgunConfig _mailgun;
    private readonly ILogger<EmailService> _logger;
    private readonly HttpClient _httpClient;

    public EmailService(EmailConfig config, MailgunConfig mailgun, ILogger<EmailService> logger, HttpClient httpClient)
    {
        _config = config;
        _mailgun = mailgun;
        _logger = logger;
        _httpClient = httpClient;
    }

    public async Task SendRegistrationEmailAsync(string toEmail, string displayName, string organizationName)
    {
        try
        {
            var subject = "Welcome to VERACISM - Registration Pending Approval";
            var body = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #4F46E5; color: white; padding: 20px; text-align: center; }}
        .content {{ padding: 20px; background-color: #f9f9f9; }}
        .footer {{ padding: 20px; text-align: center; font-size: 12px; color: #666; }}
        .button {{ background-color: #4F46E5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin-top: 10px; }}
        .info-box {{ background-color: #EEF2FF; border-left: 4px solid #4F46E5; padding: 15px; margin: 15px 0; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>Welcome to VERACISM!</h1>
        </div>
        <div class='content'>
            <h2>Hi {displayName},</h2>
            <p>Thank you for registering with VERACISM - your trusted malware scanning platform!</p>
            
            <div class='info-box'>
                <strong>Registration Details:</strong><br/>
                <strong>Name:</strong> {displayName}<br/>
                <strong>Organization:</strong> {organizationName}<br/>
                <strong>Email:</strong> {toEmail}
            </div>

            <h3>✅ What happens next?</h3>
            <p>Your registration has been received successfully. However, before you can access VERACISM, your account needs to be approved by an administrator.</p>

            <p><strong>Current Status:</strong> Pending Admin Approval ⏳</p>

            <h3>📧 You will receive another email once:</h3>
            <ul>
                <li>Your account has been reviewed by our team</li>
                <li>Your account has been activated</li>
                <li>You can start using VERACISM</li>
            </ul>

            <h3>🔐 How to access VERACISM after approval:</h3>
            <ol>
                <li>Go to the VERACISM login page</li>
                <li>Click ""Continue with Google""</li>
                <li>Sign in with this email ({toEmail})</li>
                <li>You'll be redirected to your dashboard</li>
            </ol>

            <p><strong>Note:</strong> VERACISM uses Google OAuth for secure authentication. No password is required!</p>

            <p>If you have any questions, please contact our support team.</p>

            <p>Thank you,<br/>
            <strong>The VERACISM Team</strong></p>
        </div>
        <div class='footer'>
            <p>© {DateTime.UtcNow.Year} VERACISM. All rights reserved.</p>
            <p>This is an automated message. Please do not reply to this email.</p>
        </div>
    </div>
</body>
</html>";

            await SendEmailAsync(toEmail, subject, body);
            _logger.LogInformation("Registration email sent to {Email}", toEmail);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send registration email to {Email}", toEmail);
            throw;
        }
    }

    public async Task SendActivationEmailAsync(string toEmail, string displayName)
    {
        try
        {
            var subject = "🎉 Your VERACISM Account is Now Active!";
            var loginUrl = $"{_config.FrontendBaseUrl}/login";

            var body = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #10B981; color: white; padding: 20px; text-align: center; }}
        .content {{ padding: 20px; background-color: #f9f9f9; }}
        .footer {{ padding: 20px; text-align: center; font-size: 12px; color: #666; }}
        .button {{ background-color: #10B981; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin-top: 10px; }}
        .success-box {{ background-color: #D1FAE5; border-left: 4px solid: #10B981; padding: 15px; margin: 15px 0; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1>🎉 Account Activated!</h1>
        </div>
        <div class='content'>
            <h2>Great news, {displayName}!</h2>
            
            <div class='success-box'>
                <strong>✅ Your VERACISM account has been approved and activated!</strong>
            </div>

            <p>You can now access all features of VERACISM's malware scanning platform.</p>

            <h3>🚀 Get Started:</h3>
            <p style='text-align: center;'>
                <a href='{loginUrl}' class='button'>Login to VERACISM</a>
            </p>

            <h3>How to login:</h3>
            <ol>
                <li>Click the button above or visit {loginUrl}</li>
                <li>Click ""Continue with Google""</li>
                <li>Sign in with your Google account ({toEmail})</li>
                <li>Start scanning files for malware!</li>
            </ol>

            <h3>📚 What you can do:</h3>
            <ul>
                <li>Upload and scan files for malware</li>
                <li>View scan history and results</li>
                <li>Manage your organization's security</li>
                <li>Download scan reports</li>
            </ul>

            <p>If you need any assistance, our support team is here to help.</p>

            <p>Welcome aboard!<br/>
            <strong>The VERACISM Team</strong></p>
        </div>
        <div class='footer'>
            <p>© {DateTime.UtcNow.Year} VERACISM. All rights reserved.</p>
        </div>
    </div>
</body>
</html>";

            await SendEmailAsync(toEmail, subject, body);
            _logger.LogInformation("Activation email sent to {Email}", toEmail);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send activation email to {Email}", toEmail);
            throw;
        }
    }

    public async Task SendTenantInviteEmailAsync(string toEmail, string displayName, string invitedByName)
    {
        try
        {
            var loginUrl = $"{_config.FrontendBaseUrl}/login";
            var subject = "You've been invited to VERACISM";

            var body = $@"
<!DOCTYPE html>
<html>
<head>
    <style>
        body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
        .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
        .header {{ background-color: #F1F5F9; color: #0f1b2d; padding: 20px; text-align: center; border-bottom: 2px solid #e2e8f0; }}
        .content {{ padding: 20px; background-color: #f9f9f9; }}
        .footer {{ padding: 20px; text-align: center; font-size: 12px; color: #666; }}
        .button {{ background-color: #1E293B; color: #ffffff !important; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block; margin-top: 10px; font-weight: 600; }}
        .info-box {{ background-color: #EEF2FF; border-left: 4px solid #64748b; padding: 15px; margin: 15px 0; }}
    </style>
</head>
<body>
    <div class='container'>
        <div class='header'>
            <h1 style='margin:0; color: #0f1b2d;'>You're Invited to VERACISM</h1>
        </div>
        <div class='content'>
            <h2>Hi {displayName},</h2>
            <p><strong>{invitedByName}</strong> has invited you to join their organization on VERACISM.</p>

            <div class='info-box'>
                <strong>Important:</strong> VERACISM uses <strong>Google Sign-In only</strong>.<br/>
                No password is needed — just sign in with your Google account.
            </div>

            <h3>How to get started:</h3>
            <ol>
                <li>Click the button below to go to the login page</li>
                <li>Click <strong>""Continue with Google""</strong></li>
                <li>Sign in with <strong>{toEmail}</strong></li>
                <li>You'll be taken directly to your dashboard</li>
            </ol>

            <p style='text-align: center; margin-top: 24px;'>
                <a href='{loginUrl}' class='button'>Sign in to VERACISM</a>
            </p>

            <p style='margin-top: 24px;'>If you did not expect this invitation, you can safely ignore this email.</p>

            <p>Welcome aboard!<br/>
            <strong>The VERACISM Team</strong></p>
        </div>
        <div class='footer'>
            <p>© {DateTime.UtcNow.Year} VERACISM. All rights reserved.</p>
            <p>This is an automated message. Please do not reply to this email.</p>
        </div>
    </div>
</body>
</html>";

            await SendEmailAsync(toEmail, subject, body);
            _logger.LogInformation("Tenant invite email sent to {Email}", toEmail);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send tenant invite email to {Email}", toEmail);
            throw;
        }
    }

    private async Task SendEmailAsync(string toEmail, string subject, string htmlBody)
    {
        var apiKey = _mailgun.Key;
        var domain = _mailgun.Domain;
        var fromEmail = !string.IsNullOrEmpty(_mailgun.FromEmail) ? _mailgun.FromEmail : _config.FromEmail;
        var fromName = !string.IsNullOrEmpty(_mailgun.FromName) ? _mailgun.FromName : _config.FromName;

        _logger.LogInformation("Sending via Mailgun domain={Domain} from={From} to={To}", domain, fromEmail, toEmail);

        var form = new MultipartFormDataContent
        {
            { new StringContent($"{fromName} <{fromEmail}>"), "from" },
            { new StringContent(toEmail), "to" },
            { new StringContent(subject), "subject" },
            { new StringContent(htmlBody), "html" }
        };

        var request = new HttpRequestMessage(HttpMethod.Post,
            $"https://api.mailgun.net/v3/{domain}/messages")
        {
            Content = form
        };
        request.Headers.Authorization = new AuthenticationHeaderValue(
            "Basic",
            Convert.ToBase64String(Encoding.ASCII.GetBytes($"api:{apiKey}"))
        );

        var response = await _httpClient.SendAsync(request);
        var responseContent = await response.Content.ReadAsStringAsync();

        if (!response.IsSuccessStatusCode)
        {
            _logger.LogError("Mailgun send failed. Status: {Status}, Response: {Response}",
                response.StatusCode, responseContent);
            throw new Exception($"Mailgun error: {response.StatusCode} - {responseContent}");
        }

        _logger.LogInformation("Email sent via Mailgun to {Email}", toEmail);
    }
}
