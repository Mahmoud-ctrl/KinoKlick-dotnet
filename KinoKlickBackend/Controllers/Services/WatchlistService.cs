using Microsoft.EntityFrameworkCore;
using KinoKlickBackend.Data;

namespace KinoklickBackend.Services
{
    public interface IWatchlistService
    {
        Task<UserWatchlist> AddToWatchlist(int userId, int? movieId, int? seriesId);
        Task<bool> RemoveFromWatchlist(int userId, int? movieId, int? seriesId);
        Task<bool> IsInWatchlist(int userId, int? movieId, int? seriesId);
        Task<List<WatchlistItemDto>> GetWatchlist(int userId, int limit = 50);
    }

    public class WatchlistService : IWatchlistService
    {
        private readonly AppDbContext _context;

        public WatchlistService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<UserWatchlist> AddToWatchlist(int userId, int? movieId, int? seriesId)
        {
            // Check if already exists
            var existing = await _context.UserWatchlist
                .FirstOrDefaultAsync(w => 
                    w.UserId == userId && 
                    w.MovieId == movieId &&
                    w.SeriesId == seriesId);

            if (existing != null)
            {
                // Already in watchlist, just return it
                return existing;
            }

            var watchlistItem = new UserWatchlist
            {
                UserId = userId,
                MovieId = movieId,
                SeriesId = seriesId,
                AddedAt = DateTime.UtcNow
            };

            _context.UserWatchlist.Add(watchlistItem);
            await _context.SaveChangesAsync();

            return watchlistItem;
        }

        public async Task<bool> RemoveFromWatchlist(int userId, int? movieId, int? seriesId)
        {
            var watchlistItem = await _context.UserWatchlist
                .FirstOrDefaultAsync(w => 
                    w.UserId == userId && 
                    w.MovieId == movieId &&
                    w.SeriesId == seriesId);

            if (watchlistItem == null)
            {
                return false;
            }

            _context.UserWatchlist.Remove(watchlistItem);
            await _context.SaveChangesAsync();

            return true;
        }

        public async Task<bool> IsInWatchlist(int userId, int? movieId, int? seriesId)
        {
            return await _context.UserWatchlist
                .AnyAsync(w => 
                    w.UserId == userId && 
                    w.MovieId == movieId &&
                    w.SeriesId == seriesId);
        }

        public async Task<List<WatchlistItemDto>> GetWatchlist(int userId, int limit = 50)
        {
            var watchlistItems = await _context.UserWatchlist
                .Where(w => w.UserId == userId)
                .OrderByDescending(w => w.AddedAt)
                .Take(limit)
                .ToListAsync();

            var result = new List<WatchlistItemDto>();

            foreach (var item in watchlistItems)
            {
                if (item.MovieId.HasValue)
                {
                    var movie = await _context.Movies
                        .Where(m => m.Id == item.MovieId.Value)
                        .Select(m => new 
                        { 
                            m.Id, 
                            m.Title, 
                            m.PosterPath, 
                            m.Rating, 
                            m.Genres,
                            m.ReleaseDate
                        })
                        .FirstOrDefaultAsync();

                    if (movie != null)
                    {
                        result.Add(new WatchlistItemDto
                        {
                            Id = item.Id,
                            Type = "movie",
                            MovieId = movie.Id,
                            Title = movie.Title,
                            PosterPath = movie.PosterPath,
                            Rating = movie.Rating ?? 0,
                            Genres = movie.Genres,
                            ReleaseDate = movie.ReleaseDate?.ToString("yyyy-MM-dd"),
                            AddedAt = item.AddedAt
                        });
                    }
                }
                else if (item.SeriesId.HasValue)
                {
                    var series = await _context.Series
                        .Where(s => s.Id == item.SeriesId.Value)
                        .Select(s => new 
                        { 
                            s.Id, 
                            s.Title, 
                            s.PosterPath, 
                            s.Rating, 
                            s.Genres,
                            s.ReleaseDate
                        })
                        .FirstOrDefaultAsync();

                    if (series != null)
                    {
                        result.Add(new WatchlistItemDto
                        {
                            Id = item.Id,
                            Type = "series",
                            SeriesId = series.Id,
                            Title = series.Title,
                            PosterPath = series.PosterPath,
                            Rating = series.Rating ?? 0,
                            Genres = series.Genres,
                            ReleaseDate = series.ReleaseDate?.ToString("yyyy-MM-dd"),
                            AddedAt = item.AddedAt
                        });
                    }
                }
            }

            return result;
        }
    }
}
