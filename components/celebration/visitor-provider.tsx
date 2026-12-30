'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

import { beginVisitAction, recordMilestoneAction, recordQuizResultAction } from '@/lib/actions/visitor'
import type { ActionResult } from '@/lib/action-result'

const STORAGE_KEY = 'everlight.visitor.v1'

export type QuizBest = { score: number; total: number }

export type VisitorProgress = {
  quizBest: QuizBest | null
  filmDone: boolean
  cardOpened: boolean
}

export type VisitorSnapshot = {
  id: string
  name: string
  progress: VisitorProgress
}

type VisitorContextValue = {
  ready: boolean
  visitor: VisitorSnapshot | null
  enter: (name: string) => Promise<ActionResult>
  recordQuizResult: (score: number, total: number) => void
  markFilmDone: () => void
  markCardOpened: () => void
}

const VisitorContext = createContext<VisitorContextValue | null>(null)

function freshProgress(): VisitorProgress {
  return { quizBest: null, filmDone: false, cardOpened: false }
}

function isSnapshot(value: unknown): value is VisitorSnapshot {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<VisitorSnapshot>
  return typeof candidate.id === 'string' && typeof candidate.name === 'string' && !!candidate.progress
}

function readStored(): VisitorSnapshot | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) ?? window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as unknown
    if (!isSnapshot(parsed)) return null
    return {
      id: parsed.id,
      name: parsed.name,
      progress: {
        quizBest: parsed.progress.quizBest ?? null,
        filmDone: Boolean(parsed.progress.filmDone),
        cardOpened: Boolean(parsed.progress.cardOpened),
      },
    }
  } catch {
    return null
  }
}

function persist(snapshot: VisitorSnapshot) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot))
    window.sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // Persistent storage can be unavailable in hardened browsers; the in-memory state still works.
  }
}

function validateName(raw: string): string | null {
  const name = raw.trim().replace(/\s+/g, ' ')
  if (!name) return 'Please tell us your first name.'
  if (name.length > 40) return 'That name is a little long — 40 characters or fewer, please.'
  if (!/^[\p{L}\p{M}][\p{L}\p{M}\s'’.-]*$/u.test(name)) {
    return 'Please use letters, spaces, hyphens or apostrophes.'
  }
  return null
}

function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0
    const value = char === 'x' ? random : (random & 0x3) | 0x8
    return value.toString(16)
  })
}

export function VisitorProvider({ children }: { children: React.ReactNode }) {
  const [visitor, setVisitor] = useState<VisitorSnapshot | null>(null)
  const [ready, setReady] = useState(false)
  const visitorRef = useRef<VisitorSnapshot | null>(null)

  useEffect(() => {
    const stored = readStored()
    visitorRef.current = stored
    setVisitor(stored)
    setReady(true)
  }, [])

  const commit = useCallback((next: VisitorSnapshot) => {
    visitorRef.current = next
    setVisitor(next)
    persist(next)
  }, [])

  const enter = useCallback(
    async (raw: string): Promise<ActionResult> => {
      const name = raw.trim().replace(/\s+/g, ' ')
      const problem = validateName(name)
      if (problem) return { ok: false, error: problem }

      const previous = visitorRef.current
      const samePerson = previous && previous.name.toLowerCase() === name.toLowerCase()
      const next: VisitorSnapshot = samePerson
        ? { ...previous, name }
        : { id: newId(), name, progress: freshProgress() }

      commit(next)
      void beginVisitAction({ visitorId: next.id, name }).catch(() => undefined)
      return { ok: true }
    },
    [commit],
  )

  const updateProgress = useCallback(
    (mutate: (progress: VisitorProgress) => VisitorProgress) => {
      const current = visitorRef.current
      if (!current) return
      commit({ ...current, progress: mutate(current.progress) })
    },
    [commit],
  )

  const recordQuizResult = useCallback(
    (score: number, total: number) => {
      const current = visitorRef.current
      if (!current) return
      const previous = current.progress.quizBest
      const better = !previous || total <= 0 || score / total >= previous.score / previous.total
      updateProgress((progress) => ({
        ...progress,
        quizBest: better ? { score, total } : progress.quizBest,
      }))
      void recordQuizResultAction({ visitorId: current.id, score, total }).catch(() => undefined)
    },
    [updateProgress],
  )

  const markFilmDone = useCallback(() => {
    const current = visitorRef.current
    if (!current) return
    if (!current.progress.filmDone) {
      updateProgress((progress) => ({ ...progress, filmDone: true }))
    }
    void recordMilestoneAction({ visitorId: current.id, milestone: 'film' }).catch(() => undefined)
  }, [updateProgress])

  const markCardOpened = useCallback(() => {
    const current = visitorRef.current
    if (!current) return
    if (!current.progress.cardOpened) {
      updateProgress((progress) => ({ ...progress, cardOpened: true }))
    }
    void recordMilestoneAction({ visitorId: current.id, milestone: 'card' }).catch(() => undefined)
  }, [updateProgress])

  const value = useMemo<VisitorContextValue>(
    () => ({ ready, visitor, enter, recordQuizResult, markFilmDone, markCardOpened }),
    [ready, visitor, enter, recordQuizResult, markFilmDone, markCardOpened],
  )

  return <VisitorContext.Provider value={value}>{children}</VisitorContext.Provider>
}

export function useVisitor(): VisitorContextValue {
  const context = useContext(VisitorContext)
  if (!context) throw new Error('useVisitor must be used inside VisitorProvider')
  return context
}
