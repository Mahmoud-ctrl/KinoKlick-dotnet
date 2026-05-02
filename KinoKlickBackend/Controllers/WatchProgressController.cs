using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using KinoklickBackend.Services;
using System.IdentityModel.Tokens.Jwt;

namespace KinoklickBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class WatchProgressController : ControllerBase
    {
        private readonly IWatchProgressService _watchProgressService;

        public WatchProgressController(IWatchProgressService watchProgressService)
        {
            _watchProgressService = watchProgressService;
        }

        [HttpPost("update")]
        public async Task<IActionResult> UpdateProgress([FromBody] UpdateProgressDto dto)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Invalid user token" });
            }

            if (!dto.MovieId.HasValue && !dto.EpisodeId.HasValue)
            {
                return BadRequest(new { message = "Either MovieId or EpisodeId is required" });
            }

            try
            {
                var progress = await _watchProgressService.UpdateProgress(
                    userId,
                    dto.MovieId,
                    dto.EpisodeId,
                    dto.ProgressSeconds,
                    dto.DurationSeconds
                );

                return Ok(new 
                { 
                    message = "Progress saved",
                    progressSeconds = progress.ProgressSeconds,
                    completed = progress.Completed
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Error saving progress: {ex.Message}" });
            }
        }

        [HttpGet("get")]
        public async Task<IActionResult> GetProgress([FromQuery] int? movieId, [FromQuery] int? episodeId)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Invalid user token" });
            }

            if (!movieId.HasValue && !episodeId.HasValue)
            {
                return BadRequest(new { message = "Either movieId or episodeId is required" });
            }

            try
            {
                var progress = await _watchProgressService.GetProgress(userId, movieId, episodeId);

                if (progress == null)
                {
                    return Ok(new { progressSeconds = 0, completed = false });
                }

                return Ok(new 
                { 
                    progressSeconds = progress.ProgressSeconds,
                    durationSeconds = progress.DurationSeconds,
                    completed = progress.Completed,
                    lastWatched = progress.LastWatched
                });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Error retrieving progress: {ex.Message}" });
            }
        }

        [HttpGet("continue-watching")]
        public async Task<IActionResult> GetContinueWatching([FromQuery] int limit = 10)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Invalid user token" });
            }

            try
            {
                var continueWatching = await _watchProgressService.GetContinueWatching(userId, limit);
                return Ok(continueWatching);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Error retrieving continue watching: {ex.Message}" });
            }
        }

        [HttpGet("history")]
        public async Task<IActionResult> GetWatchHistory([FromQuery] int limit = 20)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Invalid user token" });
            }

            try
            {
                var history = await _watchProgressService.GetWatchHistory(userId, limit);
                return Ok(history);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Error retrieving watch history: {ex.Message}" });
            }
        }
    }
}

