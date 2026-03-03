using System.Net;
using System.Net.Mail;
using VERACISMAPI.Models;

namespace VERACISMAPI.Services;

public interface IEmailService
{
    Task SendRegistrationEmailAsync(string toEmail, string displayName, string organizationName);
    Task SendActivationEmailAsync(string toEmail, string displayName);
}

public class EmailService : IEmailService
{
    private readonly EmailConfig _config;
    private readonly ILogger<EmailService> _logger;

    public EmailService(EmailConfig config, ILogger<EmailService> logger)
    {
        _config = config;
        _logger = logger;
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
            var loginUrl = "http://localhost:4200/login"; // Change to your production URL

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

    private async Task SendEmailAsync(string toEmail, string subject, string htmlBody)
    {
        using var smtpClient = new SmtpClient(_config.SmtpServer, _config.SmtpPort)
        {
            EnableSsl = _config.UseSsl,
            Credentials = new NetworkCredential(_config.SmtpUsername, _config.SmtpPassword)
        };

        var mailMessage = new MailMessage
        {
            From = new MailAddress(_config.FromEmail, _config.FromName),
            Subject = subject,
            Body = htmlBody,
            IsBodyHtml = true
        };

        mailMessage.To.Add(toEmail);

        await smtpClient.SendMailAsync(mailMessage);
    }
}
