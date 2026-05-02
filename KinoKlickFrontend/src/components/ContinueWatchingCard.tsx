"use client";
import { useState, useEffect } from "react"
import { motion } from "framer-motion"
import Link from "next/link"
import { Play } from "lucide-react";
import { WatchProgressItem } from "@/types";
import Image from "next/image";

// --- Continue Watching Card Component ---
export default function ContinueWatchingCard({ item }: { item: WatchProgressItem }) {
  const [isHovered, setIsHovered] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768)
    }
    checkMobile()
    window.addEventListener("resize", checkMobile)
    return () => window.removeEventListener("resize", checkMobile)
  }, [])

  const displayTitle = item.type === 'episode' 
    ? `${item.seriesTitle} • S${item.seasonNumber}E${item.episodeNumber}`
    : item.title

  const linkUrl = item.type === 'episode'
    ? `/series/${item.seriesId}?autoplay=true&season=${item.seasonNumber}&episode=${item.episodeNumber}`
    : `/movie/${item.movieId}?autoplay=true`

  return (
    <motion.div
      onHoverStart={() => !isMobile && setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className="relative w-80 min-w-[320px] h-44"
    >
      <motion.div
        animate={{ scale: !isMobile && isHovered ? 1.05 : 1 }}
        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
        className="relative w-full h-full rounded-lg overflow-hidden bg-neutral-800 shadow-lg"
      >
        <Image
          src={item.posterPath || "/placeholder.svg"}
          alt={item.title}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = "https://via.placeholder.com/500x280?text=No+Image"
          }}
        />
        
        {/* Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-neutral-700">
          <div 
            className="h-full bg-cyan-400"
            style={{ width: `${item.progressPercentage * 100}%` }}
          />
        </div>

        <Link href={linkUrl} passHref>
          <motion.div
            className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer"
            initial={{ opacity: 0 }}
            animate={{ opacity: isHovered ? 1 : 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="w-12 h-12 rounded-full bg-white/25 backdrop-blur-sm flex items-center justify-center border-2 border-white/50 cursor-pointer">
              <Play className="w-6 h-6 text-white fill-white ml-1" />
            </div>
          </motion.div>
        </Link>

        {/* Info Overlay */}
        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4">
          <h3 className="text-white font-semibold text-sm line-clamp-1">{displayTitle}</h3>
          <p className="text-neutral-300 text-xs">
            {Math.round(item.progressPercentage)}% watched
          </p>
        </div>
      </motion.div>
    </motion.div>
  )
}