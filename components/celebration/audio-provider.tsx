'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'

export type TrackKey = 'welcome' | 'memory'

type TrackConfig = { url: string; title: string }

type AudioContextValue = {
  active: TrackKey | null
  playing: boolean
  needsGesture: boolean
  unavailable: boolean
  contextTrack: TrackKey
  currentTitle: string
  playTrack: (track: TrackKey) => Promise<boolean>
  toggle: () => Promise<void>
  pause: () => void
}

const AudioContext = createContext<AudioContextValue | null>(null)

export function AudioProvider({
  welcome,
  memory,
  children,
}: {
  welcome: TrackConfig
  memory: TrackConfig
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const [active, setActive] = useState<TrackKey | null>(null)
  const [playing, setPlaying] = useState(false)
  const [needsGesture, setNeedsGesture] = useState(false)
  const [unavailable, setUnavailable] = useState(false)

  const welcomeRef = useRef<HTMLAudioElement>(null)
  const memoryRef = useRef<HTMLAudioElement>(null)
  const playingRef = useRef(false)
  const activeRef = useRef<TrackKey | null>(null)
  const configRef = useRef({ welcome, memory })
  configRef.current = { welcome, memory }

  const contextTrack: TrackKey = pathname.startsWith('/film') || pathname.startsWith('/card') ? 'memory' : 'welcome'
  const contextTrackRef = useRef<TrackKey>(contextTrack)
  contextTrackRef.current = contextTrack

  const elementFor = useCallback((track: TrackKey) => {
    return track === 'welcome' ? welcomeRef.current : memoryRef.current
  }, [])

  const playTrack = useCallback(
    async (track: TrackKey): Promise<boolean> => {
      const element = elementFor(track)
      if (!element) return false
      const otherKey: TrackKey = track === 'welcome' ? 'memory' : 'welcome'
      const other = elementFor(otherKey)
      if (other && !other.paused) {
        other.pause()
        other.currentTime = 0
      }
      element.volume = 0.86
      try {
        await element.play()
        activeRef.current = track
        playingRef.current = true
        setActive(track)
        setPlaying(true)
        setNeedsGesture(false)
        setUnavailable(false)
        return true
      } catch {
        activeRef.current = track
        playingRef.current = false
        setActive(track)
        setPlaying(false)
        setNeedsGesture(true)
        return false
      }
    },
    [elementFor],
  )

  const pause = useCallback(() => {
    for (const ref of [welcomeRef, memoryRef]) {
      const element = ref.current
      if (element && !element.paused) element.pause()
    }
    playingRef.current = false
    setPlaying(false)
  }, [])

  const toggle = useCallback(async () => {
    if (playingRef.current && activeRef.current) {
      pause()
      return
    }
    const target = activeRef.current ?? contextTrackRef.current
    await playTrack(target)
  }, [pause, playTrack])

  useEffect(() => {
    if (pathname === '/') {
      pause()
      activeRef.current = null
      setActive(null)
      setNeedsGesture(false)
      return
    }
    // Returning to the quiz leaves the memory film's score behind.
    if (pathname.startsWith('/quiz') && activeRef.current === 'memory') {
      const element = memoryRef.current
      if (element && !element.paused) element.pause()
      activeRef.current = null
      playingRef.current = false
      setActive(null)
      setPlaying(false)
      setNeedsGesture(false)
    }
  }, [pathname, pause])

  // Pause politely if the tab is hidden for a long time; resumes only when the visitor asks.
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden' && playingRef.current) {
        pause()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [pause])

  const onPlaying = (track: TrackKey) => {
    activeRef.current = track
    playingRef.current = true
    setActive(track)
    setPlaying(true)
    setNeedsGesture(false)
  }

  const onPause = (track: TrackKey) => {
    if (activeRef.current === track) {
      playingRef.current = false
      setPlaying(false)
    }
  }

  const onError = () => {
    setUnavailable(true)
    playingRef.current = false
    setPlaying(false)
  }

  const currentConfig = active ? configRef.current[active] : configRef.current[contextTrack]

  const value = useMemo<AudioContextValue>(
    () => ({
      active,
      playing,
      needsGesture,
      unavailable,
      contextTrack,
      currentTitle: currentConfig.title,
      playTrack,
      toggle,
      pause,
    }),
    [active, playing, needsGesture, unavailable, contextTrack, currentConfig.title, playTrack, toggle, pause],
  )

  return (
    <AudioContext.Provider value={value}>
      {children}
      <audio
        ref={welcomeRef}
        src={welcome.url}
        loop
        preload="none"
        onPlaying={() => onPlaying('welcome')}
        onPause={() => onPause('welcome')}
        onError={onError}
      />
      <audio
        ref={memoryRef}
        src={memory.url}
        loop
        preload="none"
        onPlaying={() => onPlaying('memory')}
        onPause={() => onPause('memory')}
        onError={onError}
      />
    </AudioContext.Provider>
  )
}

export function useAudio(): AudioContextValue {
  const context = useContext(AudioContext)
  if (!context) throw new Error('useAudio must be used inside AudioProvider')
  return context
}
