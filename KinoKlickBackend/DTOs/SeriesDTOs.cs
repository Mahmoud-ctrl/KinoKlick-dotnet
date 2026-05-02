// DTOs/SeriesDTOs.cs
using System;
using System.Collections.Generic;

namespace KinoKlickBackend.DTOs
{
    public class SeriesSummaryDto
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? Genres { get; set; }
        public DateTime? ReleaseDate { get; set; }
        public float? Rating { get; set; }
        public string? PosterPath { get; set; }
    }

    // For detailed series view
    public class SeriesDetailDto
    {
        public int Id { get; set; }
        public string? Title { get; set; }
        public string? Overview { get; set; }
        public string? Genres { get; set; }
        public DateTime? ReleaseDate { get; set; }
        public float? Rating { get; set; }
        public string? PosterPath { get; set; }
        public string? TopBilledCast { get; set; }
        public string? CastImages { get; set; }
        public string? TopBilledCastNames { get; set; }
        public string? TrailerLink { get; set; }
        public List<SeasonSummaryDto>? Seasons { get; set; }
    }

    // Season summary
    public class SeasonSummaryDto
    {
        public int Id { get; set; }
        public int SeriesId { get; set; }
        public int SeasonNumber { get; set; }
        public int EpisodeCount { get; set; }
    }

    // Season detail
    public class SeasonDetailDto
    {
        public int Id { get; set; }
        public int SeriesId { get; set; }
        public int SeasonNumber { get; set; }
        public string? SeriesTitle { get; set; }
        public List<EpisodeDto>? Episodes { get; set; }
    }

    // Episode
    public class EpisodeDto
    {
        public int Id { get; set; }
        public int SeriesId { get; set; }
        public int SeasonId { get; set; }
        public int EpisodeNumber { get; set; }
        public string? Title { get; set; }
        public string? Overview { get; set; }
        public DateTime? ReleaseDate { get; set; }
        public float? Rating { get; set; }
        public string? PosterPath { get; set; }
        public Dictionary<string, string>? EmbedUrls { get; set; }
    }

    // For series homepage response
    public class SeriesHomePageDto
    {
        public List<SeriesSummaryDto>? RecentSeries { get; set; }
        public List<SeriesSummaryDto>? TopRatedSeries { get; set; }
        public List<SeriesSummaryDto>? PopularSeries { get; set; }
    }
}