'use client';

import { notFound } from 'next/navigation';
import { Play, Plus, Share2, Calendar, Star, Film, X, ChevronLeft, ChevronDown, ChevronRight, Check } from 'lucide-react';
import { useState, useEffect, use, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { useWatchProgress } from '@/app/hooks/useWatchProgress';
import { useWatchlist } from '@/app/hooks/useWatchlist';
import Footer from '@/components/Footer';
import Image from 'next/image';

interface SeasonSummary {
  id: number;
  seriesId: number;
  seasonNumber: number;
  episodeCount: number;
}

interface SeriesDetails {
  id: number;
  title: string;
  overview: string;
  genres: string;
  releaseDate: string;
  rating: number;
  posterPath: string;
  topBilledCast: string;
  castImages: string;
  topBilledCastNames: string;
  trailerLink: string | null;
  seasons: SeasonSummary[];
}

interface Episode {
  id: number;
  seriesId: number;
  seasonId: number;
  episodeNumber: number;
  title: string;
  overview: string;
  releaseDate: string;
  rating: number;
  posterPath: string;
  embedUrls: Record<string, string>;
}

interface SeasonDetail {
  id: number;
  seriesId: number;
  seasonNumber: number;
  seriesTitle: string;
  episodes: Episode[];
}

async function getSeriesDetails(id: string): Promise<SeriesDetails | null> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/series/${id}`, {
      cache: 'no-store',
    });

    if (!res.ok) {
      return null;
    }

    return await res.json();
  } catch (error) {
    console.error('Error fetching series details:', error);
    return null;
  }
}

async function getSeasonDetails(seriesId: string, seasonNumber: number): Promise<SeasonDetail | null> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/series/${seriesId}/seasons/${seasonNumber}`,
      { cache: 'no-store' }
    );

    if (!res.ok) {
      return null;
    }

    return await res.json();
  } catch (error) {
    console.error('Error fetching season details:', error);
    return null;
  }
}

