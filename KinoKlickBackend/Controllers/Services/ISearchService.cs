// Services/ISearchService.cs
using KinoKlickBackend.DTOs;
using KinoKlickBackend.DTOs.QueryParameters;

namespace KinoKlickBackend.Services
{
    public interface ISearchService
    {
        Task<SearchResultsDto> SearchAsync(SearchQueryParameters parameters);
        Task<SearchSuggestionsDto> GetSearchSuggestionsAsync(string query, int limit);
    }
}