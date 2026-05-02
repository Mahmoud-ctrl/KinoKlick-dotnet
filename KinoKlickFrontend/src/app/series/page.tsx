'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, X, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

interface SeriesSummary {
  id: number;
  title: string;
  genres: string;
  releaseDate: string;
  rating: number;
  posterPath: string;
}

interface PaginationInfo {
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export default function SeriesBrowsePage() {
  const [series, setSeries] = useState<SeriesSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [pagination, setPagination] = useState<PaginationInfo>({
    totalCount: 0,
    page: 1,
    pageSize: 20,
    totalPages: 1,
  });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('');
  const [sortBy, setSortBy] = useState('release_date');
  const [showFilters, setShowFilters] = useState(false);

  const genres = [
    'All Genres',
    'Action',
    'Comedy',
    'Drama',
    'Thriller',
    'Horror',
    'Romance',
    'Sci-Fi',
    'Fantasy',
    'Animation',
    'Crime',
    'Mystery',
    'Adventure',
    'Family',
  ];

  const sortOptions = [
    { value: 'rating', label: 'Top Rated' },
    { value: 'releaseDate', label: 'Release Date' },
    { value: 'title', label: 'A-Z' },
  ];

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const fetchSeries = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', pagination.page.toString());
      params.append('pageSize', pagination.pageSize.toString());
      if (selectedGenre && selectedGenre !== 'All Genres') {
        params.append('genre', selectedGenre);
      }
      if (sortBy) {
        params.append('sortBy', sortBy);
      }
      if (searchQuery) {
        params.append('search', searchQuery);
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/series?${params.toString()}`
      );

      if (response.ok) {
        const data = await response.json();
        setSeries(data);

        const totalCount = parseInt(response.headers.get('X-Total-Count') || '0');
        const page = parseInt(response.headers.get('X-Page') || '1');
        const pageSize = parseInt(response.headers.get('X-Page-Size') || '20');
        const totalPages = Math.ceil(totalCount / pageSize);

        setPagination({ totalCount, page, pageSize, totalPages });
      }
    } catch (error) {
      console.error('Error fetching series:', error);
    } finally {
      setIsLoading(false);
    }
  }, [pagination.page, pagination.pageSize, selectedGenre, sortBy, searchQuery]);

  useEffect(() => {
    fetchSeries();
  }, [fetchSeries]);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= pagination.totalPages) {
      setPagination((prev) => ({ ...prev, page: newPage }));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const activeFiltersCount = 
    (selectedGenre && selectedGenre !== 'All Genres' ? 1 : 0) + 
    (sortBy !== 'rating' ? 1 : 0) + 
    (searchQuery ? 1 : 0);

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar isScrolled={isScrolled} />

      {/* Hero Header */}
      <section className="relative pt-32 pb-16 px-6">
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

            <h1 className="text-5xl md:text-6xl font-bold mb-4">TV Series</h1>
            <p className="text-xl text-neutral-400">
              Discover your next binge-worthy series
            </p>
          </motion.div>
        </div>
      </section>

      {/* Floating Filter Button */}
      <motion.button
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setShowFilters(true)}
        className="fixed bottom-8 right-8 z-40 bg-gradient-to-r from-cyan-500 to-blue-500 text-white p-4 rounded-full shadow-2xl hover:shadow-cyan-500/50 transition-all"
      >
        <SlidersHorizontal className="w-6 h-6" />
        {activeFiltersCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
            {activeFiltersCount}
          </span>
        )}
      </motion.button>

      {/* Filter Drawer */}
      <AnimatePresence>
        {showFilters && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowFilters(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40"
            />

            {/* Drawer */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-full md:w-96 bg-neutral-900 z-50 shadow-2xl overflow-y-auto"
            >
              {/* Header */}
              <div className="sticky top-0 bg-gradient-to-r from-cyan-500 to-blue-500 p-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <SlidersHorizontal className="w-6 h-6" />
                  <h2 className="text-2xl font-bold">Filters & Search</h2>
                </div>
                <motion.button
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setShowFilters(false)}
                  className="p-2 hover:bg-white/20 rounded-full transition-colors"
                >
                  <X className="w-6 h-6" />
                </motion.button>
              </div>

              {/* Filter Content */}
              <div className="p-6 space-y-6">
                {/* Active Filters Badge */}
                {activeFiltersCount > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-3 flex items-center justify-between"
                  >
                    <span className="text-cyan-400 text-sm font-medium">
                      {activeFiltersCount} filter{activeFiltersCount > 1 ? 's' : ''} active
                    </span>
                    <button
                      onClick={() => {
                        setSelectedGenre('');
                        setSortBy('rating');
                        setSearchQuery('');
                        setPagination((prev) => ({ ...prev, page: 1 }));
                      }}
                      className="text-xs text-cyan-400 hover:text-cyan-300 underline"
                    >
                      Clear all
                    </button>
                  </motion.div>
                )}

                {/* Search Bar */}
                <div>
                  <label className="block text-sm font-semibold mb-3 text-neutral-300">
                    Search Series
                  </label>
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-neutral-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setPagination((prev) => ({ ...prev, page: 1 }));
                      }}
                      placeholder="Search by title..."
                      className="w-full bg-neutral-800 text-white pl-12 pr-12 py-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-cyan-500 transition-all"
                    />
                    {searchQuery && (
                      <button
                        onClick={() => {
                          setSearchQuery('');
                          setPagination((prev) => ({ ...prev, page: 1 }));
                        }}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Genre Filter */}
                <div>
                  <label className="block text-sm font-semibold mb-3 text-neutral-300">
                    Genre
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {genres.map((genre) => {
                      const isSelected = selectedGenre === (genre === 'All Genres' ? '' : genre);
                      return (
                        <motion.button
                          key={genre}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => {
                            setSelectedGenre(genre === 'All Genres' ? '' : genre);
                            setPagination((prev) => ({ ...prev, page: 1 }));
                          }}
                          className={`px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                            isSelected
                              ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg'
                              : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                          }`}
                        >
                          {genre}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>

                {/* Sort By */}
                <div>
                  <label className="block text-sm font-semibold mb-3 text-neutral-300">
                    Sort By
                  </label>
                  <div className="space-y-2">
                    {sortOptions.map((option) => {
                      const isSelected = sortBy === option.value;
                      return (
                        <motion.button
                          key={option.value}
                          whileHover={{ scale: 1.02 }}
                          whileTap={{ scale: 0.98 }}
                          onClick={() => {
                            setSortBy(option.value);
                            setPagination((prev) => ({ ...prev, page: 1 }));
                          }}
                          className={`w-full px-4 py-3 rounded-lg text-left font-medium transition-all flex items-center justify-between ${
                            isSelected
                              ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-white shadow-lg'
                              : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                          }`}
                        >
                          {option.label}
                          {isSelected && (
                            <span className="text-xl">✓</span>
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="sticky bottom-0 bg-neutral-900 border-t border-neutral-800 p-6">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShowFilters(false)}
                  className="w-full bg-gradient-to-r from-cyan-500 to-blue-500 text-white py-4 rounded-lg font-bold shadow-lg hover:shadow-cyan-500/50 transition-all"
                >
                  Apply Filters
                </motion.button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Results Info */}
      <section className="px-6 py-6">
        <div className="container mx-auto">
          <p className="text-neutral-400">
            Showing {series.length} of {pagination.totalCount} series
            {selectedGenre && selectedGenre !== 'All Genres' && (
              <span className="text-cyan-400 font-medium"> • {selectedGenre}</span>
            )}
            {searchQuery && (
              <span className="text-cyan-400 font-medium"> • &quot;{searchQuery}&quot;</span>
            )}
          </p>
        </div>
      </section>

      {/* Series Grid */}
      <section className="px-6 pb-16">
        <div className="container mx-auto">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full"
              />
            </div>
          ) : series.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {series.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <Link href={`/series/${item.id}`}>
                    <motion.div
                      whileHover={{ scale: 1.05, y: -8 }}
                      className="group cursor-pointer"
                    >
                      <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-neutral-900 mb-3">
                        <Image
                          src={item.posterPath}
                          alt={item.title}
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-110"
                          onError={(e) => {
                            e.currentTarget.src =
                              'https://via.placeholder.com/300x450?text=No+Image';
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        
                        <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-sm px-2 py-1 rounded-full">
                          <span className="text-yellow-400 text-xs font-bold">
                            ⭐ {item.rating.toFixed(1)}
                          </span>
                        </div>

                        <div className="absolute top-2 left-2 bg-purple-600 px-2 py-1 rounded text-xs font-bold">
                          TV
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
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-neutral-500 text-lg">No series found</p>
              <button
                onClick={() => {
                  setSelectedGenre('');
                  setSortBy('rating');
                  setSearchQuery('');
                  setPagination((prev) => ({ ...prev, page: 1 }));
                }}
                className="mt-4 text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Pagination */}
      {!isLoading && series.length > 0 && pagination.totalPages > 1 && (
        <section className="px-6 pb-16">
          <div className="container mx-auto">
            <div className="flex items-center justify-center gap-2">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handlePageChange(pagination.page - 1)}
                disabled={pagination.page === 1}
                className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ChevronLeft className="w-5 h-5" />
              </motion.button>

              <div className="flex gap-2">
                {pagination.page > 3 && (
                  <>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handlePageChange(1)}
                      className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 transition-all"
                    >
                      1
                    </motion.button>
                    {pagination.page > 4 && (
                      <span className="px-2 py-2 text-neutral-600">...</span>
                    )}
                  </>
                )}

                {Array.from({ length: 5 }, (_, i) => {
                  const pageNum = pagination.page - 2 + i;
                  if (pageNum < 1 || pageNum > pagination.totalPages) return null;
                  return (
                    <motion.button
                      key={pageNum}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handlePageChange(pageNum)}
                      className={`px-4 py-2 rounded-lg transition-all ${
                        pageNum === pagination.page
                          ? 'bg-cyan-500 text-black font-bold'
                          : 'bg-neutral-900 hover:bg-neutral-800'
                      }`}
                    >
                      {pageNum}
                    </motion.button>
                  );
                })}

                {pagination.page < pagination.totalPages - 2 && (
                  <>
                    {pagination.page < pagination.totalPages - 3 && (
                      <span className="px-2 py-2 text-neutral-600">...</span>
                    )}
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => handlePageChange(pagination.totalPages)}
                      className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 transition-all"
                    >
                      {pagination.totalPages}
                    </motion.button>
                  </>
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handlePageChange(pagination.page + 1)}
                disabled={pagination.page === pagination.totalPages}
                className="px-4 py-2 rounded-lg bg-neutral-900 hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                <ChevronRight className="w-5 h-5" />
              </motion.button>
            </div>

            <p className="text-center text-neutral-500 text-sm mt-4">
              Page {pagination.page} of {pagination.totalPages}
            </p>
          </div>
        </section>
      )}
      <Footer />
    </div>
  );
}