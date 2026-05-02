// Services/SearchService.cs
using KinoKlickBackend.DTOs;
using KinoKlickBackend.DTOs.QueryParameters;
using KinoKlickBackend.Repositories;
using KinoKlickBackend.Models;

namespace KinoKlickBackend.Services
{
    public class SearchService : ISearchService
    {
        private readonly IMovieRepository _movieRepository;
        private readonly ISeriesRepository _seriesRepository;

        public SearchService(IMovieRepository movieRepository, ISeriesRepository seriesRepository)
        {
            _movieRepository = movieRepository;
            _seriesRepository = seriesRepository;
        }

        public async Task<SearchResultsDto> SearchAsync(SearchQueryParameters parameters)
        {
            var results = new SearchResultsDto
            {
                Query = parameters.Query,
                Type = parameters.Type,
                Movies = new List<MovieSummaryDto>(),
                Series = new List<SeriesSummaryDto>(),
                MovieCount = 0,
                SeriesCount = 0
            };

            // Search Movies
            if (parameters.Type == "all" || parameters.Type == "movie")
            {
                var moviePageSize = parameters.Type == "all" ? parameters.PageSize / 2 : parameters.PageSize;
                var (movies, movieCount) = await _movieRepository.SearchMoviesAsync(
                    parameters.Query, 
                    parameters.Page, 
                    moviePageSize
                );

                results.Movies = MapToMovieSummaryList(movies);
                results.MovieCount = movieCount;
            }

            // Search Series
            if (parameters.Type == "all" || parameters.Type == "series")
            {
                var seriesPageSize = parameters.Type == "all" ? parameters.PageSize / 2 : parameters.PageSize;
                var (series, seriesCount) = await _seriesRepository.SearchSeriesAsync(
                    parameters.Query,
                    parameters.Page,
                    seriesPageSize
                );

                results.Series = MapToSeriesSummaryList(series);
                results.SeriesCount = seriesCount;
            }

            return results;
        }

        public async Task<SearchSuggestionsDto> GetSearchSuggestionsAsync(string query, int limit)
        {
            var movieSuggestions = await _movieRepository.GetMovieTitleSuggestionsAsync(query, limit);
            var seriesSuggestions = await _seriesRepository.GetSeriesTitleSuggestionsAsync(query, limit);

            return new SearchSuggestionsDto
            {
                Query = query,
                MovieSuggestions = movieSuggestions,
                SeriesSuggestions = seriesSuggestions
            };
        }

        private List<MovieSummaryDto> MapToMovieSummaryList(List<Movie> movies)
        {
            return movies.Select(m => new MovieSummaryDto
            {
                Id = m.Id,
                Title = m.Title,
                Genres = m.Genres,
                ReleaseDate = m.ReleaseDate,
                Rating = m.Rating,
                PosterPath = m.PosterPath,
                Duration = m.Duration
            }).ToList();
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