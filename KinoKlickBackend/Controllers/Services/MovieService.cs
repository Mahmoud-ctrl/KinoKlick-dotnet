// Services/MovieService.cs
using KinoKlickBackend.DTOs;
using KinoKlickBackend.DTOs.Common;
using KinoKlickBackend.DTOs.QueryParameters;
using KinoKlickBackend.Repositories;
using KinoKlickBackend.Configuration;
using KinoKlickBackend.Models;

namespace KinoKlickBackend.Services
{
    public class MovieService : IMovieService
    {
        private readonly IMovieRepository _movieRepository;
        private readonly IEmbedUrlService _embedUrlService;

        // Configure which genres to display on home page and how many movies per genre
        private readonly List<string> _homePageGenres = new()
        {
            "Action",
            "Comedy",
            "Drama",
            "Horror",
            "Science Fiction",
            "Thriller",
            "Romance",
            "Animation"
        };
        private const int MoviesPerGenre = 10;

        public MovieService(IMovieRepository movieRepository, IEmbedUrlService embedUrlService)
        {
            _movieRepository = movieRepository;
            _embedUrlService = embedUrlService;
        }

        public async Task<HomePageDto> GetHomePageDataAsync()
        {
            var genreCategories = new List<GenreCategoryDto>();

            // Fetch movies for each genre
            foreach (var genre in _homePageGenres)
            {
                var movies = await _movieRepository.GetMoviesByGenreAsync(genre, MoviesPerGenre);

                if (movies.Any())
                {
                    genreCategories.Add(new GenreCategoryDto
                    {
                        Genre = genre,
                        Movies = MapToMovieSummaryList(movies)
                    });
                }
            }
            
            var allMovies = genreCategories.SelectMany(g => g.Movies).ToList();
            var featured = allMovies
            .OrderByDescending(m => m.Rating)
            .Take(5) // for example, top 5
            .ToList();

            return new HomePageDto
            {
                Featured = featured,
                GenreCategories = genreCategories,
                
            };
        }

        public async Task<List<string>> GetAllGenresAsync()
        {
            return await _movieRepository.GetAllGenresAsync();
        }

        public async Task<MovieDetailDto?> GetMovieDetailAsync(int id)
        {
            var movie = await _movieRepository.GetByIdAsync(id);

            if (movie == null)
                return null;

            return new MovieDetailDto
            {
                Id = movie.Id,
                Title = movie.Title,
                Genres = movie.Genres,
                ReleaseDate = movie.ReleaseDate,
                Rating = movie.Rating,
                Duration = movie.Duration,
                Overview = movie.Overview,
                PosterPath = movie.PosterPath,
                TopBilledCast = movie.TopBilledCast,
                CastImages = movie.CastImages,
                TopBilledCastNames = movie.TopBilledCastNames,
                TrailerLink = movie.TrailerLink,
                BackgroundImage = movie.BackgroundImage,
                EmbedUrls = _embedUrlService.GetMovieEmbedUrls(movie.Id)
            };
        }

        public async Task<PagedResult<MovieSummaryDto>> GetMoviesAsync(MovieQueryParameters parameters)
        {
            var (movies, totalCount) = await _movieRepository.GetMoviesAsync(parameters);

            return new PagedResult<MovieSummaryDto>
            {
                Data = MapToMovieSummaryList(movies),
                TotalCount = totalCount,
                Page = parameters.Page,
                PageSize = parameters.PageSize
            };
        }

        // Helper method to map Movie entities to MovieSummaryDto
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
                Duration = m.Duration,
                Overview = m.Overview
            }).ToList();
        }

        public async Task<List<MovieSummaryDto>> GetRecommendedMoviesAsync(int movieId, int count = 6)
        {
            var movies = await _movieRepository.GetRecommendedMoviesAsync(movieId, count);
            return MapToMovieSummaryList(movies);
        }
    }
}