using Microsoft.AspNetCore.Authentication;
using Microsoft.Extensions.Options;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using VERACISMAPI.Services;

namespace VERACISMAPI.Authentication;

public class ApiKeyAuthOptions : AuthenticationSchemeOptions { }

public class ApiKeyAuthHandler : AuthenticationHandler<ApiKeyAuthOptions>
{
    private readonly IApiClientRepository _apiClientRepo;

    public ApiKeyAuthHandler(
        IOptionsMonitor<ApiKeyAuthOptions> options,
        ILoggerFactory logger,
        UrlEncoder encoder,
        IApiClientRepository apiClientRepo)
        : base(options, logger, encoder)
    {
        _apiClientRepo = apiClientRepo;
    }

    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (!Request.Headers.TryGetValue("X-API-Key", out var apiKeyValues))
            return AuthenticateResult.NoResult();

        var apiKey = apiKeyValues.FirstOrDefault();
        if (string.IsNullOrEmpty(apiKey))
            return AuthenticateResult.NoResult();

        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(apiKey))).ToLowerInvariant();
        var client = await _apiClientRepo.GetByApiKeyHashAsync(hash);

        if (client == null)
            return AuthenticateResult.Fail("Invalid or inactive API key");

        var claims = new List<Claim>
        {
            new("sub", $"apiclient|{client.ClientId}"),
            new("tenant_id", client.TenantId.ToString()),
            new("client_id", client.ClientId.ToString()),
            new("https://veracism.com/roles", "apiclient"),
        };

        if (client.UserId.HasValue)
            claims.Add(new Claim("user_id", client.UserId.Value.ToString()));

        foreach (var scope in client.Scopes)
            claims.Add(new Claim("scope", scope));

        var identity = new ClaimsIdentity(claims, Scheme.Name);
        var principal = new ClaimsPrincipal(identity);
        var ticket = new AuthenticationTicket(principal, Scheme.Name);

        return AuthenticateResult.Success(ticket);
    }
}
