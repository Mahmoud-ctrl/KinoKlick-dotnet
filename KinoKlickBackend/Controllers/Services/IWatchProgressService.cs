using Microsoft.EntityFrameworkCore;
using KinoKlickBackend.Data;
using KinoKlickBackend.DTOs;

namespace KinoklickBackend.Services
{
    public interface IWatchProgressService
    {
        Task<WatchProgress?> GetProgress(int userId, int? movieId, int? episodeId);
        Task<WatchProgress> UpdateProgress(int userId, int? movieId, int? episodeId, int progressSeconds, int durationSeconds);
        Task<List<ContinueWatchingDto>> GetContinueWatching(int userId, int limit = 10);
        Task<List<ContinueWatchingDto>> GetWatchHistory(int userId, int limit = 20);
    }

    public class WatchProgressService : IWatchProgressService
    {
        private readonly AppDbContext _context;

        public WatchProgressService(AppDbContext context)
        {
            _context = context;
        }

        public async Task<WatchProgress?> GetProgress(int userId, int? movieId, int? episodeId)
        {
            return await _context.WatchProgress
                .FirstOrDefaultAsync(p => 
                    p.UserId == userId && 
                    p.MovieId == movieId &&
                    p.EpisodeId == episodeId);
        }

        public async Task<WatchProgress> UpdateProgress(int userId, int? movieId, int? episodeId, int progressSeconds, int durationSeconds)
        {
            var progress = await _context.WatchProgress
                .FirstOrDefaultAsync(p => 
                    p.UserId == userId && 
                    p.MovieId == movieId &&
                    p.EpisodeId == episodeId);

            // Mark as completed if watched 90% or more
            var completed = progressSeconds >= (durationSeconds * 0.9);

            if (progress == null)
            {
                progress = new WatchProgress
                {
                    UserId = userId,
                    MovieId = movieId,
                    EpisodeId = episodeId,
                    ProgressSeconds = progressSeconds,
                    DurationSeconds = durationSeconds,
                    LastWatched = DateTime.UtcNow,
                    Completed = completed
                };
                _context.WatchProgress.Add(progress);
            }
            else
            {
                progress.ProgressSeconds = progressSeconds;
                progress.DurationSeconds = durationSeconds;
                progress.LastWatched = DateTime.UtcNow;
                progress.Completed = completed;
            }

            await _context.SaveChangesAsync();
            return progress;
        }

        public async Task<List<ContinueWatchingDto>> GetContinueWatching(int userId, int limit = 10)
        {
            var progressList = await _context.WatchProgress
                .Where(p => p.UserId == userId && !p.Completed && p.ProgressSeconds > 30)
                .OrderByDescending(p => p.LastWatched)
                .Take(limit)
                .ToListAsync();

            var result = new List<ContinueWatchingDto>();

            foreach (var progress in progressList)
            {
                ContinueWatchingDto dto;

                if (progress.MovieId.HasValue)
                {
                    // Fetch movie details
                    var movie = await _context.Movies
                        .Where(m => m.Id == progress.MovieId.Value)
                        .Select(m => new { m.Id, m.Title, m.PosterPath, m.Duration })
                        .FirstOrDefaultAsync();

                    if (movie != null)
                    {
                        var durationSec = progress.DurationSeconds ?? 0;
                        dto = new ContinueWatchingDto
                        {
                            Id = progress.Id,
                            Type = "movie",
                            MovieId = movie.Id,
                            Title = movie.Title,
                            PosterPath = movie.PosterPath,
                            ProgressSeconds = progress.ProgressSeconds,
                            DurationSeconds = durationSec,
                            ProgressPercentage = durationSec > 0 
                                ? (float)progress.ProgressSeconds / durationSec * 100 
                                : 0,
                            LastWatched = progress.LastWatched
                        };
                        result.Add(dto);
                    }
                }
                else if (progress.EpisodeId.HasValue)
                {
                    // Fetch episode details with series info
                    var episode = await _context.Episodes
                        .Where(e => e.Id == progress.EpisodeId.Value)
                        .Select(e => new 
                        { 
                            e.Id, 
                            e.Title, 
                            e.PosterPath,
                            e.SeriesId,
                            SeriesTitle = e.Series != null ? e.Series.Title : null,
                            SeriesPoster = e.Series != null ? e.Series.PosterPath : null,
                            SeasonNumber = e.Season != null ? (int?)e.Season.SeasonNumber : null,
                            EpisodeNumber = (int?)e.EpisodeNumber
                        })
                        .FirstOrDefaultAsync();

                    if (episode != null)
                    {
                        var durationSec = progress.DurationSeconds ?? 0;
                        dto = new ContinueWatchingDto
                        {
                            Id = progress.Id,
                            Type = "episode",
                            EpisodeId = episode.Id,
                            SeriesId = episode.SeriesId,
                            Title = episode.Title,
                            SeriesTitle = episode.SeriesTitle,
                            PosterPath = episode.PosterPath ?? episode.SeriesPoster,
                            SeasonNumber = episode.SeasonNumber,
                            EpisodeNumber = episode.EpisodeNumber,
                            ProgressSeconds = progress.ProgressSeconds,
                            DurationSeconds = durationSec,
                            ProgressPercentage = durationSec > 0 
                                ? (float)progress.ProgressSeconds / durationSec * 100 
                                : 0,
                            LastWatched = progress.LastWatched
                        };
                        result.Add(dto);
                    }
                }
            }

            return result;
        }

