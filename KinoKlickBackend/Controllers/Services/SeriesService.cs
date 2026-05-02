// Services/SeriesService.cs
using KinoKlickBackend.DTOs;
using KinoKlickBackend.DTOs.Common;
using KinoKlickBackend.DTOs.QueryParameters;
using KinoKlickBackend.Repositories;
using KinoKlickBackend.Configuration;
using KinoKlickBackend.Models;

namespace KinoKlickBackend.Services
{
    public class SeriesService : ISeriesService
    {
        private readonly ISeriesRepository _seriesRepository;
        private readonly IEmbedUrlService _embedUrlService;

        public SeriesService(ISeriesRepository seriesRepository, IEmbedUrlService embedUrlService)
        {
            _seriesRepository = seriesRepository;
            _embedUrlService = embedUrlService;
        }

        public async Task<SeriesHomePageDto> GetSeriesHomePageDataAsync()
        {
            var recentSeries = await _seriesRepository.GetRecentSeriesAsync(10);
            var topRatedSeries = await _seriesRepository.GetTopRatedSeriesAsync(10);
            var popularSeries = await _seriesRepository.GetPopularSeriesAsync(10);

            return new SeriesHomePageDto
            {
                RecentSeries = MapToSeriesSummaryList(recentSeries),
                TopRatedSeries = MapToSeriesSummaryList(topRatedSeries),
                PopularSeries = MapToSeriesSummaryList(popularSeries)
            };
        }

        public async Task<SeriesDetailDto?> GetSeriesDetailAsync(int id)
        {
            var series = await _seriesRepository.GetByIdWithSeasonsAsync(id);

            if (series == null)
                return null;

            return new SeriesDetailDto
            {
                Id = series.Id,
                Title = series.Title,
                Overview = series.Overview,
                Genres = series.Genres,
                ReleaseDate = series.ReleaseDate,
                Rating = series.Rating,
                PosterPath = series.PosterPath,
                TopBilledCast = series.TopBilledCast,
                CastImages = series.CastImages,
                TopBilledCastNames = series.TopBilledCastNames,
                TrailerLink = series.TrailerLink,
                Seasons = series.Seasons?
                    .OrderBy(se => se.SeasonNumber)
                    .Select(se => new SeasonSummaryDto
                    {
                        Id = se.Id,
                        SeriesId = se.SeriesId,
                        SeasonNumber = se.SeasonNumber,
                        EpisodeCount = se.Episodes?.Count ?? 0
                    })
                    .ToList()
            };
        }

        public async Task<PagedResult<SeriesSummaryDto>> GetSeriesAsync(MovieQueryParameters parameters)
        {
            var (series, totalCount) = await _seriesRepository.GetSeriesAsync(parameters);

            return new PagedResult<SeriesSummaryDto>
            {
                Data = MapToSeriesSummaryList(series),
                TotalCount = totalCount,
                Page = parameters.Page,
                PageSize = parameters.PageSize
            };
        }

        public async Task<SeasonDetailDto?> GetSeasonDetailAsync(int seriesId, int seasonNumber)
        {
            var season = await _seriesRepository.GetSeasonWithEpisodesAsync(seriesId, seasonNumber);

            if (season == null)
                return null;

            return new SeasonDetailDto
            {
                Id = season.Id,
                SeriesId = season.SeriesId,
                SeasonNumber = season.SeasonNumber,
                SeriesTitle = season.Series?.Title,
                Episodes = season.Episodes?
                    .OrderBy(e => e.EpisodeNumber)
                    .Select(e => new EpisodeDto
                    {
                        Id = e.Id,
                        SeriesId = e.SeriesId,
                        SeasonId = e.SeasonId,
                        EpisodeNumber = e.EpisodeNumber,
                        Title = e.Title,
                        Overview = e.Overview,
                        ReleaseDate = e.ReleaseDate,
                        Rating = e.Rating,
                        PosterPath = e.PosterPath,
                        EmbedUrls = _embedUrlService.GetEpisodeEmbedUrls(seriesId, seasonNumber, e.EpisodeNumber)
                    })
                    .ToList()
            };
        }

        public async Task<EpisodeDto?> GetEpisodeAsync(int seriesId, int seasonNumber, int episodeNumber)
        {
            var episode = await _seriesRepository.GetEpisodeAsync(seriesId, seasonNumber, episodeNumber);

            if (episode == null)
                return null;

            return new EpisodeDto
            {
                Id = episode.Id,
                SeriesId = episode.SeriesId,
                SeasonId = episode.SeasonId,
                EpisodeNumber = episode.EpisodeNumber,
                Title = episode.Title,
                Overview = episode.Overview,
                ReleaseDate = episode.ReleaseDate,
                Rating = episode.Rating,
                PosterPath = episode.PosterPath,
                EmbedUrls = _embedUrlService.GetEpisodeEmbedUrls(seriesId, seasonNumber, episodeNumber)
            };
        }

        private List<SeriesSummaryDto> MapToSeriesSummaryList(List<Series> series)
        {
            return series.Select(s => new SeriesSummaryDto
            {
                Id = s.Id,
                Title = s.Title,
                Genres = s.Genres,
                ReleaseDate = s.ReleaseDate,
                Rating = s.Rating,
                PosterPath = s.PosterPath
            }).ToList();
        }
    }
}