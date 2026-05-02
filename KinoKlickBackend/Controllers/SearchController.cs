// Controllers/SearchController.cs
using Microsoft.AspNetCore.Mvc;
using KinoKlickBackend.DTOs;
using KinoKlickBackend.DTOs.QueryParameters;
using KinoKlickBackend.Services;

namespace KinoKlickBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SearchController : ControllerBase
    {
        private readonly ISearchService _searchService;
        private readonly ILogger<SearchController> _logger;

        public SearchController(ISearchService searchService, ILogger<SearchController> logger)
        {
            _searchService = searchService;
            _logger = logger;
        }

        // GET: api/search?q=breaking&type=all&page=1&pageSize=20
        [HttpGet]
        public async Task<ActionResult<SearchResultsDto>> Search([FromQuery] SearchQueryParameters parameters)
        {
            try
            {
                // Validate search query
                if (!parameters.IsValid())
                {
                    return BadRequest(new { message = "Invalid search parameters" });
                }

                var results = await _searchService.SearchAsync(parameters);

                // Add pagination headers
                var totalCount = parameters.Type switch
                {
                    "movie" => results.MovieCount,
                    "series" => results.SeriesCount,
                    _ => results.MovieCount + results.SeriesCount
                };

                Response.Headers.Append("X-Total-Count", totalCount.ToString());
                Response.Headers.Append("X-Movie-Count", results.MovieCount.ToString());
                Response.Headers.Append("X-Series-Count", results.SeriesCount.ToString());
                Response.Headers.Append("X-Page", parameters.Page.ToString());
                Response.Headers.Append("X-Page-Size", parameters.PageSize.ToString());

                return Ok(results);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error searching for movies or series");
                return StatusCode(500, new { message = "Internal server error" });
            }
        }

        // GET: api/search/suggestions?q=break&limit=5
        [HttpGet("suggestions")]
        public async Task<ActionResult<SearchSuggestionsDto>> GetSuggestions(
            [FromQuery] string q, 
            [FromQuery] int limit = 5)
        {
            try
            {
                if (string.IsNullOrWhiteSpace(q) || q.Length < 2)
                {
                    return BadRequest(new { message = "Query must be at least 2 characters" });
                }

                if (limit < 1 || limit > 10)
                {
                    return BadRequest(new { message = "Limit must be between 1 and 10" });
                }

                var suggestions = await _searchService.GetSearchSuggestionsAsync(q, limit);
                return Ok(suggestions);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error getting search suggestions");
                return StatusCode(500, new { message = "Internal server error" });
            }
        }
    }
}