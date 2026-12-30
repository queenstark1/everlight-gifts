'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import type { ActionResult } from '@/lib/action-result'
import {
  answerGiftQuestionAction,
  beginGiftVisitAction,
  recordGiftMilestoneAction,
  recordGiftQuizAction,
} from '@/lib/actions/gift-visitor'
import type { MusicType } from '@/lib/gift-content'
import type { GiftMusicItem } from '@/components/gift/types'

/* -------------------------------------------------------------------------- */
/* Visitor state                                                               */
/* -------------------------------------------------------------------------- */

export type GiftProgressState = {
  quizBest: { score: number; total: number } | null
  filmDone: boolean
  completed: boolean
}

export type GiftVisitorSnapshot = {
  id: string
  name: string
  progress: GiftProgressState
}

type VisitorContextValue = {
  ready: boolean
  preview: boolean
  visitor: GiftVisitorSnapshot | null
  enter: (name: string) => Promise<ActionResult>
  recordQuizResult: (score: number, total: number) => void
  markFilmDone: () => void
  markCompleted: () => void
  submitAnswer: (questionId: string, response: string) => Promise<boolean | null>
}

const VisitorContext = createContext<VisitorContextValue | null>(null)

function freshProgress(): GiftProgressState {
  return { quizBest: null, filmDone: false, completed: false }
}

function validateVisitorName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, ' ')
  if (!name) return 'Please tell us your first name.'
  if (name.length > 40) return 'That name is a little long — 40 characters or fewer, please.'
  if (!/^[\p{L}\p{M}][\p{L}\p{M}\s'’.-]*$/u.test(name)) return 'Please use letters, spaces, hyphens or apostrophes.'
  return null
}

function newVisitorId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0
    const value = char === 'x' ? random : (random & 0x3) | 0x8
    return value.toString(16)
  })
}

function isSnapshot(value: unknown): value is GiftVisitorSnapshot {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<GiftVisitorSnapshot>
  return typeof candidate.id === 'string' && typeof candidate.name === 'string' && Boolean(candidate.progress)
}

function readSnapshot(key: string): GiftVisitorSnapshot | null {
  try {
    const raw = window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    if (!isSnapshot(parsed)) return null
    return {
      id: parsed.id,
      name: parsed.name,
      progress: {
        quizBest: parsed.progress.quizBest ?? null,
        filmDone: Boolean(parsed.progress.filmDone),
        completed: Boolean(parsed.progress.completed),
      },
    }
  } catch {
    return null
  }
}

function persistSnapshot(key: string, snapshot: GiftVisitorSnapshot) {
  try {
    window.localStorage.setItem(key, JSON.stringify(snapshot))
    window.sessionStorage.removeItem(key)
  } catch {
    // Persistent storage can be unavailable in hardened browsers; in-memory state still works.
  }
}

