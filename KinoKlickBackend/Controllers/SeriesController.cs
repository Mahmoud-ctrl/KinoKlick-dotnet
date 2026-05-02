// Controllers/SeriesController.cs
using Microsoft.AspNetCore.Mvc;
using KinoKlickBackend.DTOs;
using KinoKlickBackend.DTOs.QueryParameters;
using KinoKlickBackend.Services;

namespace KinoKlickBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SeriesController : ControllerBase
    {
        private readonly ISeriesService _seriesService;
        private readonly ILogger<SeriesController> _logger;

        public SeriesController(ISeriesService seriesService, ILogger<SeriesController> logger)
        {
            _seriesService = seriesService;
            _logger = logger;
        }

        // GET: api/series/home
        [HttpGet("home")]
        public async Task<ActionResult<SeriesHomePageDto>> GetSeriesHomePage()
        {
            try
            {
                var homePage = await _seriesService.GetSeriesHomePageDataAsync();
                return Ok(homePage);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching series home page data");
                return StatusCode(500, new { message = "Internal server error" });
            }
        }

        // GET: api/series/5
        [HttpGet("{id}")]
        public async Task<ActionResult<SeriesDetailDto>> GetSeries(int id)
        {
            try
            {
                var series = await _seriesService.GetSeriesDetailAsync(id);

                if (series == null)
                {
                    return NotFound(new { message = "Series not found" });
                }

                return Ok(series);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching series with id {SeriesId}", id);
                return StatusCode(500, new { message = "Internal server error" });
            }
        }

        // GET: api/series?page=1&pageSize=20&genre=Drama&sortBy=rating
        [HttpGet]
        public async Task<ActionResult<IEnumerable<SeriesSummaryDto>>> GetAllSeries(
            [FromQuery] MovieQueryParameters parameters)
        {
            try
            {
                var result = await _seriesService.GetSeriesAsync(parameters);

                Response.Headers.Append("X-Total-Count", result.TotalCount.ToString());
                Response.Headers.Append("X-Page", result.Page.ToString());
                Response.Headers.Append("X-Page-Size", result.PageSize.ToString());

                return Ok(result.Data);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching series");
                return StatusCode(500, new { message = "Internal server error" });
            }
        }

        // GET: api/series/5/seasons/1
        [HttpGet("{seriesId}/seasons/{seasonNumber}")]
        public async Task<ActionResult<SeasonDetailDto>> GetSeason(int seriesId, int seasonNumber)
        {
            try
            {
                var season = await _seriesService.GetSeasonDetailAsync(seriesId, seasonNumber);

                if (season == null)
                {
                    return NotFound(new { message = "Season not found" });
                }

                return Ok(season);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching season {SeasonNumber} for series {SeriesId}", seasonNumber, seriesId);
                return StatusCode(500, new { message = "Internal server error" });
            }
        }

        // GET: api/series/5/seasons/1/episodes/1
        [HttpGet("{seriesId}/seasons/{seasonNumber}/episodes/{episodeNumber}")]
        public async Task<ActionResult<EpisodeDto>> GetEpisode(int seriesId, int seasonNumber, int episodeNumber)
        {
            try
            {
                var episode = await _seriesService.GetEpisodeAsync(seriesId, seasonNumber, episodeNumber);

                if (episode == null)
                {
                    return NotFound(new { message = "Episode not found" });
                }

                return Ok(episode);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching episode S{SeasonNumber}E{EpisodeNumber} for series {SeriesId}", 
                    seasonNumber, episodeNumber, seriesId);
                return StatusCode(500, new { message = "Internal server error" });
            }
        }
    }
}