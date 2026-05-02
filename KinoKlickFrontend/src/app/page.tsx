"use client"

import { useEffect, useState } from "react"
import { Play, Plus, Info, Check } from "lucide-react"
import Link from "next/link"
import { motion, AnimatePresence } from "framer-motion"
import Navbar from "@/components/Navbar"
import { useWatchlist } from "./hooks/useWatchlist"
import GenreCarousel from "@/components/GenreCarousel"
import ProgressCarousel from "@/components/ProgressCarousel"
import { Movie, WatchProgressItem, TMDBMovie, HomePageData } from '@/types/index'
import axiosInstance from '@/lib/axiosInstance';
import Footer from "@/components/Footer"
import Image from "next/image"

// --- TMDB Config ---
const TMDB_API_KEY = "1709edde126519066e426b1ffecaad20"
const TMDB_BASE_URL = "https://api.themoviedb.org/3"
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p"

// --- Helper: Convert TMDB to Movie ---
const convertTMDBToMovie = (tmdbMovie: TMDBMovie): Movie => ({
  id: tmdbMovie.id,
  title: tmdbMovie.title,
  genres: tmdbMovie.genre_ids.join(","),
  releaseDate: tmdbMovie.release_date,
  rating: tmdbMovie.vote_average,
  posterPath: `${TMDB_IMAGE_BASE}/w500${tmdbMovie.poster_path}`,
  duration: "2h 0m",
  overview: tmdbMovie.overview,
});

