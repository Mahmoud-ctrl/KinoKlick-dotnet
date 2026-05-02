'use client';

import { notFound } from 'next/navigation';
import { Play, Plus, Share2, Clock, Calendar, Star, Film, X, ChevronLeft, Check } from 'lucide-react';
import { useState, useEffect, use } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import { useWatchProgress } from '@/app/hooks/useWatchProgress';
import { useWatchlist } from '@/app/hooks/useWatchlist';
import Footer from '@/components/Footer';
import Image from 'next/image';

interface MovieDetails {
  id: number;
  title: string;
  genres: string;
  releaseDate: string;
  rating: number;
  duration: string;
  overview: string;
  posterPath: string;
  topBilledCast: string;
  castImages: string;
  topBilledCastNames: string;
  trailerLink: string;
  backgroundImage: string | null;
  embedUrls: Record<string, string>;
}

interface RecommendedMovie {
  id: number;
  title: string;
  genres: string;
  releaseDate: string;
  rating: number;
  posterPath: string;
  duration: string;
  overview: string;
}

async function getMovieDetails(id: string): Promise<MovieDetails | null> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/movies/${id}`, {
      cache: 'no-store',
    });

    if (!res.ok) {
      return null;
    }

    return await res.json();
  } catch (error) {
    console.error('Error fetching movie details:', error);
    return null;
  }
}

async function getRecommendedMovies(id: string): Promise<RecommendedMovie[]> {
  try {
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/movies/${id}/recommended`, {
      cache: 'no-store',
    });

    if (!res.ok) {
      return [];
    }

    return await res.json();
  } catch (error) {
    console.error('Error fetching recommended movies:', error);
    return [];
  }
}

