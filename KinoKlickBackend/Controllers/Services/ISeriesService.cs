// Services/ISeriesService.cs
using KinoKlickBackend.DTOs;
using KinoKlickBackend.DTOs.Common;
using KinoKlickBackend.DTOs.QueryParameters;

namespace KinoKlickBackend.Services
{
    public interface ISeriesService
    {
        Task<SeriesHomePageDto> GetSeriesHomePageDataAsync();
        Task<SeriesDetailDto?> GetSeriesDetailAsync(int id);
        Task<PagedResult<SeriesSummaryDto>> GetSeriesAsync(MovieQueryParameters parameters);
        Task<SeasonDetailDto?> GetSeasonDetailAsync(int seriesId, int seasonNumber);
        Task<EpisodeDto?> GetEpisodeAsync(int seriesId, int seasonNumber, int episodeNumber);
    }
}