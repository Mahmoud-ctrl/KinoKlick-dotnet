// Data/AppDbContext.cs
using Microsoft.EntityFrameworkCore;
using KinoKlickBackend.Models;
using KinoklickBackend.Models;

namespace KinoKlickBackend.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<Movie> Movies { get; set; }
        public DbSet<Series> Series { get; set; }
        public DbSet<Season> Seasons { get; set; }
        public DbSet<Episode> Episodes { get; set; }
        public DbSet<User> Users { get; set; }
        public DbSet<WatchProgress> WatchProgress { get; set; }
        public DbSet<UserWatchlist> UserWatchlist { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // Movie configurations
            modelBuilder.Entity<Movie>(entity =>
            {
                entity.HasIndex(e => e.Rating).IsDescending();
                entity.HasIndex(e => e.CreatedAt).IsDescending(); // ADDED INDEX
                entity.HasIndex(e => e.IsAvailable);
                entity.HasIndex(e => e.Title); // ADDED INDEX for search performance
            });

            // Series configurations
            modelBuilder.Entity<Series>(entity =>
            {
                entity.HasIndex(e => e.Rating).IsDescending();
                entity.HasIndex(e => e.CreatedAt).IsDescending(); // ADDED INDEX
                entity.HasIndex(e => e.Title); // ADDED INDEX for search performance
                
                entity.HasMany(s => s.Seasons)
                      .WithOne(se => se.Series)
                      .HasForeignKey(se => se.SeriesId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // Season configurations
            modelBuilder.Entity<Season>(entity =>
            {
                entity.HasIndex(e => e.SeriesId);
                entity.HasIndex(e => new { e.SeriesId, e.SeasonNumber }).IsUnique();
                
                entity.HasMany(se => se.Episodes)
                      .WithOne(e => e.Season)
                      .HasForeignKey(e => e.SeasonId)
                      .OnDelete(DeleteBehavior.Cascade);
            });

            // Episode configurations
            modelBuilder.Entity<Episode>(entity =>
            {
                entity.HasIndex(e => e.SeriesId);
                entity.HasIndex(e => e.SeasonId);
                entity.HasIndex(e => new { e.SeriesId, e.SeasonId, e.EpisodeNumber }).IsUnique();
                entity.HasIndex(e => new { e.SeasonId, e.EpisodeNumber }); // ADDED for better query performance
            });

            modelBuilder.Entity<User>(entity =>
            {
                entity.ToTable("users");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.Username).HasColumnName("username").HasMaxLength(50).IsRequired();
                entity.Property(e => e.Email).HasColumnName("email").HasMaxLength(100).IsRequired();
                entity.Property(e => e.PasswordHash).HasColumnName("password_hash").IsRequired();
                entity.Property(e => e.CreatedAt).HasColumnName("created_at");
                entity.Property(e => e.LastLogin).HasColumnName("last_login");
                entity.Property(e => e.IsActive).HasColumnName("is_active");

                entity.HasIndex(e => e.Username).IsUnique();
                entity.HasIndex(e => e.Email).IsUnique();
            });

            modelBuilder.Entity<WatchProgress>(entity =>
            {
                entity.ToTable("watch_progress");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.UserId).HasColumnName("user_id");
                entity.Property(e => e.MovieId).HasColumnName("movie_id");
                entity.Property(e => e.SeriesId).HasColumnName("series_id");
                entity.Property(e => e.EpisodeId).HasColumnName("episode_id");
                entity.Property(e => e.ProgressSeconds).HasColumnName("progress_seconds");
                entity.Property(e => e.DurationSeconds).HasColumnName("duration_seconds");
                entity.Property(e => e.LastWatched).HasColumnName("last_watched");
                entity.Property(e => e.Completed).HasColumnName("completed");

                entity.HasIndex(e => e.UserId);
            });
            
            modelBuilder.Entity<UserWatchlist>(entity =>
            {
                entity.ToTable("user_watchlist");
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasColumnName("id");
                entity.Property(e => e.UserId).HasColumnName("user_id");
                entity.Property(e => e.MovieId).HasColumnName("movie_id");
                entity.Property(e => e.SeriesId).HasColumnName("series_id");
                entity.Property(e => e.AddedAt).HasColumnName("added_at");
                
                entity.HasIndex(e => e.UserId);
                entity.HasIndex(e => new { e.UserId, e.MovieId, e.SeriesId }).IsUnique();
            });
        }
    }
}