// Configuration/EmbedUrlService.cs
namespace KinoKlickBackend.Configuration
{
    public interface IEmbedUrlService
    {
        Dictionary<string, string> GetMovieEmbedUrls(int movieId);
        Dictionary<string, string> GetEpisodeEmbedUrls(int seriesId, int seasonNumber, int episodeNumber);
    }

    public class EmbedUrlService : IEmbedUrlService
    {
        public Dictionary<string, string> GetMovieEmbedUrls(int movieId)
        {
            return new Dictionary<string, string>
            {
                { "Server 1", $"https://vidlink.pro/movie/{movieId}?primaryColor=63b8bc&secondaryColor=a2a2a2&iconColor=eefdec&icons=default&player=default&title=true&poster=true&autoplay=false&nextbutton=false" },
                { "Server 2", $"https://www.vidking.net/embed/movie/{movieId}" },
                { "Server 3", $"https://vidsrc.cc/v2/embed/movie/{movieId}" },
                { "Server 4", $"https://vidsrc.pro/embed/movie/{movieId}" }
            };
        }

        public Dictionary<string, string> GetEpisodeEmbedUrls(int seriesId, int seasonNumber, int episodeNumber)
        {
            return new Dictionary<string, string>
            {
                { "Server 1", $"https://vidlink.pro/tv/{seriesId}/{seasonNumber}/{episodeNumber}" },
                { "Server 2", $"https://www.vidking.net/embed/tv/{seriesId}/{seasonNumber}/{episodeNumber}" },
                { "Server 3", $"https://vidsrc.cc/v2/embed/tv/{seriesId}/{seasonNumber}/{episodeNumber}" },
                { "Server 4", $"https://vidsrc.pro/embed/tv/{seriesId}/{seasonNumber}/{episodeNumber}" }
            };
        }
    }
}