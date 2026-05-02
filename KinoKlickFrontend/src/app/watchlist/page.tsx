'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Play, Star, Calendar, Trash2, Film, Tv } from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import Image from 'next/image';

interface WatchlistItem {
  id: number;
  type: 'movie' | 'series';
  movieId?: number;
  seriesId?: number;
  title: string;
  posterPath: string;
  rating: number;
  genres?: string;
  releaseDate?: string;
  addedAt: string;
}

export default function WatchlistPage() {
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isScrolled, setIsScrolled] = useState(false);
  const [filter, setFilter] = useState<'all' | 'movie' | 'series'>('all');

  useEffect(() => {
    fetchWatchlist();

    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const fetchWatchlist = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/watchlist/list?limit=100`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.ok) {
        const data = await response.json();
        setWatchlist(data);
      }
    } catch (error) {
      console.error('Error fetching watchlist:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const removeFromWatchlist = async (item: WatchlistItem) => {
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      const queryParam = item.type === 'movie' 
        ? `movieId=${item.movieId}` 
        : `seriesId=${item.seriesId}`;
      
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/watchlist/remove?${queryParam}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.ok) {
        setWatchlist(prev => prev.filter(w => w.id !== item.id));
      }
    } catch (error) {
      console.error('Error removing from watchlist:', error);
    }
  };

  const filteredWatchlist = filter === 'all' 
    ? watchlist 
    : watchlist.filter(item => item.type === filter);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
          className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar isScrolled={isScrolled} />

      <main className="container mx-auto px-6 pt-32 pb-16">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <h1 className="text-4xl md:text-5xl font-bold mb-4">My Watchlist</h1>
          <p className="text-neutral-400 text-lg">
            {watchlist.length} {watchlist.length === 1 ? 'item' : 'items'} saved
          </p>
        </motion.div>

        {/* Filter Tabs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="flex gap-3 mb-8"
        >
          {(['all', 'movie', 'series'] as const).map((tab) => (
            <motion.button
              key={tab}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setFilter(tab)}
              className={`px-6 py-2 rounded-full font-medium transition-all ${
                filter === tab
                  ? 'bg-cyan-500 text-black'
                  : 'bg-neutral-800 text-white hover:bg-neutral-700'
              }`}
            >
              {tab === 'all' ? 'All' : tab === 'movie' ? 'Movies' : 'TV Series'}
            </motion.button>
          ))}
        </motion.div>

        {/* Watchlist Grid */}
        {filteredWatchlist.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-center py-20"
          >
            <div className="mb-6">
              <div className="w-24 h-24 mx-auto bg-neutral-900 rounded-full flex items-center justify-center">
                <Star className="w-12 h-12 text-neutral-600" />
              </div>
            </div>
            <h3 className="text-2xl font-semibold mb-2">No items in watchlist</h3>
            <p className="text-neutral-400 mb-6">
              {filter === 'all' 
                ? 'Start adding movies and series to your watchlist!' 
                : `No ${filter}s in your watchlist yet.`}
            </p>
            <Link href="/">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="bg-cyan-500 hover:bg-cyan-600 text-black px-8 py-3 rounded-full font-bold transition-colors"
              >
                Browse Content
              </motion.button>
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
            {filteredWatchlist.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className="group relative"
              >
                {/* Card */}
                <Link href={item.type === 'movie' ? `/movie/${item.movieId}` : `/series/${item.seriesId}`}>
                  <div className="relative aspect-[2/3] rounded-lg overflow-hidden shadow-lg bg-neutral-900 cursor-pointer">
                    <Image
                      src={item.posterPath}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                      onError={(e) => {
                        e.currentTarget.src = 'https://via.placeholder.com/500x750?text=No+Poster';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                    {/* Type Badge */}
                    <div className="absolute top-2 left-2 bg-black/80 backdrop-blur-sm px-2 py-1 rounded-full flex items-center gap-1">
                      {item.type === 'movie' ? (
                        <Film className="w-3 h-3 text-cyan-400" />
                      ) : (
                        <Tv className="w-3 h-3 text-purple-400" />
                      )}
                      <span className="text-xs font-semibold uppercase">{item.type}</span>
                    </div>

                    {/* Rating Badge */}
                    {item.rating > 0 && (
                      <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-sm px-2 py-1 rounded-full flex items-center gap-1">
                        <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                        <span className="text-xs font-semibold">{item.rating.toFixed(1)}</span>
                      </div>
                    )}

                    {/* Play Button Overlay */}
                    <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <div className="w-12 h-12 rounded-full bg-cyan-500 flex items-center justify-center shadow-lg">
                        <Play className="w-6 h-6 fill-black text-black ml-1" />
                      </div>
                    </div>
                  </div>
                </Link>

                {/* Movie Info & Remove Button */}
                <div className="mt-3">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-cyan-400 transition-colors flex-1">
                      {item.title}
                    </h3>
                    <motion.button
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => removeFromWatchlist(item)}
                      className="flex-shrink-0 w-8 h-8 rounded-full bg-red-500/20 hover:bg-red-500 flex items-center justify-center transition-colors group/btn"
                      title="Remove from watchlist"
                    >
                      <Trash2 className="w-4 h-4 text-red-400 group-hover/btn:text-white" />
                    </motion.button>
                  </div>

                  <div className="space-y-1">
                    {item.releaseDate && (
                      <div className="flex items-center gap-1 text-xs text-neutral-400">
                        <Calendar className="w-3 h-3" />
                        <span>{new Date(item.releaseDate).getFullYear()}</span>
                      </div>
                    )}
                    {item.genres && (
                      <p className="text-xs text-neutral-500 line-clamp-1">
                        {item.genres.split(',').slice(0, 2).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}