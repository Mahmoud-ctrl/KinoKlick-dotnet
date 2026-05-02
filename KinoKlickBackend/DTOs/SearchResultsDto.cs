// DTOs/SearchResultsDto.cs
using System.Collections.Generic;

namespace KinoKlickBackend.DTOs
{
    public class SearchResultsDto
    {
        public string Query { get; set; } = string.Empty;
        public string Type { get; set; } = string.Empty;
        public List<MovieSummaryDto> Movies { get; set; } = new();
        public List<SeriesSummaryDto> Series { get; set; } = new();
        public int MovieCount { get; set; }
        public int SeriesCount { get; set; }
    }
}