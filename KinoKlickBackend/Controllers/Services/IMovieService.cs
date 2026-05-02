// Services/IMovieService.cs
using KinoKlickBackend.DTOs;
using KinoKlickBackend.DTOs.Common;
using KinoKlickBackend.DTOs.QueryParameters;

namespace KinoKlickBackend.Services
{
    public interface IMovieService
    {
        Task<HomePageDto> GetHomePageDataAsync();
        Task<MovieDetailDto?> GetMovieDetailAsync(int id);
        Task<PagedResult<MovieSummaryDto>> GetMoviesAsync(MovieQueryParameters parameters);
        Task<List<string>> GetAllGenresAsync();
        Task<List<MovieSummaryDto>> GetRecommendedMoviesAsync(int movieId, int count = 6);
    }
}