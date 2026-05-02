// DTOs/MovieDTOs.cs
using System;
using System.Collections.Generic;

namespace KinoKlickBackend.DTOs
{
    // For list views (homepage, search results)
    public class MovieSummaryDto
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? Genres { get; set; }
        public DateTime? ReleaseDate { get; set; }
        public float? Rating { get; set; }
        public string? PosterPath { get; set; }
        public string? Duration { get; set; }
        public string? Overview { get; set; }
    }

    // For detailed movie view
    public class MovieDetailDto
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? Genres { get; set; }
        public DateTime? ReleaseDate { get; set; }
        public float? Rating { get; set; }
        public string? Duration { get; set; }
        public string? Overview { get; set; }
        public string? PosterPath { get; set; }
        public string? TopBilledCast { get; set; }
        public string? CastImages { get; set; }
        public string? TopBilledCastNames { get; set; }
        public string? TrailerLink { get; set; }
        public string? BackgroundImage { get; set; }
        public required Dictionary<string, string> EmbedUrls { get; set; }
    }

    public class HomePageDto
    {
        public List<MovieSummaryDto>? Featured { get; set; }
        public List<GenreCategoryDto> GenreCategories { get; set; } = new();
    }

    public class GenreCategoryDto
    {
        public string Genre { get; set; } = string.Empty;
        public List<MovieSummaryDto> Movies { get; set; } = new();
    }
}