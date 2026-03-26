using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using VERACISMAPI.Helpers;

namespace VERACISMAPI.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Policy = "AdminOnly")]
public class AdminActionsController : ControllerBase
{
    private readonly ILogger<AdminActionsController> _logger;

    public AdminActionsController(ILogger<AdminActionsController> logger)
    {
        _logger = logger;
    }

    /// <summary>Upload a replacement YARA ruleset (.yar file).</summary>
    [HttpPost("yara/upload-ruleset")]
    [ProducesResponseType(StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status400BadRequest)]
    public async Task<IActionResult> UploadYaraRuleset(IFormFile file, [FromServices] IConfiguration config)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { error = "No file provided" });

        if (!file.FileName.EndsWith(".yar", StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { error = "File must have .yar extension" });

        var rawYaraRulesPath = config["Yara:RulesPath"] ?? "/app/yara-rules/yara-rules-full.yar";
        var resolvedYaraPath = Path.GetFullPath(rawYaraRulesPath);
        var allowedBase = Path.GetDirectoryName(resolvedYaraPath);

        if (string.IsNullOrEmpty(allowedBase))
            return StatusCode(500, new { error = "Invalid YARA rules path configuration." });

        // Defense-in-depth: ensure resolved file path is within its own configured directory
        if (!resolvedYaraPath.StartsWith(Path.GetFullPath(allowedBase + Path.DirectorySeparatorChar), StringComparison.OrdinalIgnoreCase))
        {
            _logger.LogWarning("Blocked suspicious YARA rules path: {Path}", resolvedYaraPath);
            return StatusCode(500, new { error = "Invalid YARA rules path configuration." });
        }

        if (!Directory.Exists(allowedBase))
            Directory.CreateDirectory(allowedBase);

        using var stream = new FileStream(resolvedYaraPath, FileMode.Create, FileAccess.Write);
        await file.CopyToAsync(stream);

        _logger.LogInformation("YARA ruleset uploaded: {Filename} ({Size} bytes) to {Path}",
            LogSanitizer.Sanitize(file.FileName), file.Length, resolvedYaraPath);

        return Ok(new { message = "YARA ruleset uploaded successfully", filename = file.FileName, size = file.Length });
    }
}