// --- Main Component ---
export default function StreamingHomePage() {
  const [homeData, setHomeData] = useState<HomePageData | null>(null)
  const [tmdbPopular, setTmdbPopular] = useState<Movie[]>([])
  const [tmdbTrending, setTmdbTrending] = useState<Movie[]>([])
  const [tmdbUpcoming, setTmdbUpcoming] = useState<Movie[]>([])
  const [continueWatching, setContinueWatching] = useState<WatchProgressItem[]>([])
  const [watchHistory, setWatchHistory] = useState<WatchProgressItem[]>([])
  const [loading, setLoading] = useState(true)
  const [isScrolled, setIsScrolled] = useState(false)
  const [currentFeatured, setCurrentFeatured] = useState(0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(true)
  const [activeProgressTab, setActiveProgressTab] = useState<"continue" | "history">("continue")
  const featuredMovie = homeData?.featured[currentFeatured]
  const { isInWatchlist, isWatchlistLoading, toggleWatchlist } = useWatchlist({
    movieId: featuredMovie?.id
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch local database data
        const localResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/movies/home`)
        const localData = await localResponse.json()
        setHomeData(localData)

        // Fetch TMDB Popular
        const popularResponse = await fetch(
          `${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}&language=en-US&page=1`,
        )
        const popularData = await popularResponse.json()
        setTmdbPopular(popularData.results.slice(0, 12).map(convertTMDBToMovie))

        // Fetch TMDB Trending
        const trendingResponse = await fetch(`${TMDB_BASE_URL}/trending/movie/week?api_key=${TMDB_API_KEY}`)
        const trendingData = await trendingResponse.json()
        setTmdbTrending(trendingData.results.slice(0, 12).map(convertTMDBToMovie))

        // Fetch TMDB Upcoming
        const upcomingResponse = await fetch(
          `${TMDB_BASE_URL}/movie/upcoming?api_key=${TMDB_API_KEY}&language=en-US&page=1`,
        )
        const upcomingData = await upcomingResponse.json()
        setTmdbUpcoming(upcomingData.results.slice(0, 12).map(convertTMDBToMovie))

        // Fetch Continue Watching and Watch History if user is authenticated
        const token = localStorage.getItem('token')
        if (token) {
          try {
            // Fetch Continue Watching
            const continueResponse = await axiosInstance.get(`/watchprogress/continue-watching`)
            setContinueWatching(continueResponse.data)

            // Fetch Watch History
            const historyResponse = await axiosInstance.get(`/watchprogress/history`);
            setWatchHistory(historyResponse.data)
          } catch (error) {
            console.error('Error fetching watch progress data:', error)
          }
        }
      } catch (error) {
        console.error("Error fetching data:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()

    // Scroll listener
    const handleScroll = () => setIsScrolled(window.scrollY > 10)
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  // Auto-rotate featured
  useEffect(() => {
    if (!homeData?.featured.length || !isAutoPlaying) return
    const interval = setInterval(() => {
      setCurrentFeatured((prev) => (prev + 1) % homeData.featured.length)
    }, 6000)
    return () => clearInterval(interval)
  }, [homeData, isAutoPlaying])

  const changeFeatured = (index: number) => {
    setCurrentFeatured(index)
    setIsAutoPlaying(false)
    setTimeout(() => setIsAutoPlaying(true), 10000)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
          className="w-16 h-16 border-4 border-cyan-400 border-t-transparent rounded-full"
        />
      </div>
    )
  }

  if (!homeData) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center text-white">Failed to load content</div>
    )
  }

  const featured = homeData.featured[currentFeatured]
  const featuredBackdrop = featured.posterPath.replace("/w500/", "/original/")
  const hasProgressData = continueWatching.length > 0 || watchHistory.length > 0

  return (
    <div className="min-h-screen bg-black text-white">
      <style jsx global>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      <Navbar isScrolled={isScrolled} />

      <section className="relative h-[70vh] sm:h-[80vh] md:h-screen overflow-hidden">
        <AnimatePresence>
          <motion.div
            key={currentFeatured}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7 }}
            className="absolute inset-0"
          >
            <Image
              src={featuredBackdrop || "/placeholder.svg"}
              alt={featured.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/70 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
          </motion.div>
        </AnimatePresence>

        <div className="relative z-10 container mx-auto px-4 sm:px-6 h-full flex items-center">
          <motion.div
            key={`content-${currentFeatured}`}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.5 }}
            className="max-w-2xl"
          >
            <motion.h1
              className="text-3xl sm:text-4xl md:text-5xl lg:text-7xl font-bold mb-4 sm:mb-6 leading-tight"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              {featured.title}
            </motion.h1>
            <motion.div
              className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-neutral-300 mb-4 sm:mb-6"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            >
              <span className="border border-neutral-600 px-2 py-1 rounded">{featured.rating.toFixed(1)} ⭐</span>
              <span>{new Date(featured.releaseDate).getFullYear()}</span>
              <span>•</span>
              <span>{featured.duration}</span>
              <span>•</span>
              <span className="hidden sm:inline">{featured.genres.split(",")[0]}</span>
            </motion.div>
            <motion.p
              className="text-neutral-300 mb-6 sm:mb-8 text-sm sm:text-base md:text-lg max-w-xl line-clamp-2 sm:line-clamp-3"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.6 }}
            >
              {featured.overview || "Experience an unforgettable cinematic journey."}
            </motion.p>
            <motion.div
              className="flex gap-3 sm:gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.7 }}
            >
              <Link href={`/movie/${featured.id}`}>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-black px-4 sm:px-6 md:px-8 py-2.5 sm:py-3 md:py-4 rounded-full font-bold transition-colors shadow-lg shadow-cyan-500/30 text-sm sm:text-base"
                >
                  <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-black" />
                  <span className="hidden sm:inline">Watch Now</span>
                  <span className="sm:hidden">Watch</span>
                </motion.button>
              </Link>
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={toggleWatchlist}
                disabled={isWatchlistLoading}  // Change from isLoading to isWatchlistLoading
                className={`flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 backdrop-blur-sm border transition-all ${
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
              <Link href={`/movie/${featured.id}`}>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 md:w-14 md:h-14 bg-white/10 backdrop-blur-sm border border-white/20 hover:bg-white/20 rounded-full transition-all"
                >
                  <Info className="w-5 h-5 sm:w-6 sm:h-6" />
                </motion.button>
              </Link>
            </motion.div>
          </motion.div>
        </div>

        {/* Featured Navigation Dots */}
        <div className="absolute bottom-4 sm:bottom-8 left-1/2 -translate-x-1/2 flex gap-2 z-20">
          {homeData.featured.map((_, idx) => (
            <motion.button
              key={idx}
              onClick={() => changeFeatured(idx)}
              whileHover={{ scale: 1.2 }}
              className={`h-1 rounded-full transition-all ${
                idx === currentFeatured ? "w-6 sm:w-8 bg-cyan-400" : "w-4 sm:w-6 bg-white/40 hover:bg-white/60"
              }`}
            />
          ))}
        </div>
      </section>

      <main className="container mx-auto px-4 sm:px-6 -mt-16 sm:-mt-24 md:-mt-32 relative z-20">
        {/* Progress Section (Continue Watching & Watch History) */}
        
        {/* TMDB Popular */}
        {tmdbPopular.length > 0 && <GenreCarousel genre="Popular on TMDB" movies={tmdbPopular} />}

        {/* TMDB Trending */}
        {tmdbTrending.length > 0 && <GenreCarousel genre="Trending This Week" movies={tmdbTrending} />}

          {hasProgressData && (
          <section className="mb-10">
            <div className="flex items-center mb-4">
              <h2 className="text-lg sm:text-xl md:text-2xl font-bold mr-6">Your Watch Progress</h2>
              <div className="flex bg-neutral-800 rounded-lg p-1">
                <button
                  onClick={() => setActiveProgressTab("continue")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeProgressTab === "continue" 
                      ? "bg-cyan-500 text-black" 
                      : "text-neutral-300 hover:text-white"
                  }`}
                >
                  Continue Watching
                </button>
                <button
                  onClick={() => setActiveProgressTab("history")}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    activeProgressTab === "history" 
                      ? "bg-cyan-500 text-black" 
                      : "text-neutral-300 hover:text-white"
                  }`}
                >
                  Watch History
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeProgressTab}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.2 }}
              >
                {activeProgressTab === "continue" && continueWatching.length > 0 && (
                  <ProgressCarousel 
                    title="" 
                    items={continueWatching} 
                    type="continue" 
                  />
                )}
                {activeProgressTab === "history" && watchHistory.length > 0 && (
                  <ProgressCarousel 
                    title="" 
                    items={watchHistory} 
                    type="history" 
                  />
                )}
                {activeProgressTab === "continue" && continueWatching.length === 0 && (
                  <div className="text-center py-8 text-neutral-400">
                    No content to continue watching
                  </div>
                )}
                {activeProgressTab === "history" && watchHistory.length === 0 && (
                  <div className="text-center py-8 text-neutral-400">
                    No watch history found
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </section>
        )}

        {/* Local Database Categories */}
        {homeData.genreCategories.map((category) => (
          <GenreCarousel key={category.genre} genre={category.genre} movies={category.movies} />
        ))}

        {/* TMDB Upcoming */}
        {tmdbUpcoming.length > 0 && <GenreCarousel genre="Coming Soon" movies={tmdbUpcoming} />}
      </main>

       <Footer />
    </div>
  )
}