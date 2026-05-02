"use client";
import { useState, useEffect } from "react"
import { motion, Variants, AnimatePresence } from "framer-motion"
import Link from "next/link"
import { Play, Plus, Info, Check } from "lucide-react"
import { useWatchlist } from "@/app/hooks/useWatchlist"
import { Movie } from "@/types";
import Image from "next/image";


// --- Movie Card Component (Refactored) ---
export default function MovieCard({ movie }: { movie: Movie }) {
  const [isHovered, setIsHovered] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const { isInWatchlist, isWatchlistLoading, toggleWatchlist } = useWatchlist({
    movieId: movie.id
  });

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    checkMobile()
    window.addEventListener("resize", checkMobile)
    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  const infoPanelVariants = {
    hidden: {
      opacity: 0,
      x: -20,
      transition: { duration: 0.2, ease: ["easeOut"] },
    },
    visible: {
      opacity: 1,
      x: 0,
      transition: { duration: 0.25, ease: ["easeInOut"], delay: 0.1 },
    },
  } satisfies Variants

  return (
    <motion.div
      onHoverStart={() => !isMobile && setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="relative h-full"
    >
      <motion.div
        animate={{ scale: !isMobile && isHovered ? 1.15 : 1, zIndex: isHovered ? 50 : 1 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        className="relative h-full"
      >
        {/* --- Poster Section (The Anchor) --- */}
        <div className="aspect-[2/3] rounded-lg overflow-hidden bg-neutral-800 shadow-lg">
          <Image
            src={movie.posterPath || "/placeholder.svg"}
            alt={movie.title}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={(e) => {
              e.currentTarget.src = "https://via.placeholder.com/500x750?text=No+Image"
            }}
          />
          <Link href={`/movie/${movie.id}`} passHref>
            <motion.div
              className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer"
              initial={{ opacity: 0 }}
              animate={{ opacity: isHovered ? 1 : 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="w-12 h-12 rounded-full bg-white/25 backdrop-blur-sm flex items-center justify-center border-2 border-white/50">
                <Play className="w-6 h-6 text-white fill-white ml-1" />
              </div>
            </motion.div>
          </Link>
        </div>

        {!isMobile && (
          <AnimatePresence>
            {isHovered && (
              <motion.div
                variants={infoPanelVariants}
                initial="hidden"
                animate="visible"
                exit="hidden"
                className="absolute top-0 left-[100%] w-[256px] h-full pl-3 pointer-events-none"
              >
                <div className="bg-neutral-900 h-full rounded-r-lg shadow-xl pointer-events-auto p-4 flex flex-col justify-between mt-2">
                  <div>
                    <h3 className="text-base font-semibold text-white line-clamp-2 mb-2">{movie.title}</h3>
                    <div className="flex items-center gap-2 text-xs text-neutral-300 mb-2">
                      <span className="text-cyan-400 font-bold">⭐ {movie.rating.toFixed(1)}</span>
                      <span>•</span>
                      <span>{new Date(movie.releaseDate).getFullYear()}</span>
                    </div>
                    <p className="text-xs text-neutral-400 line-clamp-3">{movie.overview}</p>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <motion.button
                      onClick={(e) => {
                        e.preventDefault()
                        window.location.href = `/movie/${movie.id}`
                      }}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="flex-1 bg-white hover:bg-neutral-200 text-black text-sm font-bold py-2 rounded flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-black" />
                      Play
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={toggleWatchlist}
                      disabled={isWatchlistLoading}  // Change from isLoading to isWatchlistLoading
                      className={`flex items-center justify-center w-10 h-10 backdrop-blur-sm border transition-all cursor-pointer ${
                        isInWatchlist 
                          ? 'bg-cyan-500 border-cyan-500' 
                          : 'bg-white/10 border-white/20 hover:bg-white/20'
                      } rounded-full ${isWatchlistLoading ? 'opacity-50 cursor-not-allowed' : ''}`}  // Also change here
                    >
                      {isInWatchlist ? (
                        <Check className="w-4 h-4 text-black" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                    </motion.button>
                    <Link href={`/movie/${movie.id}`} passHref>
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="w-10 h-10 bg-neutral-800 hover:bg-neutral-700 rounded-full flex items-center justify-center border border-neutral-600 transition-all cursor-pointer"
                      >
                        <Info className="w-4 h-4" />
                      </motion.button>
                    </Link>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </motion.div>
    </motion.div>
  )
}