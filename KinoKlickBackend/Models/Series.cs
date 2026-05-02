
// Models/Series.cs
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KinoKlickBackend.Models
{
    [Table("series")]
    public class Series
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Required]
        [Column("title")]
        [MaxLength(500)]
        public string Title { get; set; } = string.Empty; // FIXED

        [Column("overview")]
        public string? Overview { get; set; }

        [Column("genres")]
        [MaxLength(500)]
        public string? Genres { get; set; }

        [Column("release_date")]
        public DateTime? ReleaseDate { get; set; }

        [Column("rating")]
        public float? Rating { get; set; }

        [Column("poster_path")]
        [MaxLength(500)]
        public string? PosterPath { get; set; }

        [Column("top_billed_cast")]
        public string? TopBilledCast { get; set; }

        [Column("cast_images")]
        public string? CastImages { get; set; }

        [Column("top_billed_cast_names")]
        public string? TopBilledCastNames { get; set; }

        [Column("trailer_link")]
        [MaxLength(500)]
        public string? TrailerLink { get; set; }

        [Column("created_at")]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        [Column("is_available")]
        public bool? IsAvailable { get; set; } = true;

        // Navigation properties
        public ICollection<Season> Seasons { get; set; } = new List<Season>(); // FIXED
    }

    [Table("seasons")]
    public class Season
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Required]
        [Column("series_id")]
        public int SeriesId { get; set; }

        [Required]
        [Column("season_number")]
        public int SeasonNumber { get; set; }

        [Column("created_at")]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation properties
        [ForeignKey("SeriesId")]
        public Series? Series { get; set; }
        
        public ICollection<Episode> Episodes { get; set; } = new List<Episode>(); // FIXED
    }

    [Table("episodes")]
    public class Episode
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Required]
        [Column("series_id")]
        public int SeriesId { get; set; }

        [Required]
        [Column("season_id")]
        public int SeasonId { get; set; }

        [Required]
        [Column("episode_number")]
        public int EpisodeNumber { get; set; }

        [Column("title")]
        [MaxLength(500)]
        public string? Title { get; set; }

        [Column("overview")]
        public string? Overview { get; set; }

        [Column("release_date")]
        public DateTime? ReleaseDate { get; set; }

        [Column("rating")]
        public float? Rating { get; set; }

        [Column("poster_path")]
        [MaxLength(500)]
        public string? PosterPath { get; set; }

        [Column("created_at")]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        // Navigation properties
        [ForeignKey("SeriesId")]
        public Series? Series { get; set; }

        [ForeignKey("SeasonId")]
        public Season? Season { get; set; }
    }
}