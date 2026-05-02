import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { createRoot } from 'react-dom/client'
import axiosInstance from '@/lib/axiosInstance';
import AuthModal from '@/components/AuthModal'

interface UseWatchlistOptions {
  movieId?: number
  seriesId?: number
}

export function useWatchlist({ movieId, seriesId }: UseWatchlistOptions) {
  const router = useRouter()
  const [isInWatchlist, setIsInWatchlist] = useState(false)
  const [isWatchlistLoading, setIsWatchlistLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Show auth modal programmatically
  const showAuthModal = useCallback(() => {
    const modalContainer = document.createElement('div')
    document.body.appendChild(modalContainer)

    const handleSignIn = () => {
      cleanup()
      router.push('/auth')
    }

    const handleClose = () => {
      cleanup()
    }

    const cleanup = () => {
      root.unmount()
      document.body.removeChild(modalContainer)
    }

    const root = createRoot(modalContainer)
    root.render(
      <AuthModal 
        open={true} 
        onClose={handleClose} 
        onSignIn={handleSignIn} 
      />
    )
  }, [router])

  // Check if item is in watchlist
  const checkWatchlist = useCallback(async () => {
    if (!movieId && !seriesId) {
      return
    }

    const token = localStorage.getItem('token')
    if (!token) {
      console.log('⚠️ No auth token, skipping watchlist check')
      return
    }

    try {
      const queryParam = movieId ? `movieId=${movieId}` : `seriesId=${seriesId}`
      const response = await axiosInstance.get(`/watchlist/check?${queryParam}`)
      setIsInWatchlist(response.data.isInWatchlist)
    } catch (err) {
      console.error('Error checking watchlist:', err)
    }
  }, [movieId, seriesId])

  // Add to watchlist
  const addToWatchlist = useCallback(async () => {
    const token = localStorage.getItem('token')
    
    if (!token) {
      showAuthModal()
      return false
    }

    if (!movieId && !seriesId) {
      setError('Invalid item')
      return false
    }

    setIsWatchlistLoading(true)
    setError(null)

    try {
      const response = await axiosInstance.post('/watchlist/add', {
        movieId: movieId || null,
        seriesId: seriesId || null
      })
      if (response.status === 200) {
        setIsInWatchlist(true)
        return true
      } else {
        setError('Failed to add to watchlist')
        return false
      }
    } catch (err) {
      console.error('Error adding to watchlist:', err)
      setError('Network error')
      return false
    } finally {
      setIsWatchlistLoading(false)
    }
  }, [movieId, seriesId, showAuthModal])

  // Remove from watchlist
  const removeFromWatchlist = useCallback(async () => {
    const token = localStorage.getItem('token')
    
    if (!token) {
      showAuthModal()
      return false
    }

    if (!movieId && !seriesId) {
      setError('Invalid item')
      return false
    }

    setIsWatchlistLoading(true)
    setError(null)

    try {
      const queryParam = movieId ? `movieId=${movieId}` : `seriesId=${seriesId}`
      const response = await axiosInstance.delete(`/watchlist/remove?${queryParam}`)
      if (response.status === 200) {
        setIsInWatchlist(false)
        return true
      } else {
        setError('Failed to remove from watchlist')
        return false
      }
    } catch (err) {
      console.error('Error removing from watchlist:', err)
      setError('Network error')
      return false
    } finally {
      setIsWatchlistLoading(false)
    }
  }, [movieId, seriesId, showAuthModal])

  // Toggle watchlist status
  const toggleWatchlist = useCallback(async () => {
    if (isInWatchlist) {
      return await removeFromWatchlist()
    } else {
      return await addToWatchlist()
    }
  }, [isInWatchlist, addToWatchlist, removeFromWatchlist])

  // Check watchlist status on mount and when movieId/seriesId changes
  useEffect(() => {
    checkWatchlist()
  }, [checkWatchlist])

  return {
    isInWatchlist,
    isWatchlistLoading,
    error,
    addToWatchlist,
    removeFromWatchlist,
    toggleWatchlist,
    refetch: checkWatchlist
  }
}