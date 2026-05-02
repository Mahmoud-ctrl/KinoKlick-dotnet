// Controllers/MoviesController.cs
using Microsoft.AspNetCore.Mvc;
using KinoKlickBackend.DTOs;
using KinoKlickBackend.DTOs.QueryParameters;
using KinoKlickBackend.Services;

namespace KinoKlickBackend.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class MoviesController : ControllerBase
    {
        private readonly IMovieService _movieService;
        private readonly ILogger<MoviesController> _logger;

        public MoviesController(IMovieService movieService, ILogger<MoviesController> logger)
        {
            _movieService = movieService;
            _logger = logger;
        }

        // GET: api/movies/home
        [HttpGet("home")]
        public async Task<ActionResult<HomePageDto>> GetHomePage()
        {
            try
            {
                var homePage = await _movieService.GetHomePageDataAsync();
                return Ok(homePage);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching home page data");
                return StatusCode(500, new { message = "Internal server error" });
            }
        }

        // GET: api/movies/genres
        [HttpGet("genres")]
        public async Task<ActionResult<IEnumerable<string>>> GetGenres()
        {
            try
            {
                var genres = await _movieService.GetAllGenresAsync();
                return Ok(genres);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching genres");
                return StatusCode(500, new { message = "Internal server error" });
            }
        }

        // GET: api/movies/5
        [HttpGet("{id}")]
        public async Task<ActionResult<MovieDetailDto>> GetMovie(int id)
        {
            try
            {
                var movie = await _movieService.GetMovieDetailAsync(id);

                if (movie == null)
                {
                    return NotFound(new { message = "Movie not found" });
                }

                return Ok(movie);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching movie with id {MovieId}", id);
                return StatusCode(500, new { message = "Internal server error" });
            }
        }

        // GET: api/movies?page=1&pageSize=20&genre=Action&sortBy=rating
        [HttpGet]
        public async Task<ActionResult<IEnumerable<MovieSummaryDto>>> GetMovies(
            [FromQuery] MovieQueryParameters parameters)
        {
            try
            {
                var result = await _movieService.GetMoviesAsync(parameters);

                // Add pagination headers
                Response.Headers.Append("X-Total-Count", result.TotalCount.ToString());
                Response.Headers.Append("X-Page", result.Page.ToString());
                Response.Headers.Append("X-Page-Size", result.PageSize.ToString());

                return Ok(result.Data);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching movies");
                return StatusCode(500, new { message = "Internal server error" });
            }
        }
        // GET: api/movies/5/recommended
        [HttpGet("{id}/recommended")]
        public async Task<ActionResult<IEnumerable<MovieSummaryDto>>> GetRecommendedMovies(
            int id, 
            [FromQuery] int count = 6)
        {
            try
            {
                var recommendations = await _movieService.GetRecommendedMoviesAsync(id, count);
                return Ok(recommendations);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error fetching recommended movies for movie {MovieId}", id);
                return StatusCode(500, new { message = "Internal server error" });
            }
        }
    }
}