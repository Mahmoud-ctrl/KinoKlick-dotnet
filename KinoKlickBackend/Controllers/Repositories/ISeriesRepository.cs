// Repositories/ISeriesRepository.cs
using KinoKlickBackend.Models;
using KinoKlickBackend.DTOs.QueryParameters;

namespace KinoKlickBackend.Repositories
{
    public interface ISeriesRepository
    {
        Task<List<Series>> GetRecentSeriesAsync(int count);
        Task<List<Series>> GetTopRatedSeriesAsync(int count);
        Task<List<Series>> GetPopularSeriesAsync(int count);
        Task<Series?> GetByIdWithSeasonsAsync(int id);
        Task<(List<Series> series, int totalCount)> GetSeriesAsync(MovieQueryParameters parameters);
        Task<Season?> GetSeasonWithEpisodesAsync(int seriesId, int seasonNumber);
        Task<Episode?> GetEpisodeAsync(int seriesId, int seasonNumber, int episodeNumber);
        Task<(List<Series> series, int totalCount)> SearchSeriesAsync(string query, int page, int pageSize);
        Task<List<string>> GetSeriesTitleSuggestionsAsync(string query, int limit);
    }
}