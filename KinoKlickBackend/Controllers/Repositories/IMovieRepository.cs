// Repositories/IMovieRepository.cs
using KinoKlickBackend.Models;
using KinoKlickBackend.DTOs.QueryParameters;

namespace KinoKlickBackend.Repositories
{
    public interface IMovieRepository
    {
        Task<Movie?> GetByIdAsync(int id);
        Task<(List<Movie> movies, int totalCount)> GetMoviesAsync(MovieQueryParameters parameters);
        Task<(List<Movie> movies, int totalCount)> SearchMoviesAsync(string query, int page, int pageSize);
        Task<List<string>> GetMovieTitleSuggestionsAsync(string query, int limit);
        
        // Genre-based methods
        Task<List<Movie>> GetMoviesByGenreAsync(string genre, int count);
        Task<List<string>> GetAllGenresAsync();
        Task<List<Movie>> GetRecommendedMoviesAsync(int movieId, int count);
    }
}