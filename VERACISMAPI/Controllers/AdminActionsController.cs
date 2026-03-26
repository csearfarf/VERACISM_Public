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

        var yaraRulesPath = config["Yara:RulesPath"] ?? "/app/yara-rules/yara-rules-full.yar";

        var directory = Path.GetDirectoryName(yaraRulesPath);
        if (!string.IsNullOrEmpty(directory) && !Directory.Exists(directory))
            Directory.CreateDirectory(directory);

        using var stream = new FileStream(yaraRulesPath, FileMode.Create, FileAccess.Write);
        await file.CopyToAsync(stream);

        _logger.LogInformation("YARA ruleset uploaded: {Filename} ({Size} bytes) to {Path}",
            LogSanitizer.Sanitize(file.FileName), file.Length, yaraRulesPath);

        return Ok(new { message = "YARA ruleset uploaded successfully", filename = file.FileName, size = file.Length });
    }
}
