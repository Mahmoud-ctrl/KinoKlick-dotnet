
// Data/Models/UserWatchlist.cs
namespace KinoKlickBackend.Data
{
    public class UserWatchlist
    {
        public int Id { get; set; }
        public int UserId { get; set; }
        public int? MovieId { get; set; }
        public int? SeriesId { get; set; }
        public DateTime AddedAt { get; set; }
    }
}