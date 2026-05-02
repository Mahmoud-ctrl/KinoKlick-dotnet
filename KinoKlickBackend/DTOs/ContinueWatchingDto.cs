// DTOs/ContinueWatchingDto.cs
using System;

namespace KinoKlickBackend.DTOs
{
    public class ContinueWatchingDto
    {
        public int Id { get; set; }
        public string Type { get; set; } = string.Empty; // "movie" or "episode"
        
        // Common fields
        public string? Title { get; set; }
        public string? PosterPath { get; set; }
        public int ProgressSeconds { get; set; }
        public int DurationSeconds { get; set; }
        public float ProgressPercentage { get; set; }
        public DateTime LastWatched { get; set; }
        
        // Movie-specific
        public int? MovieId { get; set; }
        
        // Episode-specific
        public int? EpisodeId { get; set; }
        public int? SeriesId { get; set; }
        public string? SeriesTitle { get; set; }
        public int? SeasonNumber { get; set; }
        public int? EpisodeNumber { get; set; }
    }
}