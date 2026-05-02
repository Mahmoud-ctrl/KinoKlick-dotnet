
// DTOs/WatchlistDto.cs
namespace KinoklickBackend.Services
{
    public class WatchlistDto
    {
        public int? MovieId { get; set; }
        public int? SeriesId { get; set; }
    }

    public class WatchlistItemDto
    {
        public int Id { get; set; }
        public string Type { get; set; } = string.Empty; // "movie" or "series"
        public int? MovieId { get; set; }
        public int? SeriesId { get; set; }
        public string? Title { get; set; }
        public string? PosterPath { get; set; }
        public float Rating { get; set; }
        public string? Genres { get; set; }
        public string? ReleaseDate { get; set; }
        public DateTime AddedAt { get; set; }
    }
}