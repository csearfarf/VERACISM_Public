using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Reflection;
using System.Security.Claims;
using VERACISMAPI.Models;
using VERACISMAPI.Services;

var builder = WebApplication.CreateBuilder(args);

// Bind ClamAv section to ClamConfig and register as singleton
builder.Services.Configure<ClamConfig>(builder.Configuration.GetSection("ClamAv"));
builder.Services.AddSingleton(sp =>
    sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<ClamConfig>>().Value);

// Bind Auth0 section to Auth0Config and register as singleton
builder.Services.Configure<Auth0Config>(builder.Configuration.GetSection("Auth0"));
builder.Services.AddSingleton(sp =>
    sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<Auth0Config>>().Value);

// Bind Database section to DatabaseConfig and register as singleton
builder.Services.Configure<DatabaseConfig>(builder.Configuration.GetSection("Database"));
builder.Services.AddSingleton(sp =>
    sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<DatabaseConfig>>().Value);

// Bind Email section to EmailConfig and register as singleton
builder.Services.Configure<EmailConfig>(builder.Configuration.GetSection("Email"));
builder.Services.AddSingleton(sp =>
    sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<EmailConfig>>().Value);

// Bind Lighthouse section to LighthouseConfig and register as singleton
builder.Services.Configure<LighthouseConfig>(builder.Configuration.GetSection("Lighthouse"));
builder.Services.AddSingleton(sp =>
    sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<LighthouseConfig>>().Value);

// Register HttpClient for Auth0Service
builder.Services.AddHttpClient<IAuth0Service, Auth0Service>();

// Register HttpClient for LighthouseStorageService
builder.Services.AddHttpClient<ILighthouseStorageService, LighthouseStorageService>();

// Register typed HttpClient for FilfoxService
builder.Services.AddHttpClient<IFilfoxService, FilfoxService>(client =>
{
    client.BaseAddress = new Uri("https://filfox.info/");
    client.DefaultRequestHeaders.Add("Accept", "application/json");
});

// Register Repositories and Services
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<ITenantRepository, TenantRepository>();
builder.Services.AddScoped<IRoleRepository, RoleRepository>();
builder.Services.AddScoped<IStudentRepository, StudentRepository>();
builder.Services.AddScoped<IReportRepository, ReportRepository>();
builder.Services.AddScoped<IScanResultRepository, ScanResultRepository>();
builder.Services.AddScoped<IVerificationLogRepository, VerificationLogRepository>();
builder.Services.AddScoped<IAuditRepository, AuditRepository>();
builder.Services.AddScoped<IApiClientRepository, ApiClientRepository>();
builder.Services.AddScoped<IAuth0Service, Auth0Service>();
builder.Services.AddScoped<IEmailService, EmailService>();
builder.Services.AddScoped<IPdfAnalyzerService, PdfAnalyzerService>();
builder.Services.AddScoped<IYaraService, YaraService>();

// Register global filters
builder.Services.AddScoped<VERACISMAPI.Filters.ValidateUserExistsFilter>();

// Controllers + Swagger
builder.Services.AddControllers(options =>
{
  // Add global filter to validate user exists and is active
  options.Filters.AddService<VERACISMAPI.Filters.ValidateUserExistsFilter>();
});
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(o =>
{
  var xml = $"{Assembly.GetExecutingAssembly().GetName().Name}.xml";
  var path = Path.Combine(AppContext.BaseDirectory, xml);
  if (File.Exists(path)) o.IncludeXmlComments(path, includeControllerXmlComments: true);

  // Add JWT authentication to Swagger
  o.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
  {
    Name = "Authorization",
    Type = SecuritySchemeType.Http,
    Scheme = "bearer",
    BearerFormat = "JWT",
    In = ParameterLocation.Header,
    Description = "Enter your Auth0 JWT token"
  });

  // REMOVE the global security requirement
  // Instead, let individual endpoints control their security
  // This allows [AllowAnonymous] to work properly in Swagger
});

// Add CORS
builder.Services.AddCors(options =>
{
  options.AddPolicy("AllowAngularApp", policy =>
  {
    policy.WithOrigins(
            "http://localhost:4200",           // Frontend container
            "http://localhost:7023",           // Backend (same-origin)
            "http://127.0.0.1:4200",          // Localhost IP
            "http://127.0.0.1:7023",          // Backend IP
            "https://your-frontend-domain.com" // Production domain
          )
          .AllowAnyMethod()
          .AllowAnyHeader()
          .AllowCredentials()
          .SetIsOriginAllowedToAllowWildcardSubdomains();
  });
});

