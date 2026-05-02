
"use client";
import { motion } from "framer-motion"
import Link from "next/link"
import { Play } from "lucide-react";
import { WatchProgressItem } from "@/types";
import Image from "next/image";

export default function WatchHistoryCard({ item }: { item: WatchProgressItem }) {
  const displayTitle = item.type === 'episode' 
    ? `${item.seriesTitle} • S${item.seasonNumber}E${item.episodeNumber}`
    : item.title

  const linkUrl = item.type === 'episode'
    ? `/tv/${item.seriesId}/season/${item.seasonNumber}/episode/${item.episodeNumber}`
    : `/movie/${item.movieId}`

  return (
    <div className="w-32 sm:w-40 md:w-44 shrink-0">
      <div className="relative aspect-[2/3] rounded-lg overflow-hidden bg-neutral-800 shadow-lg group">
        <Image
          src={item.posterPath || "/placeholder.svg"}
          alt={item.title}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src = "https://via.placeholder.com/500x750?text=No+Image"
          }}
        />
        
        {/* Progress Indicator */}
        <div className="absolute top-2 right-2">
          <div className="w-8 h-8 rounded-full bg-black/80 flex items-center justify-center">
            <span className="text-white text-xs font-bold">
              {Math.round(item.progressPercentage)}%
            </span>
          </div>
        </div>

        <Link href={linkUrl} passHref>
          <motion.div
            className="absolute inset-0 flex items-center justify-center bg-black/40 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <div className="w-10 h-10 rounded-full bg-white/25 backdrop-blur-sm flex items-center justify-center border-2 border-white/50">
              <Play className="w-5 h-5 text-white fill-white ml-0.5" />
            </div>
          </motion.div>
        </Link>

        <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-2">
          <h3 className="text-white text-xs font-medium line-clamp-2">{displayTitle}</h3>
        </div>
      </div>
    </div>
  )
}