'use client';

// Added useCallback
import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Search, X, ChevronLeft, Film, Tv } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
// Added next/image import
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

interface SearchResult {
  id: number;
  title: string;
  genres: string;
  releaseDate: string;
  rating: number;
  posterPath: string;
  type: 'movie' | 'series';
}

// --- FIX: Added types for API response to avoid 'any' ---
interface ApiMediaItem {
  id: number;
  title: string;
  genres: string;
  releaseDate: string;
  rating: number;
  posterPath: string;
}

interface ApiResponse {
  movies: ApiMediaItem[];
  series: ApiMediaItem[];
}
// --------------------------------------------------------

export default function SearchPageClient({ initialQuery }: { initialQuery: string }) {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'movie' | 'series'>('all');

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // --- FIX: Wrapped performSearch in useCallback ---
  const performSearch = useCallback(async (query: string) => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/search?q=${encodeURIComponent(query)}&type=all&page=1&pageSize=50`
      );

      if (response.ok) {
        // --- FIX: Typed the API response ---
        const data: ApiResponse = await response.json();
        const allResults = [
          ...(data.movies || []).map((item: ApiMediaItem) => ({ ...item, type: 'movie' as const })),
          ...(data.series || []).map((item: ApiMediaItem) => ({ ...item, type: 'series' as const })),
        ];
        setResults(allResults);
      }
    } catch (error) {
      console.error('Error searching:', error);
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []); // Empty deps: uses only state setters

  useEffect(() => {
    if (initialQuery) {
      performSearch(initialQuery);
    }
  // --- FIX: Added performSearch to dependency array ---
  }, [initialQuery, performSearch]);

  // Auto-search as user types (debounced)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (searchQuery.trim()) {
        router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
        performSearch(searchQuery);
      } else if (searchQuery === '') {
        setResults([]);
        router.push('/search');
      }
    }, 500); // 500ms debounce

    return () => clearTimeout(timeoutId);
  // --- FIX: Added router and performSearch to dependency array ---
  }, [searchQuery, router, performSearch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
      performSearch(searchQuery);
    }
  };

  const filteredResults = results.filter(item => {
    if (activeFilter === 'all') return true;
    return item.type === activeFilter;
  });

  const movieCount = results.filter(r => r.type === 'movie').length;
  const seriesCount = results.filter(r => r.type === 'series').length;

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar isScrolled={isScrolled} />

      {/* Hero Header with Search */}
      <section className="relative pt-32 pb-8 px-6">
        <div className="absolute inset-0 bg-gradient-to-b from-cyan-900/20 to-black" />
        <div className="container mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Link href="/">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center gap-2 text-neutral-400 hover:text-cyan-400 mb-6 transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
                Back to Home
              </motion.button>
            </Link>

            <h1 className="text-4xl md:text-5xl font-bold mb-6">Search</h1>

            {/* Search Bar */}
            <form onSubmit={handleSearchSubmit} className="max-w-3xl">
              <div className="relative">
                <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search movies & series..."
                  className="w-full bg-neutral-900 text-white pl-14 pr-14 py-4 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                  autoFocus
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setResults([]);
                      router.push('/search');
                    }}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                )}
              </div>
            </form>
          </motion.div>
        </div>
      </section>

      {/* Filter Tabs - Only show when there are results */}
      {results.length > 0 && (
        <section className="sticky top-[64px] z-30 bg-black/95 backdrop-blur-md border-t border-b border-neutral-800 px-6 py-3">
          <div className="container mx-auto">
            <div className="flex items-center gap-3 overflow-x-auto pb-1 scrollbar-hide">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setActiveFilter('all')}
                className={`px-5 py-2.5 rounded-lg font-medium transition-all whitespace-nowrap text-sm ${
                  activeFilter === 'all'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg'
                    : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
                }`}
              >
                All ({results.length})
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setActiveFilter('movie')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all whitespace-nowrap text-sm ${
                  activeFilter === 'movie'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg'
                    : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
                }`}
              >
                <Film className="w-4 h-4" />
                Movies ({movieCount})
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setActiveFilter('series')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all whitespace-nowrap text-sm ${
                  activeFilter === 'series'
                    ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg'
                    : 'bg-neutral-900 text-neutral-300 hover:bg-neutral-800'
                }`}
              >
                <Tv className="w-4 h-4" />
                TV Series ({seriesCount})
              </motion.button>
            </div>
          </div>
        </section>
      )}

      {/* Results */}
      <section className="px-6 py-8">
        <div className="container mx-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full"
              />
            </div>
          ) : filteredResults.length > 0 ? (
            <>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-6"
              >
                <p className="text-neutral-400">
                  Found {filteredResults.length} result{filteredResults.length !== 1 ? 's' : ''}
                  {activeFilter !== 'all' && (
                    <span> in {activeFilter === 'movie' ? 'Movies' : 'TV Series'}</span>
                  )}
                </p>
              </motion.div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
                {/* --- FIX: Mapped to new SearchResultItem component --- */}
                {filteredResults.map((item, index) => (
                  <SearchResultItem
                    key={`${item.type}-${item.id}`}
                    item={item}
                    index={index}
                  />
                ))}
              </div>
            </>
          ) : searchQuery ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20"
            >
              <div className="text-6xl mb-4">🔍</div>
              <h2 className="text-2xl font-bold mb-2">No results found</h2>
              {/* --- FIX: Escaped apostrophe and quotes --- */}
              <p className="text-neutral-400 text-center max-w-md">
                We couldn&apos;t find any movies or TV series matching &quot;{searchQuery}&quot;. Try different keywords or check your spelling.
              </p>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20"
            >
              <div className="text-6xl mb-4">🎬</div>
              <h2 className="text-2xl font-bold mb-2">Start searching</h2>
              <p className="text-neutral-400 text-center max-w-md">
                Enter a movie or TV series name in the search bar above to get started
              </p>
            </motion.div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}

function SearchResultItem({ item, index }: { item: SearchResult; index: number }) {
  const [imgSrc, setImgSrc] = useState(item.posterPath);

  useEffect(() => {
    // Reset src if the item.posterPath prop changes
    setImgSrc(item.posterPath);
  }, [item.posterPath]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.02 }}
    >
      <Link href={`/${item.type === 'movie' ? 'movie' : 'series'}/${item.id}`}>
        <motion.div
          whileHover={{ scale: 1.05, y: -8 }}
          className="group cursor-pointer"
        >
          <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-neutral-900 mb-3">
            {/* --- FIX: Replaced <img> with next/image --- */}
            <Image
              src={imgSrc}
              alt={item.title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-110"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-sm px-2 py-1 rounded-full">
              <span className="text-yellow-400 text-xs font-bold">
                ⭐ {item.rating.toFixed(1)}
              </span>
            </div>

            <div className={`absolute top-2 left-2 px-2 py-1 rounded text-xs font-bold ${
              item.type === 'movie' ? 'bg-cyan-600' : 'bg-purple-600'
            }`}>
              {item.type === 'movie' ? 'MOVIE' : 'TV'}
            </div>
          </div>

          <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-cyan-400 transition-colors">
            {item.title}
          </h3>
          
          {item.releaseDate && (
            <p className="text-xs text-neutral-500 mt-1">
              {new Date(item.releaseDate).getFullYear()}
            </p>
          )}
          
          {item.genres && (
            <p className="text-xs text-neutral-600 mt-1 line-clamp-1">
              {item.genres}
            </p>
          )}
        </motion.div>
      </Link>
    </motion.div>
  );
}