export default function MovieDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const [movie, setMovie] = useState<MovieDetails | null>(null);
  const [recommendedMovies, setRecommendedMovies] = useState<RecommendedMovie[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [selectedServer, setSelectedServer] = useState<string>('');
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const { startPosition } = useWatchProgress(
    movie?.id ?? undefined, 
    undefined, 
    isPlayerOpen,
    selectedServer 
  )
  const { isInWatchlist, isWatchlistLoading, toggleWatchlist } = useWatchlist({
    movieId: movie?.id
  });
  const [redirectCount, setRedirectCount] = useState(0);
  const redirectUrl = "https://www.effectivegatecpm.com/exybs1ynh?key=15fe60fb12c9a9700d1f57a4476dfc71";

  const handleWatchClick = () => {
    if (redirectCount < 2) {
      setRedirectCount(prev => prev + 1);
      window.open(redirectUrl, '_blank');
    } else {
      setIsPlayerOpen(true);
    }
  };

  useEffect(() => {
    setIsLoading(true);
    Promise.all([
      getMovieDetails(resolvedParams.id),
      getRecommendedMovies(resolvedParams.id)
    ]).then(([movieData, recommendedData]) => {
      if (movieData) {
        setMovie(movieData);
        const servers = Object.keys(movieData.embedUrls);
        if (servers.length > 0) {
          setSelectedServer(servers[0]);
        }
      }
      setRecommendedMovies(recommendedData);
      setIsLoading(false);
    });

    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    window.addEventListener('scroll', handleScroll);
    
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    handleResize();
    window.addEventListener('resize', handleResize);
    
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [resolvedParams.id]);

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
  // Check if autoplay parameter is present
  const searchParams = new URLSearchParams(window.location.search);
  if (searchParams.get('autoplay') === 'true' && movie) {
    // Small delay to ensure everything is loaded
    setTimeout(() => {
      setIsPlayerOpen(true);
    }, 500);
  }
}, [movie]);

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

  if (!movie) {
    return notFound();
  }

  const releaseYear = movie.releaseDate
    ? new Date(movie.releaseDate).getFullYear()
    : undefined;

  const genresArray = movie.genres ? movie.genres.split(',').map((g) => g.trim()) : [];

  const castNames = movie.topBilledCastNames
    ? movie.topBilledCastNames.split(',').map((n) => n.trim())
    : [];
  const castActors = movie.topBilledCast
    ? movie.topBilledCast.split(',').map((a) => a.trim())
    : [];
  const castImageUrls = movie.castImages
    ? movie.castImages.split(',').map((u) => u.trim())
    : [];

  const topCast = castActors.slice(0, 6).map((actor, index) => ({
    actorName: actor,
    characterName: castNames[index] || 'Character Unknown',
    imageUrl: castImageUrls[index] || '/placeholder-cast.png',
  }));

  const trailerUrl = movie.trailerLink;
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

  const serverOptions = Object.keys(movie.embedUrls);
  const currentEmbedUrl = movie.embedUrls[selectedServer];

  return (
    <div className="min-h-screen bg-black text-white">
      <Navbar isScrolled={isScrolled} />

      {/* Hero Section */}
      <section className="relative h-screen overflow-hidden">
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
              title={`${movie.title} Trailer`}
              frameBorder="0"
              allow="autoplay; encrypted-media"
              style={{
                pointerEvents: 'none',
                transform: 'scale(1.5)',
                transformOrigin: 'center center'
              }}
            ></iframe>
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
          </motion.div>
        ) : (
          // Fallback to backdrop/poster image
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7 }}
            className="absolute inset-0"
          >
            <Image
              src={movie.backgroundImage || movie.posterPath}
              alt={movie.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
          </motion.div>
        )}

        <div className="relative z-10 container mx-auto px-6 h-full flex items-center">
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
              {movie.title}
            </motion.h1>

            <motion.div
              className="flex items-center gap-4 text-sm text-neutral-300 mb-6 flex-wrap"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <span className="border border-cyan-500 px-3 py-1 rounded-full text-cyan-400 font-semibold">
                ⭐ {movie.rating.toFixed(1)}
              </span>
              {releaseYear && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  {releaseYear}
                </span>
              )}
              {movie.duration && (
                <span className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  {movie.duration}
                </span>
              )}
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
              {movie.overview || 'No description available.'}
            </motion.p>

            <motion.div
              className="flex gap-4 flex-wrap"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
            >
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleWatchClick}
                className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-black px-8 py-4 rounded-full font-bold transition-colors shadow-lg shadow-cyan-500/30"
              >
                <Play className="w-5 h-5 fill-black" />
                Watch Now
              </motion.button>

              <div className="relative">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20 px-6 py-4 rounded-full font-medium transition-all"
                >
                  Server: {selectedServer}
                </motion.button>
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleWatchlist}
                disabled={isWatchlistLoading}
                className={`flex items-center justify-center w-14 h-14 backdrop-blur-sm border transition-all ${
                  isInWatchlist 
                    ? 'bg-cyan-500 border-cyan-500' 
                    : 'bg-white/10 border-white/20 hover:bg-white/20'
                } rounded-full ${isWatchlistLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                {isInWatchlist ? (
                  <Check className="w-6 h-6 text-black" />
                ) : (
                  <Plus className="w-6 h-6" />
                )}
              </motion.button>

              {trailerEmbedUrl && (
                <a href={movie.trailerLink} target="_blank" rel="noopener noreferrer">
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
                  title={`${movie.title} Trailer`}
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

          {/* Recommended Movies Section */}
          {recommendedMovies.length > 0 && (
            <motion.section
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="text-3xl font-bold mb-6">You May Also Like</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {recommendedMovies.slice(0, isMobile ? 6 : 5).map((recMovie, index) => (
                  <Link key={recMovie.id} href={`/movie/${recMovie.id}`}>
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: index * 0.05 }}
                      whileHover={{ scale: 1.05, y: -8 }}
                      className="group cursor-pointer"
                    >
                      <div className="relative aspect-[2/3] rounded-lg overflow-hidden shadow-lg bg-neutral-900">
                        <Image
                          src={recMovie.posterPath}
                          alt={recMovie.title}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-110"
                          onError={(e) => {
                            e.currentTarget.src = 'https://via.placeholder.com/500x750?text=No+Poster';
                          }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                        
                        {/* Rating Badge */}
                        <div className="absolute top-2 right-2 bg-black/80 backdrop-blur-sm px-2 py-1 rounded-full flex items-center gap-1">
                          <Star className="w-3 h-3 fill-yellow-400 text-yellow-400" />
                          <span className="text-xs font-semibold">{recMovie.rating.toFixed(1)}</span>
                        </div>

                        {/* Play Button Overlay */}
                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <div className="w-12 h-12 rounded-full bg-cyan-500 flex items-center justify-center shadow-lg">
                            <Play className="w-6 h-6 fill-black text-black ml-1" />
                          </div>
                        </div>
                      </div>

                      {/* Movie Info */}
                      <div className="mt-3 space-y-1">
                        <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-cyan-400 transition-colors">
                          {recMovie.title}
                        </h3>
                        <div className="flex items-center gap-2 text-xs text-neutral-400">
                          {recMovie.releaseDate && (
                            <span>{new Date(recMovie.releaseDate).getFullYear()}</span>
                          )}
                          {recMovie.duration && (
                            <>
                              <span>â€¢</span>
                              <span>{recMovie.duration}</span>
                            </>
                          )}
                        </div>
                        {recMovie.genres && (
                          <p className="text-xs text-neutral-500 line-clamp-1">
                            {recMovie.genres.split(',').slice(0, 2).join(', ')}
                          </p>
                        )}
                      </div>
                    </motion.div>
                  </Link>
                ))}
              </div>
            </motion.section>
          )}
        </div>
      </main>

      {/* Video Player Modal */}
      <AnimatePresence>
        {isPlayerOpen && (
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
                    <h3 className="text-base sm:text-lg font-bold text-white truncate">{movie.title}</h3>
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
                    title={`${movie.title} - ${selectedServer}`}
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
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}