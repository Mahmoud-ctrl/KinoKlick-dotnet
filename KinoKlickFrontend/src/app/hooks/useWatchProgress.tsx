import { useEffect, useRef, useState, useCallback } from 'react'
import axiosInstance from '@/lib/axiosInstance'

interface ProgressData {
  currentTime: number
  duration: number
  percentComplete: number
}

export function useWatchProgress(
  movieId?: number, 
  episodeId?: number, 
  isPlayerOpen?: boolean, 
  selectedServer?: string
) {
  const [startPosition, setStartPosition] = useState(0)
  const lastSavedProgress = useRef(0)

  // Load saved progress when component mounts or when movieId/episodeId changes
  useEffect(() => {
    if (!movieId && !episodeId) {
      return
    }

    const loadProgress = async () => {
      const token = localStorage.getItem('token')
      
      if (!token) {
        return
      }

      try {
        const queryParam = movieId ? `movieId=${movieId}` : `episodeId=${episodeId}`
        const response = await axiosInstance.get(`/watchprogress/get?${queryParam}`)

        if (response.status === 200 && response.data) {
          const progressSeconds = response.data.progressSeconds || 0
          setStartPosition(progressSeconds)
          lastSavedProgress.current = progressSeconds
        }
      } catch (error) {
        console.error('Error loading progress:', error)
      }
    }

    loadProgress()
    
    // Reset lastSavedProgress when movie/episode changes
    lastSavedProgress.current = 0
  }, [movieId, episodeId])

  // Reset throttle when server changes to avoid cross-contamination
  useEffect(() => {
    lastSavedProgress.current = 0
  }, [selectedServer])

  // Save progress function
  const saveProgress = useCallback(async (currentTime: number, duration: number) => {
    const token = localStorage.getItem('token')
    
    if (!token) {
      console.error('No token found!')
      return
    }

    try {
      const body = {
        movieId: movieId || null,
        episodeId: episodeId || null,
        progressSeconds: Math.floor(currentTime),
        durationSeconds: Math.floor(duration)
      }
      
      await axiosInstance.post('/watchprogress/update', body)
    } catch (error) {
      console.error('Error saving progress:', error)
    }
  }, [movieId, episodeId])

  // Parse different API event formats
  const parseProgressEvent = useCallback((event: MessageEvent): ProgressData | null => {
    try {
      const message = typeof event.data === 'string' ? JSON.parse(event.data) : event.data

      // VidLink format: event.data.type === 'MEDIA_DATA'
      if (event.origin === 'https://vidlink.pro' && message?.type === 'MEDIA_DATA') {
        const mediaData = message.data
        if (mediaData?.currentTime !== undefined && mediaData?.duration !== undefined) {
          return {
            currentTime: mediaData.currentTime,
            duration: mediaData.duration,
            percentComplete: (mediaData.currentTime / mediaData.duration) * 100
          }
        }
      }

      // VidKing format: stringified JSON with progress data
      if (selectedServer?.includes('vidking.net')) {
        if (message?.currentTime !== undefined && message?.duration !== undefined) {
          return {
            currentTime: message.currentTime,
            duration: message.duration,
            percentComplete: message.percentComplete || (message.currentTime / message.duration) * 100
          }
        }
      }

      // Generic PLAYER_EVENT format
      if (message?.type === 'PLAYER_EVENT' && message.data) {
        const { currentTime, duration, progress } = message.data
        if (currentTime !== undefined && duration !== undefined) {
          return {
            currentTime,
            duration,
            percentComplete: progress || (currentTime / duration) * 100
          }
        }
      }

      if (message?.currentTime !== undefined && message?.duration !== undefined) {
        return {
          currentTime: message.currentTime,
          duration: message.duration,
          percentComplete: message.percentComplete || (message.currentTime / message.duration) * 100
        }
      }

      return null
    } catch (error) {
      console.debug('Non-progress message received:', error)
      return null
    }
  }, [selectedServer])

  // Listen to postMessage events from iframe
  useEffect(() => {
    if (!isPlayerOpen) {
      return
    }

    // Track if save is in progress to prevent duplicate saves
    let isSaving = false

    const handleMessage = async (event: MessageEvent) => {
      const progressData = parseProgressEvent(event)

      if (progressData && progressData.duration > 0) {
        // Save progress (throttled to avoid too many requests)
        const timeSinceLastSave = Math.abs(progressData.currentTime - lastSavedProgress.current)
        
        // Save every 10 seconds of video time, and prevent duplicate saves
        if (timeSinceLastSave >= 10 && !isSaving) {
          isSaving = true
          try {
            await saveProgress(progressData.currentTime, progressData.duration)
            lastSavedProgress.current = progressData.currentTime
          } finally {
            isSaving = false
          }
        }
      }
    }

    window.addEventListener('message', handleMessage)

    return () => {
      window.removeEventListener('message', handleMessage)
      isSaving = false
    }
  }, [isPlayerOpen, selectedServer, parseProgressEvent, saveProgress])

  return { startPosition }
}