// DTOs/SearchSuggestionsDto.cs
using System.Collections.Generic;

namespace KinoKlickBackend.DTOs
{
    public class SearchSuggestionsDto
    {
        public string Query { get; set; } = string.Empty;
        public List<string> MovieSuggestions { get; set; } = new();
        public List<string> SeriesSuggestions { get; set; } = new();
    }
}