// src/services/interfaces.ts

export interface Movie {
  id: number
  title: string
  genres: string
  releaseDate: string
  rating: number
  posterPath: string
  duration: string
  overview?: string
}

export interface GenreCategory {
  genre: string
  movies: Movie[]
}

export interface HomePageData {
  featured: Movie[]
  genreCategories: GenreCategory[]
}

export interface TMDBMovie {
  id: number
  title: string
  genre_ids: number[]
  release_date: string
  vote_average: number
  poster_path: string
  backdrop_path: string
  overview: string
}

// --- New Types for Watch Progress ---
export interface WatchProgressItem {
  id: number
  type: "movie" | "episode"
  title: string
  posterPath: string
  progressSeconds: number
  durationSeconds: number
  progressPercentage: number
  lastWatched: string
  movieId: number | null
  episodeId: number | null
  seriesId: number | null
  seriesTitle: string | null
  seasonNumber: number | null
  episodeNumber: number | null
}