export default function SeriesDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [series, setSeries] = useState<SeriesDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [selectedServer, setSelectedServer] = useState<string>('');
  const [isScrolled, setIsScrolled] = useState(false);
  
  // Season and episode selection
  const [selectedSeasonNumber, setSelectedSeasonNumber] = useState<number>(1);
  const [seasonDetails, setSeasonDetails] = useState<SeasonDetail | null>(null);
  const [selectedEpisode, setSelectedEpisode] = useState<Episode | null>(null);
  const [isLoadingSeason, setIsLoadingSeason] = useState(false);

  // Carousel scroll
  const carouselRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const { startPosition } = useWatchProgress(
    undefined, 
    selectedEpisode ? selectedEpisode.id : undefined, 
    isPlayerOpen,
    selectedServer
  );
  const { isInWatchlist, isWatchlistLoading, toggleWatchlist } = useWatchlist({
    seriesId: series?.id
  });
  const [redirectCount, setRedirectCount] = useState(0);
  const redirectUrl = "https://www.effectivegatecpm.com/exybs1ynh?key=15fe60fb12c9a9700d1f57a4476dfc71";


  const handlePlayClick = () => {
    if (!selectedEpisode) return;
    
    if (redirectCount < 2) {
      setRedirectCount(prev => prev + 1);
      window.open(redirectUrl, '_blank');
    } else {
      setIsPlayerOpen(true);
    }
  };

  // Load series details
  useEffect(() => {
    setIsLoading(true);
    getSeriesDetails(resolvedParams.id).then((data) => {
      if (data) {
        setSeries(data);
        
        // Check if there's a season parameter in the URL
        const searchParams = new URLSearchParams(window.location.search);
        const seasonParam = searchParams.get('season');
        
        if (data.seasons && data.seasons.length > 0) {
          // Use season from URL if provided, otherwise use first season
          const targetSeason = seasonParam 
            ? Number(seasonParam) 
            : data.seasons[0].seasonNumber;
          setSelectedSeasonNumber(targetSeason);
        }
      }
      setIsLoading(false);
    });

    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [resolvedParams.id]);

  // Load season details when season is selected
  useEffect(() => {
    if (series && selectedSeasonNumber) {
      setIsLoadingSeason(true);
      getSeasonDetails(resolvedParams.id, selectedSeasonNumber).then((data) => {
        if (data) {
          setSeasonDetails(data);
          
          // Check if there's an episode parameter in the URL
          const searchParams = new URLSearchParams(window.location.search);
          const episodeParam = searchParams.get('episode');
          
          if (data.episodes && data.episodes.length > 0) {
            let episodeToSelect = data.episodes[0]; // Default to first episode
            
            // If episode parameter exists, find that episode
            if (episodeParam) {
              const targetEpisode = data.episodes.find(
                ep => ep.episodeNumber === Number(episodeParam)
              );
              if (targetEpisode) {
                episodeToSelect = targetEpisode;
              }
            }
            
            setSelectedEpisode(episodeToSelect);
            const servers = Object.keys(episodeToSelect.embedUrls);
            if (servers.length > 0) {
              setSelectedServer(servers[0]);
            }
          }
        }
        setIsLoadingSeason(false);
      });
    }
  }, [series, selectedSeasonNumber, resolvedParams.id]);

  // Check scroll position for carousel
  const checkScrollPosition = () => {
    if (carouselRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = carouselRef.current;
      setCanScrollLeft(scrollLeft > 0);
      setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 10);
    }
  };

  useEffect(() => {
    checkScrollPosition();
    const carousel = carouselRef.current;
    if (carousel) {
      carousel.addEventListener('scroll', checkScrollPosition);
      return () => carousel.removeEventListener('scroll', checkScrollPosition);
    }
  }, [seasonDetails]);

  const scroll = (direction: 'left' | 'right') => {
    if (carouselRef.current) {
      const scrollAmount = 400;
      carouselRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  // Disable body scroll when modal is open
  useEffect(() => {
    if (isPlayerOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isPlayerOpen]);

  useEffect(() => {
  const searchParams = new URLSearchParams(window.location.search);
  if (searchParams.get('autoplay') === 'true' && seasonDetails && selectedEpisode) {
    // Small delay to ensure everything is loaded
    setTimeout(() => {
      setIsPlayerOpen(true);
    }, 500);
  }
}, [seasonDetails, selectedEpisode]);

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

  if (!series) {
    return notFound();
  }

  const releaseYear = series.releaseDate
    ? new Date(series.releaseDate).getFullYear()
    : undefined;

  const genresArray = series.genres ? series.genres.split(',').map((g) => g.trim()) : [];

  const castNames = series.topBilledCastNames
    ? series.topBilledCastNames.split(',').map((n) => n.trim())
    : [];
  const castActors = series.topBilledCast
    ? series.topBilledCast.split(',').map((a) => a.trim())
    : [];
  const castImageUrls = series.castImages
    ? series.castImages.split(',').map((u) => u.trim())
    : [];

  const topCast = castActors.slice(0, 6).map((actor, index) => ({
    actorName: actor,
    characterName: castNames[index] || 'Character Unknown',
    imageUrl: castImageUrls[index] || '/placeholder-cast.png',
  }));

  const trailerUrl = series.trailerLink;
  let trailerEmbedUrl = '';
  let trailerVideoId = '';
  if (trailerUrl && (trailerUrl.includes('youtube.com') || trailerUrl.includes('youtu.be'))) {
    try {
      const url = new URL(trailerUrl);
      const videoId = url.searchParams.get('v') || url.pathname.substring(1);
      if (videoId) {
        trailerVideoId = videoId;
        trailerEmbedUrl = `https://www.youtube.com/embed/${videoId}?autoplay=0`;
      }
    } catch (e) {
      console.error('Error parsing trailer URL:', e);
    }
  }

  const serverOptions = selectedEpisode ? Object.keys(selectedEpisode.embedUrls) : [];
  const currentEmbedUrl = selectedEpisode?.embedUrls[selectedServer] || '';

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar isScrolled={isScrolled} />

      {/* Hero Section */}
      <section className="relative min-h-screen overflow-hidden pb-8">
        {trailerVideoId ? (
          // Autoplay trailer background
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1 }}
            className="absolute inset-0"
          >
            <iframe
              className="w-full h-full object-cover"
              src={`https://www.youtube.com/embed/${trailerVideoId}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&loop=1&playlist=${trailerVideoId}&start=60&modestbranding=1&playsinline=1`}
              title={`${series.title} Trailer`}
              frameBorder="0"
              allow="autoplay; encrypted-media"
              style={{
                pointerEvents: 'none',
                transform: 'scale(1.5)',
                transformOrigin: 'center center'
              }}
            ></iframe>
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
          </motion.div>
        ) : (
          // Fallback to poster image
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7 }}
            className="absolute inset-0"
          >
            <Image
              src={series.posterPath || '/cinematic-movie-backdrop.jpg'}
              alt={series.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
          </motion.div>
        )}

        <div className="relative z-10 container mx-auto px-6 pt-32">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="max-w-3xl"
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

            <motion.h1
              className="text-4xl md:text-6xl lg:text-7xl font-bold mb-6 leading-tight line-clamp-3"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              {series.title}
            </motion.h1>

            <motion.div
              className="flex items-center gap-4 text-sm text-neutral-300 mb-6 flex-wrap"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <span className="border border-cyan-500 px-3 py-1 rounded-full text-cyan-400 font-semibold">
                ⭐ {series.rating.toFixed(1)}
              </span>
              {releaseYear && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {releaseYear}
                </span>
              )}
              <span className="px-3 py-1 bg-purple-600 rounded-full text-xs font-semibold">
                TV SERIES
              </span>
              {genresArray.slice(0, 3).map((genre, index) => (
                <span key={index} className="px-3 py-1 bg-neutral-800 rounded-full text-xs">
                  {genre}
                </span>
              ))}
            </motion.div>

            <motion.p
              className="text-neutral-300 mb-8 text-base md:text-lg max-w-2xl leading-relaxed line-clamp-4"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              {series.overview || 'No description available.'}
            </motion.p>

            <motion.div
              className="flex gap-4 flex-wrap mb-12"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
            >
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handlePlayClick}
                disabled={!selectedEpisode}
                className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-black px-8 py-4 rounded-full font-bold transition-colors shadow-lg shadow-cyan-500/30 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Play className="w-5 h-5 fill-black" />
                {selectedEpisode ? `Play S${selectedSeasonNumber}E${selectedEpisode.episodeNumber}` : 'Select Episode'}
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleWatchlist}
                disabled={isWatchlistLoading}  // Change from isLoading to isWatchlistLoading
                className={`flex items-center justify-center w-14 h-14 backdrop-blur-sm border transition-all ${
                  isInWatchlist 
                    ? 'bg-cyan-500 border-cyan-500' 
                    : 'bg-white/10 border-white/20 hover:bg-white/20'
                } rounded-full ${isWatchlistLoading ? 'opacity-50 cursor-not-allowed' : ''}`}  // Also change here
              >
                {isInWatchlist ? (
                  <Check className="w-6 h-6 text-black" />
                ) : (
                  <Plus className="w-6 h-6" />
                )}
              </motion.button>

              {trailerEmbedUrl && (
                <a href={series.trailerLink || '#'} target="_blank" rel="noopener noreferrer">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20 px-6 py-4 rounded-full font-medium transition-all"
                  >
                    <Film className="w-5 h-5" />
                    Trailer
                  </motion.button>
                </a>
              )}

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="flex items-center justify-center w-14 h-14 bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20 rounded-full transition-all"
              >
                <Share2 className="w-6 h-6" />
              </motion.button>
            </motion.div>
          </motion.div>

          {/* Episode Carousel in Hero */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            className="mt-16"
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <h2 className="text-2xl font-bold">Episodes</h2>
                {/* Season Dropdown */}
                <div className="relative">
                  <select
                    value={selectedSeasonNumber}
                    onChange={(e) => setSelectedSeasonNumber(Number(e.target.value))}
                    className="appearance-none bg-white/10 backdrop-blur-sm border border-white/20 text-white px-4 py-2 pr-10 rounded-lg text-sm font-medium cursor-pointer hover:bg-white/20 transition-all focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  >
                    {series.seasons.map((season) => (
                      <option key={season.seasonNumber} value={season.seasonNumber} className="bg-neutral-900">
                        Season {season.seasonNumber}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400 pointer-events-none" />
                </div>
              </div>

              {/* Carousel Navigation Buttons */}
              <div className="flex gap-2">
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => scroll('left')}
                  disabled={!canScrollLeft}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    canScrollLeft
                      ? 'bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20'
                      : 'bg-white/5 border border-white/10 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <ChevronLeft className="w-5 h-5" />
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => scroll('right')}
                  disabled={!canScrollRight}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    canScrollRight
                      ? 'bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20'
                      : 'bg-white/5 border border-white/10 opacity-50 cursor-not-allowed'
                  }`}
                >
                  <ChevronRight className="w-5 h-5" />
                </motion.button>
              </div>
            </div>

            {/* Carousel */}
            {isLoadingSeason ? (
              <div className="flex items-center justify-center py-20 bg-black/30 backdrop-blur-sm rounded-xl">
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  className="w-12 h-12 border-4 border-cyan-400 border-t-transparent rounded-full"
                />
              </div>
            ) : seasonDetails && seasonDetails.episodes.length > 0 ? (
              <div
                ref={carouselRef}
                className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth pb-4"
                style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
              >
                {seasonDetails.episodes.map((episode, index) => (
                  <motion.div
                    key={episode.id}
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.03 }}
                    whileHover={{ scale: 1.05, y: -4 }}
                    onClick={() => {
                      setSelectedEpisode(episode);
                      const servers = Object.keys(episode.embedUrls);
                      if (servers.length > 0) {
                        setSelectedServer(servers[0]);
                      }
                      setIsPlayerOpen(true);
                    }}
                    className={`group cursor-pointer flex-shrink-0 w-72 rounded-lg overflow-hidden transition-all ${
                      selectedEpisode?.id === episode.id
                        ? 'ring-2 ring-cyan-500 bg-cyan-500/10'
                        : 'bg-black/40 backdrop-blur-sm border border-white/10 hover:border-white/30'
                    }`}
                  >
                    {/* Episode Thumbnail */}
                    <div className="relative w-full aspect-video">
                      <Image
                        src={episode.posterPath || series.posterPath}
                        alt={episode.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          e.currentTarget.src = 'https://via.placeholder.com/288x162?text=No+Image';
                        }}
                      />
                      {/* Dark overlay */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                      
                      {/* Play button overlay */}
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all">
                        <div className="w-12 h-12 rounded-full bg-cyan-500 flex items-center justify-center shadow-lg">
                          <Play className="w-5 h-5 text-black fill-black ml-0.5" />
                        </div>
                      </div>
                      
                      {/* Episode number badge */}
                      <div className="absolute top-2 left-2 bg-black/80 backdrop-blur-sm text-white px-3 py-1 rounded-full text-sm font-bold">
                        E{episode.episodeNumber}
                      </div>

                      {/* Rating badge */}
                      {episode.rating > 0 && (
                        <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-sm px-2 py-1 rounded-full flex items-center gap-1">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          <span className="text-xs font-semibold">{episode.rating.toFixed(1)}</span>
                        </div>
                      )}
                    </div>

                    {/* Episode Info */}
                    <div className="p-4">
                      <h3 className="font-semibold text-sm mb-1 line-clamp-1 group-hover:text-cyan-400 transition-colors">
                        {episode.title}
                      </h3>
                      <p className="text-xs text-neutral-400 line-clamp-2">
                        {episode.overview || 'No description available.'}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 bg-black/30 backdrop-blur-sm rounded-xl text-neutral-500">
                No episodes available for this season.
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Main Content */}
      <main className="container mx-auto px-6 py-16 relative z-20">
        <div className="max-w-6xl mx-auto space-y-16">
          {/* Trailer Section */}
          {trailerEmbedUrl && (
            <motion.section
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="text-3xl font-bold mb-6">Official Trailer</h2>
              <div className="aspect-video w-full rounded-xl overflow-hidden shadow-2xl shadow-cyan-500/10 bg-neutral-900">
                <iframe
                  width="100%"
                  height="100%"
                  src={trailerEmbedUrl}
                  title={`${series.title} Trailer`}
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                ></iframe>
              </div>
            </motion.section>
          )}

          {/* Cast Section */}
          {topCast.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="text-3xl font-bold mb-6">Top Cast</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-6">
                {topCast.map((castMember, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.05 }}
                    whileHover={{ scale: 1.05 }}
                    className="flex flex-col items-center text-center group cursor-pointer"
                  >
                    <div className="relative mb-3">
                      <Image
                        src={castMember.imageUrl}
                        alt={castMember.actorName}
                        className="w-24 h-24 object-cover rounded-full border-2 border-cyan-500/30 group-hover:border-cyan-500 transition-all shadow-lg"
                        onError={(e) => {
                          e.currentTarget.src = 'https://via.placeholder.com/150?text=No+Image';
                        }}
                      />
                    </div>
                    <p className="font-semibold text-sm leading-tight group-hover:text-cyan-400 transition-colors">
                      {castMember.actorName}
                    </p>
                    <p className="text-xs text-neutral-400 mt-1">{castMember.characterName}</p>
                  </motion.div>
                ))}
              </div>
            </motion.section>
          )}
        </div>
      </main>

      {/* Video Player Modal */}
      <AnimatePresence>
        {isPlayerOpen && selectedEpisode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/95 backdrop-blur-sm z-50 overflow-y-auto"
            onClick={() => setIsPlayerOpen(false)}
          >
            <div className="min-h-screen flex items-center justify-center p-4 sm:p-6 md:p-8">
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ type: 'spring', damping: 25 }}
                className="relative w-full max-w-6xl"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header with Title and Close Button */}
                <div className="flex items-center justify-between mb-4 px-1">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <h3 className="text-base sm:text-lg font-bold text-white truncate">
                      {series.title} - S{selectedSeasonNumber}E{selectedEpisode.episodeNumber}: {selectedEpisode.title}
                    </h3>
                    <span className="px-2 sm:px-3 py-1 bg-cyan-500 text-black text-xs sm:text-sm rounded-full font-medium flex-shrink-0">
                      {selectedServer}
                    </span>
                  </div>
                  <motion.button
                    whileHover={{ scale: 1.1, rotate: 90 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setIsPlayerOpen(false)}
                    className="w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-all shadow-lg flex-shrink-0 ml-3"
                  >
                    <X className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </motion.button>
                </div>

                {/* Video Player */}
                <div className="aspect-video w-full rounded-xl overflow-hidden shadow-2xl bg-black">
                  <iframe
                    width="100%"
                    height="100%"
                    src={`${currentEmbedUrl}${currentEmbedUrl.includes('?') ? '&' : '?'}${
                      selectedServer.toLowerCase().includes('vidlink') 
                        ? `startAt=${startPosition}` 
                        : `progress=${startPosition}`
                    }`}
                    title={`${series.title} - S${selectedSeasonNumber}E${selectedEpisode.episodeNumber}`}
                    frameBorder="0"
                    allowFullScreen
                    allow="autoplay; encrypted-media; picture-in-picture"
                  ></iframe>
                </div>

                {/* Server Switcher */}
                <div className="mt-4 flex flex-col sm:flex-row items-start sm:items-center gap-3 bg-neutral-900/80 backdrop-blur-sm rounded-lg p-3 sm:p-4">
                  <span className="text-xs sm:text-sm font-medium text-neutral-300 whitespace-nowrap">Switch Server:</span>
                  <div className="flex gap-2 flex-wrap">
                    {serverOptions.map((server) => (
                      <motion.button
                        key={server}
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setSelectedServer(server)}
                        className={`px-3 sm:px-4 py-1.5 sm:py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                          selectedServer === server
                            ? 'bg-cyan-500 text-black'
                            : 'bg-neutral-800 text-white hover:bg-neutral-700'
                        }`}
                      >
                        {server}
                      </motion.button>
                    ))}
                  </div>
                </div>

                {/* Episode Navigation */}
                {seasonDetails && seasonDetails.episodes.length > 1 && (
                  <div className="mt-4 bg-neutral-900/80 backdrop-blur-sm rounded-lg p-3 sm:p-4">
                    <h4 className="text-sm font-medium text-neutral-300 mb-3">Other Episodes:</h4>
                    <div className="flex gap-2 overflow-x-auto pb-2">
                      {seasonDetails.episodes.map((ep) => (
                        <motion.button
                          key={ep.id}
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          onClick={() => {
                            setSelectedEpisode(ep);
                            const servers = Object.keys(ep.embedUrls);
                            if (servers.length > 0) {
                              setSelectedServer(servers[0]);
                            }
                          }}
                          className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-all flex-shrink-0 ${
                            selectedEpisode.id === ep.id
                              ? 'bg-cyan-500 text-black'
                              : 'bg-neutral-800 text-white hover:bg-neutral-700'
                          }`}
                        >
                          E{ep.episodeNumber}
                        </motion.button>
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}