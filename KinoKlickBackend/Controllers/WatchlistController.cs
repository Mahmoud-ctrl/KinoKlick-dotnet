using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using KinoklickBackend.Services;

namespace KinoklickBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class WatchlistController : ControllerBase
    {
        private readonly IWatchlistService _watchlistService;

        public WatchlistController(IWatchlistService watchlistService)
        {
            _watchlistService = watchlistService;
        }

        [HttpPost("add")]
        public async Task<IActionResult> AddToWatchlist([FromBody] WatchlistDto dto)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Invalid user token" });
            }

            if (!dto.MovieId.HasValue && !dto.SeriesId.HasValue)
            {
                return BadRequest(new { message = "Either MovieId or SeriesId is required" });
            }

            if (dto.MovieId.HasValue && dto.SeriesId.HasValue)
            {
                return BadRequest(new { message = "Cannot add both movie and series at once" });
            }

            try
            {
                var result = await _watchlistService.AddToWatchlist(userId, dto.MovieId, dto.SeriesId);
                return Ok(new { message = "Added to watchlist", id = result.Id });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Error adding to watchlist: {ex.Message}" });
            }
        }

        [HttpDelete("remove")]
        public async Task<IActionResult> RemoveFromWatchlist([FromQuery] int? movieId, [FromQuery] int? seriesId)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Invalid user token" });
            }

            if (!movieId.HasValue && !seriesId.HasValue)
            {
                return BadRequest(new { message = "Either movieId or seriesId is required" });
            }

            try
            {
                var success = await _watchlistService.RemoveFromWatchlist(userId, movieId, seriesId);
                if (success)
                {
                    return Ok(new { message = "Removed from watchlist" });
                }
                return NotFound(new { message = "Item not found in watchlist" });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Error removing from watchlist: {ex.Message}" });
            }
        }

        [HttpGet("check")]
        public async Task<IActionResult> CheckInWatchlist([FromQuery] int? movieId, [FromQuery] int? seriesId)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Invalid user token" });
            }

            if (!movieId.HasValue && !seriesId.HasValue)
            {
                return BadRequest(new { message = "Either movieId or seriesId is required" });
            }

            try
            {
                var isInWatchlist = await _watchlistService.IsInWatchlist(userId, movieId, seriesId);
                return Ok(new { inWatchlist = isInWatchlist });
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Error checking watchlist: {ex.Message}" });
            }
        }

        [HttpGet("list")]
        public async Task<IActionResult> GetWatchlist([FromQuery] int limit = 50)
        {
            var userIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out var userId))
            {
                return Unauthorized(new { message = "Invalid user token" });
            }

            try
            {
                var watchlist = await _watchlistService.GetWatchlist(userId, limit);
                return Ok(watchlist);
            }
            catch (Exception ex)
            {
                return StatusCode(500, new { message = $"Error retrieving watchlist: {ex.Message}" });
            }
        }
    }
}
