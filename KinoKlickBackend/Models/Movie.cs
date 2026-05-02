// Models/Movie.cs
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace KinoKlickBackend.Models
{
    [Table("movies")]
    public class Movie
    {
        [Key]
        [Column("id")]
        public int Id { get; set; }

        [Required]
        [Column("title")]
        [MaxLength(500)]
        public string Title { get; set; } = string.Empty;

        [Column("genres")]
        [MaxLength(500)]
        public string? Genres { get; set; }

        [Column("release_date")]
        public DateTime? ReleaseDate { get; set; }

        [Column("rating")]
        public float? Rating { get; set; }

        [Column("duration")]
        [MaxLength(50)]
        public string? Duration { get; set; }

        [Column("overview")]
        public string? Overview { get; set; }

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

        [Column("background_image")]
        [MaxLength(500)]
        public string? BackgroundImage { get; set; }

        [Column("is_available")]
        public bool IsAvailable { get; set; } = true;

        [Column("created_at")]
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