export function GiftVisitorProvider({
  token,
  preview = false,
  children,
}: {
  token: string
  preview?: boolean
  children: React.ReactNode
}) {
  const storageKey = `everlight.gift.${token}.visitor`
  const [visitor, setVisitor] = useState<GiftVisitorSnapshot | null>(null)
  const [ready, setReady] = useState(false)
  const visitorRef = useRef<GiftVisitorSnapshot | null>(null)

  useEffect(() => {
    if (preview) {
      setReady(true)
      return
    }
    const stored = readSnapshot(storageKey)
    visitorRef.current = stored
    setVisitor(stored)
    setReady(true)
  }, [preview, storageKey])

  const commit = useCallback(
    (next: GiftVisitorSnapshot | null) => {
      visitorRef.current = next
      setVisitor(next)
      if (next && !preview) persistSnapshot(storageKey, next)
    },
    [preview, storageKey],
  )

  const enter = useCallback(
    async (raw: string): Promise<ActionResult> => {
      const name = raw.trim().replace(/\s+/g, ' ')
      const problem = validateVisitorName(name)
      if (problem) return { ok: false, error: problem }

      const previous = visitorRef.current
      const samePerson = previous && previous.name.toLowerCase() === name.toLowerCase()
      const next: GiftVisitorSnapshot = samePerson
        ? { ...previous, name }
        : { id: newVisitorId(), name, progress: freshProgress() }

      if (preview) {
        commit(next)
        return { ok: true }
      }

      const result = await beginGiftVisitAction({ token, visitorId: next.id, name })
      if (!result.ok) return result
      commit(next)
      return { ok: true }
    },
    [commit, preview, token],
  )

  const patchProgress = useCallback(
    (mutate: (progress: GiftProgressState) => GiftProgressState) => {
      const current = visitorRef.current
      if (!current) return null
      const next = { ...current, progress: mutate(current.progress) }
      commit(next)
      return next
    },
    [commit],
  )

  const recordQuizResult = useCallback(
    (score: number, total: number) => {
      const current = visitorRef.current
      if (!current) return
      patchProgress((progress) => {
        const previous = progress.quizBest
        const better = !previous || total <= 0 || score / total >= previous.score / previous.total
        return { ...progress, quizBest: better ? { score, total } : progress.quizBest }
      })
      if (!preview) void recordGiftQuizAction({ token, visitorId: current.id, score, total }).catch(() => undefined)
    },
    [patchProgress, preview, token],
  )

  const markFilmDone = useCallback(() => {
    const current = visitorRef.current
    if (!current) return
    if (!current.progress.filmDone) patchProgress((progress) => ({ ...progress, filmDone: true }))
    if (!preview) void recordGiftMilestoneAction({ token, visitorId: current.id, milestone: 'film' }).catch(() => undefined)
  }, [patchProgress, preview, token])

  const markCompleted = useCallback(() => {
    const current = visitorRef.current
    if (!current) return
    if (!current.progress.completed) patchProgress((progress) => ({ ...progress, completed: true }))
    if (!preview) void recordGiftMilestoneAction({ token, visitorId: current.id, milestone: 'completed' }).catch(() => undefined)
  }, [patchProgress, preview, token])

  const submitAnswer = useCallback(
    async (questionId: string, response: string): Promise<boolean | null> => {
      const current = visitorRef.current
      if (!current) return null
      if (preview) return null
      try {
        const result = await answerGiftQuestionAction({ token, visitorId: current.id, questionId, response })
        return result.ok && result.data ? result.data.correct : null
      } catch {
        return null
      }
    },
    [preview, token],
  )

  const value = useMemo<VisitorContextValue>(
    () => ({ ready, preview, visitor, enter, recordQuizResult, markFilmDone, markCompleted, submitAnswer }),
    [ready, preview, visitor, enter, recordQuizResult, markFilmDone, markCompleted, submitAnswer],
  )

  return <VisitorContext.Provider value={value}>{children}</VisitorContext.Provider>
}

export function useGiftVisitor(): VisitorContextValue {
  const context = useContext(VisitorContext)
  if (!context) throw new Error('useGiftVisitor must be used inside GiftVisitorProvider')
  return context
}

/* -------------------------------------------------------------------------- */
/* Audio                                                                       */
/* -------------------------------------------------------------------------- */

type AudioContextValue = {
  tracks: GiftMusicItem[]
  activeType: MusicType | null
  playing: boolean
  needsGesture: boolean
  playType: (type: MusicType) => Promise<boolean>
  startPreferred: () => Promise<boolean>
  toggleType: (type: MusicType) => Promise<void>
  stop: () => void
}

const AudioContext = createContext<AudioContextValue | null>(null)

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