// Add Auth0 JWT Authentication
builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
      options.Authority = $"https://{builder.Configuration["Auth0:Domain"]}/";
      options.Audience = builder.Configuration["Auth0:Audience"];

      // Get environment
      var environment = builder.Environment.EnvironmentName;
      var isDevelopment = builder.Environment.IsDevelopment() || environment == "Docker";

      // IMPORTANT: Set based on environment
      // - Development/Docker: false (allows HTTP)
      // - Production: true (requires HTTPS)
      options.RequireHttpsMetadata = !isDevelopment;

      Console.WriteLine($"🔧 JWT Configuration:");
      Console.WriteLine($"   Environment: {environment}");
      Console.WriteLine($"   RequireHttpsMetadata: {options.RequireHttpsMetadata}");
      Console.WriteLine($"   Authority: {options.Authority}");
      Console.WriteLine($"   Audience: {options.Audience}");

      options.TokenValidationParameters = new TokenValidationParameters
      {
        ValidateIssuer = true,
        ValidIssuer = $"https://{builder.Configuration["Auth0:Domain"]}/",
        ValidateAudience = true,
        ValidAudience = builder.Configuration["Auth0:Audience"],
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        NameClaimType = ClaimTypes.NameIdentifier,
        RoleClaimType = "https://veracism.com/roles",
        // Add clock skew tolerance (5 minutes)
        ClockSkew = TimeSpan.FromMinutes(5)
      };

      // Add event handlers for debugging
      options.Events = new JwtBearerEvents
      {
        OnAuthenticationFailed = context =>
        {
          Console.WriteLine($"❌ Authentication failed: {context.Exception.Message}");
          Console.WriteLine($"   Exception Type: {context.Exception.GetType().Name}");
          if (context.Exception.InnerException != null)
          {
            Console.WriteLine($"   Inner Exception: {context.Exception.InnerException.Message}");
          }
          return Task.CompletedTask;
        },
        OnTokenValidated = context =>
        {
          Console.WriteLine("✅ Token validated successfully");
          var claims = context.Principal?.Claims;
          foreach (var claim in claims ?? Enumerable.Empty<Claim>())
          {
            Console.WriteLine($"  - {claim.Type}: {claim.Value}");
          }
          return Task.CompletedTask;
        },
        OnMessageReceived = context =>
        {
          var token = context.Request.Headers["Authorization"].ToString();
          if (!string.IsNullOrEmpty(token))
          {
            Console.WriteLine($"🔍 Token received - Length: {token.Length}");
          }
          return Task.CompletedTask;
        },
        OnChallenge = context =>
        {
          Console.WriteLine($"⚠️ JWT Challenge:");
          Console.WriteLine($"   Error: {context.Error}");
          Console.WriteLine($"   Description: {context.ErrorDescription}");
          Console.WriteLine($"   Failure: {context.AuthenticateFailure?.Message}");
          return Task.CompletedTask;
        }
      };
    });

// Add Authorization
builder.Services.AddAuthorization(options =>
{
  options.AddPolicy("AdminOnly", policy =>
      policy.RequireAssertion(context =>
          context.User.HasClaim(c =>
              (c.Type == "https://veracism.com/role" && (c.Value == "admin" || c.Value == "admins")) ||
              (c.Type == "https://veracism.com/roles" && (c.Value == "admin" || c.Value == "admins")))));

  options.AddPolicy("TenantOnly", policy =>
      policy.RequireAssertion(context =>
          context.User.HasClaim(c =>
              (c.Type == "https://veracism.com/role" && (c.Value == "tenant" || c.Value == "tenants")) ||
              (c.Type == "https://veracism.com/roles" && (c.Value == "tenant" || c.Value == "tenants")))));

  options.AddPolicy("AdminOrTenant", policy =>
      policy.RequireAssertion(context =>
          context.User.HasClaim(c =>
              (c.Type == "https://veracism.com/role" && (c.Value == "admin" || c.Value == "admins" || c.Value == "tenant" || c.Value == "tenants")) ||
              (c.Type == "https://veracism.com/roles" && (c.Value == "admin" || c.Value == "admins" || c.Value == "tenant" || c.Value == "tenants")))));
});

var app = builder.Build();

// Swagger in all environments for internal use
app.UseSwagger();
app.UseSwaggerUI(c =>
{
  c.SwaggerEndpoint("/swagger/v1/swagger.json", "ClamavScanApi v1");
  //c.SwaggerEndpoint("/Veracism/swagger/v1/swagger.json", "ClamavScanApi v1");

  c.RoutePrefix = "swagger";
});

// Enable CORS - MUST be before Authentication and Authorization
app.UseCors("AllowAngularApp");

// Add development CORS headers for troubleshooting
app.Use(async (context, next) =>
{
  var origin = context.Request.Headers["Origin"].ToString();
  if (!string.IsNullOrEmpty(origin) && origin.StartsWith("http://localhost"))
  {
    context.Response.Headers["Access-Control-Allow-Origin"] = origin;
    context.Response.Headers["Access-Control-Allow-Credentials"] = "true";
    context.Response.Headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS";
    context.Response.Headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type, Accept";
  }

  // Handle preflight requests
  if (context.Request.Method == "OPTIONS")
  {
    context.Response.StatusCode = 204;
    return;
  }

  await next();
});

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();