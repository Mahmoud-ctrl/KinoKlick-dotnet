"use client";
import { useState, useEffect, useRef } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { ChevronLeft, ChevronRight } from "lucide-react"
import MovieCard from "./MovieCard"
import { Movie } from "@/types";

// --- Genre Carousel Component ---
export default function GenreCarousel({ genre, movies }: { genre: string; movies: Movie[] }) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [showLeftArrow, setShowLeftArrow] = useState(false)
  const [showRightArrow, setShowRightArrow] = useState(true)

  const checkScroll = () => {
    if (scrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current
      setShowLeftArrow(scrollLeft > 0)
      setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10)
    }
  }

  useEffect(() => {
    checkScroll()
    const ref = scrollRef.current
    ref?.addEventListener("scroll", checkScroll)
    return () => ref?.removeEventListener("scroll", checkScroll)
  }, [movies])

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const scrollAmount = scrollRef.current.offsetWidth * 0.8
      scrollRef.current.scrollBy({
        left: direction === "left" ? -scrollAmount : scrollAmount,
        behavior: "smooth",
      })
    }
  }

  return (
    <section className="mb-10 group">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg sm:text-xl md:text-2xl font-bold">{genre}</h2>
      </div>
      <div className="relative">
        <AnimatePresence>
          {showLeftArrow && (
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => scroll("left")}
              className="hidden md:flex absolute left-0 top-0 bottom-4 z-10 w-12 bg-gradient-to-r from-black via-black/80 to-transparent items-center justify-center hover:w-16 transition-all"
            >
              <ChevronLeft className="w-8 h-8" />
            </motion.button>
          )}
        </AnimatePresence>

        <div
          ref={scrollRef}
          className="flex gap-2 sm:gap-4 overflow-x-auto pb-4 scrollbar-hide scroll-smooth"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none", paddingLeft: "0.5rem", paddingRight: "0.5rem" }}
        >
          {movies.map((movie) => (
            <div key={movie.id} className="w-32 sm:w-40 md:w-44 shrink-0">
              <MovieCard movie={movie} />
            </div>
          ))}
        </div>

        <AnimatePresence>
          {showRightArrow && (
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => scroll("right")}
              className="hidden md:flex absolute right-0 top-0 bottom-4 z-10 w-12 bg-gradient-to-l from-black via-black/80 to-transparent items-center justify-center hover:w-16 transition-all"
            >
              <ChevronRight className="w-8 h-8" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </section>
  )
}