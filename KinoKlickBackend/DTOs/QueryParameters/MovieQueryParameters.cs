// DTOs/QueryParameters/MovieQueryParameters.cs
namespace KinoKlickBackend.DTOs.QueryParameters
{
    public class MovieQueryParameters
    {
        private int _page = 1;
        private int _pageSize = 20;

        public int Page
        {
            get => _page;
            set => _page = value < 1 ? 1 : value;
        }

        public int PageSize
        {
            get => _pageSize;
            set => _pageSize = value < 1 ? 20 : (value > 100 ? 100 : value);
        }

        public string? Genre { get; set; }
        public string SortBy { get; set; } = "recent";
    }
}