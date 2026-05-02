// Repositories/MovieRepository.cs
using Microsoft.EntityFrameworkCore;
using KinoKlickBackend.Data;
using KinoKlickBackend.Models;
using KinoKlickBackend.DTOs.QueryParameters;

namespace KinoKlickBackend.Repositories
{
    public class MovieRepository : IMovieRepository
    {
        private readonly AppDbContext _context;

        public MovieRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<Movie?> GetByIdAsync(int id)
        {
            return await _context.Movies
                .Where(m => m.Id == id && m.IsAvailable)
                .FirstOrDefaultAsync();
        }

        public async Task<(List<Movie> movies, int totalCount)> GetMoviesAsync(MovieQueryParameters parameters)
        {
            var query = _context.Movies.Where(m => m.IsAvailable);

            // Filter by genre
            if (!string.IsNullOrEmpty(parameters.Genre))
            {
                query = query.Where(m => m.Genres != null && m.Genres.Contains(parameters.Genre));
            }

            // Apply sorting - ADD "recent" case to match the default in MovieQueryParameters
            query = parameters.SortBy?.ToLower() switch
            {
                "rating" => query.OrderByDescending(m => m.Rating),
                "title" => query.OrderBy(m => m.Title),
                "release_date" => query.OrderByDescending(m => m.ReleaseDate),
                "recent" => query.OrderByDescending(m => m.ReleaseDate), // Add this case
                _ => query.OrderByDescending(m => m.ReleaseDate) // Default to latest first
            };

            var totalCount = await query.CountAsync();

            var movies = await query
                .Skip((parameters.Page - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return (movies, totalCount);
        }

        public async Task<(List<Movie> movies, int totalCount)> SearchMoviesAsync(string query, int page, int pageSize)
        {
            var moviesQuery = _context.Movies
                .Where(m => m.IsAvailable &&
                       m.Title != null &&
                       m.Title.ToLower().Contains(query.ToLower()));

            var totalCount = await moviesQuery.CountAsync();

            var movies = await moviesQuery
                .OrderByDescending(m => m.Rating)
                .ThenByDescending(m => m.ReleaseDate)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return (movies, totalCount);
        }

        public async Task<List<string>> GetMovieTitleSuggestionsAsync(string query, int limit)
        {
            return await _context.Movies
                .Where(m => m.IsAvailable &&
                       m.Title != null &&
                       m.Title.ToLower().Contains(query.ToLower()))
                .Select(m => new { m.Title, m.Rating })
                .Distinct()
                .OrderByDescending(m => m.Rating)
                .Take(limit)
                .Select(m => m.Title!)
                .ToListAsync();
        }

        public async Task<List<Movie>> GetMoviesByGenreAsync(string genre, int count)
        {
            return await _context.Movies
                .Where(m => m.IsAvailable &&
                       m.Genres != null &&
                       m.Genres.Contains(genre))
                .OrderByDescending(m => m.Rating)
                .ThenByDescending(m => m.ReleaseDate)
                .Take(count)
                .ToListAsync();
        }

        public async Task<List<string>> GetAllGenresAsync()
        {
            var allGenres = await _context.Movies
                .Where(m => m.IsAvailable && m.Genres != null)
                .Select(m => m.Genres!)
                .ToListAsync();

            var distinctGenres = allGenres
                .SelectMany(g => g.Split(',', StringSplitOptions.RemoveEmptyEntries))
                .Select(g => g.Trim())
                .Distinct()
                .OrderBy(g => g)
                .ToList();

            return distinctGenres;
        }

        public async Task<List<Movie>> GetRecommendedMoviesAsync(int movieId, int count)
        {
            // First, get the current movie to extract its genres
            var currentMovie = await _context.Movies
                .Where(m => m.Id == movieId && m.IsAvailable)
                .FirstOrDefaultAsync();

            if (currentMovie == null || string.IsNullOrEmpty(currentMovie.Genres))
            {
                // Fallback: return highest-rated movies if no genres found
                return await _context.Movies
                    .Where(m => m.IsAvailable && m.Id != movieId)
                    .OrderByDescending(m => m.Rating)
                    .ThenByDescending(m => m.ReleaseDate)
                    .Take(count)
                    .ToListAsync();
            }

            // Split genres and get the primary genre (first one)
            var genres = currentMovie.Genres.Split(',', StringSplitOptions.RemoveEmptyEntries)
                .Select(g => g.Trim())
                .ToList();

            var primaryGenre = genres.FirstOrDefault();

            if (string.IsNullOrEmpty(primaryGenre))
            {
                // Fallback if no valid genre
                return await _context.Movies
                    .Where(m => m.IsAvailable && m.Id != movieId)
                    .OrderByDescending(m => m.Rating)
                    .ThenByDescending(m => m.ReleaseDate)
                    .Take(count)
                    .ToListAsync();
            }

            // Get movies with matching genre, excluding the current movie
            var recommendedMovies = await _context.Movies
                .Where(m => m.IsAvailable && 
                    m.Id != movieId && 
                    m.Genres != null && 
                    m.Genres.Contains(primaryGenre))
                .OrderByDescending(m => m.Rating)
                .ThenByDescending(m => m.ReleaseDate)
                .Take(count)
                .ToListAsync();

            // If we don't have enough recommendations, fill with top-rated movies
            if (recommendedMovies.Count < count)
            {
                var additionalMovies = await _context.Movies
                    .Where(m => m.IsAvailable && 
                        m.Id != movieId && 
                        !recommendedMovies.Select(rm => rm.Id).Contains(m.Id))
                    .OrderByDescending(m => m.Rating)
                    .ThenByDescending(m => m.ReleaseDate)
                    .Take(count - recommendedMovies.Count)
                    .ToListAsync();

                recommendedMovies.AddRange(additionalMovies);
            }

            return recommendedMovies;
        }
    }
    
    
}