        public async Task<List<ContinueWatchingDto>> GetWatchHistory(int userId, int limit = 20)
        {
            var progressList = await _context.WatchProgress
                .Where(p => p.UserId == userId)
                .OrderByDescending(p => p.LastWatched)
                .Take(limit)
                .ToListAsync();

            var result = new List<ContinueWatchingDto>();

            foreach (var progress in progressList)
            {
                ContinueWatchingDto dto;

                if (progress.MovieId.HasValue)
                {
                    var movie = await _context.Movies
                        .Where(m => m.Id == progress.MovieId.Value)
                        .Select(m => new { m.Id, m.Title, m.PosterPath, m.Duration })
                        .FirstOrDefaultAsync();

                    if (movie != null)
                    {
                        var durationSec = progress.DurationSeconds ?? 0;
                        dto = new ContinueWatchingDto
                        {
                            Id = progress.Id,
                            Type = "movie",
                            MovieId = movie.Id,
                            Title = movie.Title,
                            PosterPath = movie.PosterPath,
                            ProgressSeconds = progress.ProgressSeconds,
                            DurationSeconds = durationSec,
                            ProgressPercentage = durationSec > 0 
                                ? (float)progress.ProgressSeconds / durationSec * 100 
                                : 0,
                            LastWatched = progress.LastWatched
                        };
                        result.Add(dto);
                    }
                }
                else if (progress.EpisodeId.HasValue)
                {
                    var episode = await _context.Episodes
                        .Where(e => e.Id == progress.EpisodeId.Value)
                        .Select(e => new 
                        { 
                            e.Id, 
                            e.Title, 
                            e.PosterPath,
                            e.SeriesId,
                            SeriesTitle = e.Series != null ? e.Series.Title : null,
                            SeriesPoster = e.Series != null ? e.Series.PosterPath : null,
                            SeasonNumber = e.Season != null ? (int?)e.Season.SeasonNumber : null,
                            EpisodeNumber = (int?)e.EpisodeNumber
                        })
                        .FirstOrDefaultAsync();

                    if (episode != null)
                    {
                        var durationSec = progress.DurationSeconds ?? 0;
                        dto = new ContinueWatchingDto
                        {
                            Id = progress.Id,
                            Type = "episode",
                            EpisodeId = episode.Id,
                            SeriesId = episode.SeriesId,
                            Title = episode.Title,
                            SeriesTitle = episode.SeriesTitle,
                            PosterPath = episode.PosterPath ?? episode.SeriesPoster,
                            SeasonNumber = episode.SeasonNumber,
                            EpisodeNumber = episode.EpisodeNumber,
                            ProgressSeconds = progress.ProgressSeconds,
                            DurationSeconds = durationSec,
                            ProgressPercentage = durationSec > 0 
                                ? (float)progress.ProgressSeconds / durationSec * 100 
                                : 0,
                            LastWatched = progress.LastWatched
                        };
                        result.Add(dto);
                    }
                }
            }

            return result;
        }
    }
}