export function GiftAudioProvider({ tracks, children }: { tracks: GiftMusicItem[]; children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null)
  const tracksRef = useRef(tracks)
  tracksRef.current = tracks
  const activeRef = useRef<MusicType | null>(null)
  const runRef = useRef(0)
  const fadeTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const pendingSeek = useRef<number>(0)

  const [activeType, setActiveType] = useState<MusicType | null>(null)
  const [playing, setPlaying] = useState(false)
  const [needsGesture, setNeedsGesture] = useState(false)

  const clearFade = useCallback(() => {
    if (fadeTimer.current) {
      clearInterval(fadeTimer.current)
      fadeTimer.current = null
    }
  }, [])

  const fadeTo = useCallback(
    (element: HTMLAudioElement, target: number, seconds: number): Promise<void> =>
      new Promise((resolve) => {
        clearFade()
        if (seconds <= 0.05) {
          element.volume = clamp01(target)
          resolve()
          return
        }

        const from = element.volume
        const startedAt = performance.now()
        const durationMs = seconds * 1000

        fadeTimer.current = setInterval(() => {
          const progress = Math.min(1, (performance.now() - startedAt) / durationMs)
          element.volume = clamp01(from + (target - from) * progress)

          if (progress >= 1) {
            clearFade()
            resolve()
          }
        }, 50)
      }),
    [clearFade],
  )

  const stop = useCallback(() => {
    runRef.current += 1
    clearFade()

    const element = audioRef.current
    if (element) element.pause()

    activeRef.current = null
    setActiveType(null)
    setPlaying(false)
    setNeedsGesture(false)
  }, [clearFade])

  const playType = useCallback(
    async (type: MusicType): Promise<boolean> => {
      const element = audioRef.current
      const track = tracksRef.current.find((item) => item.type === type)

      if (!element || !track) return false

      if (activeRef.current === type && !element.paused) {
        setNeedsGesture(false)
        return true
      }

      const run = ++runRef.current
      const switching = activeRef.current !== null && !element.paused

      clearFade()

      if (switching && track.transition !== 'cut' && track.fadeOut > 0) {
        await fadeTo(element, 0, track.fadeOut)
      }

      if (run !== runRef.current) return false

      element.pause()
      element.loop = type !== 'memory'
      element.src = track.url
      pendingSeek.current = Math.max(0, track.startAt)
      element.volume = track.fadeIn > 0 ? 0 : clamp01(track.volume)

      activeRef.current = type
      setActiveType(type)

      try {
        await element.play()

        if (run !== runRef.current) return false

        setPlaying(true)
        setNeedsGesture(false)

        if (track.fadeIn > 0) {
          void fadeTo(element, clamp01(track.volume), track.fadeIn)
        }

        return true
      } catch {
        if (run === runRef.current) {
          setPlaying(false)
          setNeedsGesture(true)
        }

        return false
      }
    },
    [clearFade, fadeTo],
  )

  const startPreferred = useCallback(async (): Promise<boolean> => {
    const available = tracksRef.current

    const preferred =
      available.find((track) => track.type === 'welcome') ??
      available.find((track) => track.type === 'background') ??
      available[0]

    if (!preferred) return false

    return playType(preferred.type)
  }, [playType])

  const toggleType = useCallback(
    async (type: MusicType) => {
      const element = audioRef.current
      if (!element) return

      if (activeRef.current === type && !element.paused) {
        clearFade()
        element.pause()
        setPlaying(false)
        return
      }

      await playType(type)
    },
    [clearFade, playType],
  )

  useEffect(() => {
    const onVisibility = () => {
      const element = audioRef.current
      if (document.visibilityState === 'hidden' && element && !element.paused) {
        element.pause()
      }
    }

    document.addEventListener('visibilitychange', onVisibility)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      clearFade()
    }
  }, [clearFade])

  const value = useMemo<AudioContextValue>(
    () => ({
      tracks,
      activeType,
      playing,
      needsGesture,
      playType,
      startPreferred,
      toggleType,
      stop,
    }),
    [tracks, activeType, playing, needsGesture, playType, startPreferred, toggleType, stop],
  )

  return (
    <AudioContext.Provider value={value}>
      {children}

      <audio
        ref={audioRef}
        preload="auto"
        onLoadedMetadata={(event) => {
          const element = event.currentTarget
          const target = pendingSeek.current

          if (target > 0 && Number.isFinite(element.duration)) {
            element.currentTime = Math.min(target, Math.max(0, element.duration - 1))
          }
        }}
        onPlaying={() => {
          setPlaying(true)
          setNeedsGesture(false)
        }}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
    </AudioContext.Provider>
  )
}

export function useGiftAudio(): AudioContextValue {
  const context = useContext(AudioContext)
  if (!context) throw new Error('useGiftAudio must be used inside GiftAudioProvider')
  return context
}