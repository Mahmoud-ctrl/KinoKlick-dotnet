// DTOs/QueryParameters/SearchQueryParameters.cs
using Microsoft.AspNetCore.Mvc;

namespace KinoKlickBackend.DTOs.QueryParameters
{
    public class SearchQueryParameters
    {
        private int _page = 1;
        private int _pageSize = 20;

        [FromQuery(Name = "q")]
        public string Query { get; set; } = string.Empty;

        public string Type { get; set; } = "all";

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

        public bool IsValid()
        {
            return !string.IsNullOrWhiteSpace(Query) &&
                   (Type == "all" || Type == "movie" || Type == "series");
        }
    }
}