using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.SwaggerGen;
using System.Reflection;

namespace VERACISMAPI.Filters;

/// <summary>
/// Swagger OperationFilter that adds the Bearer security requirement to every
/// endpoint that carries an [Authorize] attribute (controller- or action-level),
/// while leaving [AllowAnonymous] endpoints untouched.
/// This ensures Swagger UI sends the Authorization header in the generated curl.
/// </summary>
public class AuthorizeCheckOperationFilter : IOperationFilter
{
    public void Apply(OpenApiOperation operation, OperationFilterContext context)
    {
        // Collect [Authorize] and [AllowAnonymous] from both the controller and the action
        var hasAuthorize =
            context.MethodInfo.DeclaringType?.GetCustomAttributes<AuthorizeAttribute>(inherit: true).Any() == true ||
            context.MethodInfo.GetCustomAttributes<AuthorizeAttribute>(inherit: true).Any();

        var hasAllowAnonymous =
            context.MethodInfo.DeclaringType?.GetCustomAttributes<AllowAnonymousAttribute>(inherit: true).Any() == true ||
            context.MethodInfo.GetCustomAttributes<AllowAnonymousAttribute>(inherit: true).Any();

        if (!hasAuthorize || hasAllowAnonymous)
            return;

        // Add 401 / 403 responses if they are not already present
        operation.Responses.TryAdd("401", new OpenApiResponse { Description = "Unauthorized" });
        operation.Responses.TryAdd("403", new OpenApiResponse { Description = "Forbidden" });

        var bearerScheme = new OpenApiSecurityScheme
        {
            Reference = new OpenApiReference
            {
                Type = ReferenceType.SecurityScheme,
                Id = "Bearer"
            }
        };

        operation.Security = new List<OpenApiSecurityRequirement>
        {
            new OpenApiSecurityRequirement
            {
                [bearerScheme] = Array.Empty<string>()
            }
        };
    }
}
