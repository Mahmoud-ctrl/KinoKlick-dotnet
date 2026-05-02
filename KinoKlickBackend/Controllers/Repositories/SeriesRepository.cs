// Repositories/SeriesRepository.cs
using Microsoft.EntityFrameworkCore;
using KinoKlickBackend.Data;
using KinoKlickBackend.Models;
using KinoKlickBackend.DTOs.QueryParameters;

namespace KinoKlickBackend.Repositories
{
    public class SeriesRepository : ISeriesRepository
    {
        private readonly AppDbContext _context;

        public SeriesRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<List<Series>> GetRecentSeriesAsync(int count)
        {
            return await _context.Series
                .Where(s => s.ReleaseDate.HasValue && s.IsAvailable != false)
                .OrderByDescending(s => s.ReleaseDate)
                .Take(count)
                .ToListAsync();
        }

        public async Task<List<Series>> GetTopRatedSeriesAsync(int count)
        {
            return await _context.Series
                .Where(s => s.Rating.HasValue && s.IsAvailable != false)
                .OrderByDescending(s => s.Rating)
                .Take(count)
                .ToListAsync();
        }

        public async Task<List<Series>> GetPopularSeriesAsync(int count)
        {
            return await _context.Series
                .Where(s => s.IsAvailable != false)
                .OrderByDescending(s => s.Rating)
                .ThenByDescending(s => s.ReleaseDate)
                .Take(count)
                .ToListAsync();
        }

        public async Task<Series?> GetByIdWithSeasonsAsync(int id)
        {
            return await _context.Series
                .Where(s => s.IsAvailable != false)
                .Include(s => s.Seasons)
                    .ThenInclude(se => se.Episodes)
                .FirstOrDefaultAsync(s => s.Id == id);
        }

        public async Task<(List<Series> series, int totalCount)> GetSeriesAsync(MovieQueryParameters parameters)
        {
            var query = _context.Series
                .Where(s => s.IsAvailable != false)
                .AsQueryable();

            // Filter by genre
            if (!string.IsNullOrEmpty(parameters.Genre))
            {
                query = query.Where(s => s.Genres != null && s.Genres.Contains(parameters.Genre));
            }

            // Apply sorting
            query = parameters.SortBy?.ToLower() switch
            {
                "rating" => query.OrderByDescending(s => s.Rating),
                "title" => query.OrderBy(s => s.Title),
                "release_date" => query.OrderByDescending(s => s.ReleaseDate),
                _ => query.OrderByDescending(s => s.CreatedAt)
            };

            var totalCount = await query.CountAsync();
            
            var series = await query
                .Skip((parameters.Page - 1) * parameters.PageSize)
                .Take(parameters.PageSize)
                .ToListAsync();

            return (series, totalCount);
        }

        public async Task<Season?> GetSeasonWithEpisodesAsync(int seriesId, int seasonNumber)
        {
            return await _context.Seasons
                .Include(se => se.Series)
                .Include(se => se.Episodes)
                .Where(se => se.Series != null && se.Series.IsAvailable != false)
                .FirstOrDefaultAsync(se => se.SeriesId == seriesId && se.SeasonNumber == seasonNumber);
        }

        public async Task<Episode?> GetEpisodeAsync(int seriesId, int seasonNumber, int episodeNumber)
        {
            return await _context.Episodes
                .Include(e => e.Season)
                    .ThenInclude(s => s!.Series)
                .Where(e => e.Season != null && 
                           e.Season.Series != null && 
                           e.Season.Series.IsAvailable != false)
                .FirstOrDefaultAsync(e => 
                    e.SeriesId == seriesId && 
                    e.Season != null &&
                    e.Season.SeasonNumber == seasonNumber && 
                    e.EpisodeNumber == episodeNumber);
        }

        public async Task<(List<Series> series, int totalCount)> SearchSeriesAsync(string query, int page, int pageSize)
        {
            var seriesQuery = _context.Series
                .Where(s => s.Title != null && 
                       s.Title.ToLower().Contains(query.ToLower()) &&
                       s.IsAvailable != false);

            var totalCount = await seriesQuery.CountAsync();

            var series = await seriesQuery
                .OrderByDescending(s => s.Rating)
                .ThenByDescending(s => s.ReleaseDate)
                .Skip((page - 1) * pageSize)
                .Take(pageSize)
                .ToListAsync();

            return (series, totalCount);
        }

        public async Task<List<string>> GetSeriesTitleSuggestionsAsync(string query, int limit)
        {
            return await _context.Series
                .Where(s => s.Title != null && 
                       s.Title.ToLower().Contains(query.ToLower()) &&
                       s.IsAvailable != false)
                .Select(s => new { s.Title, s.Rating })
                .Distinct()
                .OrderByDescending(s => s.Rating)
                .Take(limit)
                .Select(s => s.Title!)
                .ToListAsync();
        }
    }
}