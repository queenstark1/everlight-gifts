'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Music2,
  Pause,
  Play,
  Quote,
  RotateCcw,
} from 'lucide-react'

import { Reveal } from '@/components/gift/gift-sections'
import { useGiftAudio, useGiftVisitor } from '@/components/gift/gift-runtime'
import type { GiftPublicDetail, GiftSectionItem } from '@/components/gift/types'
import {
  asString,
  fillGiftTemplate,
  filmScenesOf,
  type FilmLayout,
  type FilmScene,
  type FilmTransition,
  type GiftVars,
} from '@/lib/gift-content'
import { cn } from '@/lib/utils'

type Phase = 'poster' | 'playing' | 'closing'

const OVERLAY_TEXT = '#fbf6ec'

function sprockets(count: number) {
  return Array.from({ length: count }, (_, index) => (
    <span key={index} aria-hidden className="h-2.5 w-3.5 rounded-[2px] bg-[#f5f0e6]/90" />
  ))
}

function layoutFor(scene: FilmScene, fallback: FilmLayout): FilmLayout {
  if (scene.mediaKind === 'quote') return 'quote'
  if (scene.mediaKind === 'video') return scene.layout === 'quote' ? 'quote' : 'video'
  if (scene.layout === 'video' || scene.layout === 'quote') {
    return scene.layout === 'quote' ? 'quote' : fallback === 'video' || fallback === 'quote' ? 'full' : fallback
  }
  return scene.layout
}

export function GiftFilm({
  section,
  detail,
  vars,
  onContinue,
}: {
  section: GiftSectionItem
  detail: GiftPublicDetail
  vars: GiftVars
  onContinue: () => void
}) {
  const content = section.content
  const config = section.config
  const { markFilmDone } = useGiftVisitor()
  const audio = useGiftAudio()

  const sceneDuration = Math.min(20, Math.max(3, typeof config.sceneDuration === 'number' ? config.sceneDuration : 6))
  const transition: FilmTransition = config.transition === 'slide' || config.transition === 'zoom' ? config.transition : 'fade'
  const fallbackLayout: FilmLayout =
    config.layout === 'polaroid' || config.layout === 'strip' || config.layout === 'collage' || config.layout === 'split'
      ? config.layout
      : 'full'

  const scenes = useMemo<FilmScene[]>(() => {
    const explicit = filmScenesOf(content).filter((scene) => scene.mediaKind === 'quote' || Boolean(scene.mediaUrl))
    if (explicit.length > 0) return explicit
    return detail.media
      .filter((item) => item.kind === 'image')
      .map((item) => ({
        id: item.id,
        mediaUrl: item.url,
        mediaKind: 'image' as const,
        layout: fallbackLayout,
        eyebrow: '',
        title: item.caption || '',
        caption: item.description || '',
        verse: '',
        reference: '',
        duration: null,
      }))
  }, [content, detail.media, fallbackLayout])

  const firstScene = scenes[0]
  const firstImage = scenes.find((scene) => scene.mediaKind === 'image' && scene.mediaUrl)?.mediaUrl ?? ''
  const totalScenes = scenes.length
  const runtimeSeconds = scenes.reduce((sum, scene) => sum + (scene.duration ?? sceneDuration), 0)
  const memoryTrack = detail.music.find((track) => track.type === 'memory')
  const backgroundTrack = detail.music.find((track) => track.type === 'background')
  const preferredTrack = memoryTrack ?? backgroundTrack

  const [phase, setPhase] = useState<Phase>('poster')
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [progress, setProgress] = useState(0)
  const progressRef = useRef(0)
  const phaseRef = useRef<Phase>('poster')
  phaseRef.current = phase

  const scene = scenes[Math.min(index, Math.max(0, scenes.length - 1))]
  const durationSeconds = Math.min(30, Math.max(3, scene?.duration ?? sceneDuration))
  const durationMs = durationSeconds * 1000

  const goToScene = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= scenes.length) return
      progressRef.current = 0
      setProgress(0)
      setIndex(nextIndex)
    },
    [scenes.length],
  )

  const finishFilm = useCallback(() => {
    progressRef.current = 0
    setProgress(0)
    setPhase('closing')
    markFilmDone()
    if (backgroundTrack) void audio.playType('background')
    else audio.stop()
  }, [audio, backgroundTrack, markFilmDone])

  const advance = useCallback(() => {
    if (index < scenes.length - 1) goToScene(index + 1)
    else finishFilm()
  }, [finishFilm, goToScene, index, scenes.length])

  // Scene clock: pauses cleanly and resumes from the same frame.
  useEffect(() => {
    if (phase !== 'playing' || paused || !scene || totalScenes === 0) return
    let frame = 0
    let lastPaint = 0
    const start = performance.now() - progressRef.current * durationMs
    const tick = (now: number) => {
      const next = Math.min(1, (now - start) / durationMs)
      progressRef.current = next
      if (now - lastPaint >= 80 || next >= 1) {
        setProgress(next)
        lastPaint = now
      }
      if (next >= 1) {
        advance()
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [advance, durationMs, paused, phase, scene, totalScenes])

  // Pause when the tab is hidden so nobody misses a scene.
  useEffect(() => {
    if (phase !== 'playing') return
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        setPaused(true)
        audio.stop()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [audio, phase])

  const handlePlay = useCallback(() => {
    if (totalScenes === 0) return
    setIndex(0)
    progressRef.current = 0
    setProgress(0)
    setPaused(false)
    setPhase('playing')
    if (preferredTrack) void audio.playType(preferredTrack.type)
  }, [audio, preferredTrack, totalScenes])

  const handleReplay = useCallback(() => {
    if (totalScenes === 0) return
    setIndex(0)
    progressRef.current = 0
    setProgress(0)
    setPaused(false)
    setPhase('playing')
    if (preferredTrack) void audio.playType(preferredTrack.type)
  }, [audio, preferredTrack, totalScenes])

  const togglePlayback = useCallback(() => {
    if (phase !== 'playing') return
    if (paused) {
      setPaused(false)
      if (preferredTrack) void audio.playType(preferredTrack.type)
    } else {
      setPaused(true)
      audio.stop()
    }
  }, [audio, paused, phase, preferredTrack])

  const manualNext = useCallback(() => {
    if (index >= scenes.length - 1) finishFilm()
    else goToScene(index + 1)
  }, [finishFilm, goToScene, index, scenes.length])

  useEffect(() => {
    if (phase !== 'playing') return
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return
      if (event.code === 'Space') {
        event.preventDefault()
        togglePlayback()
      } else if (event.key === 'ArrowRight') {
        manualNext()
      } else if (event.key === 'ArrowLeft' && index > 0) {
        goToScene(index - 1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [goToScene, index, manualNext, phase, togglePlayback])

  const eyebrow = fillGiftTemplate(asString(content.eyebrow, 'A memory film'), vars)
  const title = fillGiftTemplate(asString(content.title, 'Our story in motion'), vars)
  const subtitle = fillGiftTemplate(asString(content.subtitle), vars)

  if (totalScenes === 0 || !firstScene || !scene) {
    return (
      <section
        id={`gift-section-${section.id}`}
        data-section-id={section.id}
        data-section-type="film"
        className="relative scroll-mt-16 bg-[var(--g-bg)] px-5 py-24 text-center text-[var(--g-ink)] sm:px-8"
      >
        <div className="mx-auto max-w-xl">
          <p className="gift-eyebrow opacity-80">{eyebrow}</p>
          <h2 className="gift-display mt-5 text-[clamp(2.4rem,5.4vw,4rem)] leading-none font-medium">The film is being prepared.</h2>
          <p className="mt-5 text-[0.98rem] leading-relaxed opacity-70">
            The scenes for {vars.preferred_name}&apos;s memory film are still being chosen.
          </p>
        </div>
      </section>
    )
  }

  const sectionAttrs = {
    id: `gift-section-${section.id}`,
    'data-section-id': section.id,
    'data-section-type': 'film' as const,
  }

  /* ------------------------------- Poster -------------------------------- */

  if (phase === 'poster') {
    return (
      <section {...sectionAttrs} className="relative isolate flex min-h-[88svh] scroll-mt-16 items-center overflow-hidden bg-[var(--g-bg)] text-[var(--g-ink)]">
        {firstImage ? (
          <>
            <img src={firstImage} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div aria-hidden className="absolute inset-0 bg-[color-mix(in_srgb,var(--g-bg)_78%,transparent)]" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[var(--g-bg)] via-transparent to-[color-mix(in_srgb,var(--g-bg)_70%,transparent)]" />
          </>
        ) : null}
        <div className="relative z-10 mx-auto w-full max-w-6xl px-5 py-24 sm:px-8">
          <div className="max-w-3xl">
            <Reveal>
              <p className="gift-eyebrow flex items-center gap-3">
                <span aria-hidden className="h-px w-8 bg-[var(--g-accent)]" />
                {eyebrow}
              </p>
            </Reveal>
            <Reveal delay={140}>
              <h2 className="gift-display mt-5 text-[clamp(3rem,8vw,7rem)] leading-[0.9] font-medium tracking-[-0.02em] text-balance">{title}</h2>
            </Reveal>
            {subtitle ? (
              <Reveal delay={280}>
                <p className="mt-5 max-w-xl text-[1.02rem] leading-relaxed opacity-80 text-pretty sm:text-[1.08rem]">{subtitle}</p>
              </Reveal>
            ) : null}
            <Reveal delay={400}>
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
                <button type="button" onClick={handlePlay} className="gift-btn group">
                  <span className="grid size-7 place-items-center rounded-full bg-black/10">
                    <Play className="ml-0.5 size-3.5 fill-current" aria-hidden />
                  </span>
                  {fillGiftTemplate(asString(content.playLabel, 'Roll the film'), vars)}
                </button>
                <p className="text-[0.64rem] leading-relaxed font-semibold tracking-[0.16em] opacity-60 uppercase">
                  {totalScenes} scene{totalScenes === 1 ? '' : 's'} · about {Math.max(1, Math.round(runtimeSeconds))} seconds
                  {preferredTrack ? (
                    <span className="mt-1 flex items-center gap-2 opacity-80">
                      <Music2 className="size-3.5 text-[var(--g-accent)]" aria-hidden />
                      Soundtrack · {preferredTrack.title || 'Original score'}
                    </span>
                  ) : null}
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>
    )
  }

  /* ------------------------------- Closing ------------------------------- */

  if (phase === 'closing') {
    return (
      <section {...sectionAttrs} className="relative isolate flex min-h-[88svh] scroll-mt-16 items-center justify-center overflow-hidden bg-[var(--g-bg)] px-5 py-24 text-center text-[var(--g-ink)] sm:px-8">
        {firstImage ? (
          <>
            <img src={firstImage} alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-[color-mix(in_srgb,var(--g-bg)_85%,transparent)] via-[color-mix(in_srgb,var(--g-bg)_82%,transparent)] to-[var(--g-bg)]" />
          </>
        ) : null}
        <div className="relative z-10 mx-auto max-w-3xl">
          <Reveal>
            <p className="gift-eyebrow inline-flex items-center gap-3 opacity-90">
              <span aria-hidden className="h-px w-8 bg-[var(--g-accent)]" />
              {eyebrow}
              <span aria-hidden className="h-px w-8 bg-[var(--g-accent)]" />
            </p>
          </Reveal>
          <Reveal delay={120}>
            <h2 className="gift-display mt-6 text-[clamp(2.9rem,7vw,5.8rem)] leading-[0.92] font-medium text-balance">
              {fillGiftTemplate(asString(content.closingTitle, 'Thank you, {{preferred_name}}.'), vars)}
            </h2>
          </Reveal>
          <Reveal delay={240}>
            <p className="mx-auto mt-6 max-w-2xl text-[1.02rem] leading-relaxed opacity-80 text-pretty">
              {fillGiftTemplate(asString(content.closingBody), vars)}
            </p>
          </Reveal>
          <Reveal delay={320}>
            <p className="gift-display mt-6 text-xl italic opacity-75">With love, {vars.sender}</p>
          </Reveal>
          <Reveal delay={420}>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <button type="button" className="gift-btn" onClick={onContinue}>
                Continue the gift
                <ArrowRight className="size-4" aria-hidden />
              </button>
              <button type="button" className="gift-btn-ghost" onClick={handleReplay}>
                <RotateCcw className="size-3.5" aria-hidden />
                {fillGiftTemplate(asString(content.replayLabel, 'Watch again'), vars)}
              </button>
            </div>
          </Reveal>
          {preferredTrack ? (
            <p className="gift-eyebrow mt-7 text-[0.56rem] opacity-50">Score · {preferredTrack.title || 'Original score'}</p>
          ) : null}
        </div>
      </section>
    )
  }

  /* ------------------------------- Playing ------------------------------- */

  const sceneTitle = fillGiftTemplate(scene.title, vars)
  const sceneCaption = fillGiftTemplate(scene.caption, vars)
  const sceneEyebrow = fillGiftTemplate(scene.eyebrow, vars)

  const overlayText = (
    <div className="relative z-10 max-w-3xl">
      {(sceneEyebrow || scene.reference) ? (
        <div className="gift-eyebrow flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.6rem] opacity-95" style={{ color: 'var(--g-accent)' }}>
          {sceneEyebrow ? <span>{sceneEyebrow}</span> : null}
          {scene.reference ? <span className="opacity-80">{scene.reference}</span> : null}
        </div>
      ) : null}
      {sceneTitle ? (
        <h3
          className="gift-display mt-3 text-[clamp(2.2rem,5.2vw,4.6rem)] leading-[0.95] font-medium tracking-[-0.015em] text-balance"
          style={{ color: OVERLAY_TEXT, textShadow: '0 2px 30px rgba(0,0,0,0.6)' }}
        >
          {sceneTitle}
        </h3>
      ) : null}
      {sceneCaption ? (
        <p
          className="mt-3 max-w-2xl text-[0.95rem] leading-relaxed text-pretty sm:text-[1.03rem]"
          style={{ color: 'color-mix(in srgb, #fbf6ec 82%, transparent)', textShadow: '0 2px 18px rgba(0,0,0,0.65)' }}
        >
          {sceneCaption}
        </p>
      ) : null}
    </div>
  )

  return (
    <section {...sectionAttrs} className="relative w-full scroll-mt-16 select-none bg-[var(--g-bg)] text-[var(--g-ink)]">
      <div className="relative h-[100svh] min-h-[600px] w-full overflow-hidden">
        {/* Scene layers */}
        {scenes.map((item, itemIndex) => {
          const active = itemIndex === index
          const itemLayout = layoutFor(item, fallbackLayout)
          if (item.mediaKind === 'video' && !active) return null
          return (
            <div
              key={item.id}
              aria-hidden={!active}
              className={cn(
                'absolute inset-0 transition-all duration-[1200ms] ease-out',
                transition === 'slide' ? (active ? 'translate-x-0 opacity-100' : 'translate-x-10 opacity-0') : transition === 'zoom' ? (active ? 'scale-100 opacity-100' : 'scale-[1.06] opacity-0') : active ? 'opacity-100' : 'opacity-0',
              )}
            >
              {itemLayout === 'video' && item.mediaKind === 'video' ? (
                <>
                  <video key={item.id} src={item.mediaUrl} autoPlay muted loop playsInline className="absolute inset-0 h-full w-full object-cover" />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/50" />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/10 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 px-5 pb-28 sm:px-10 lg:px-14">{active ? overlayText : null}</div>
                </>
              ) : itemLayout === 'quote' ? (
                <>
                  {item.mediaUrl ? (
                    <>
                      <img src={item.mediaUrl} alt="" className="absolute inset-0 h-full w-full scale-110 object-cover blur-xl" />
                      <div aria-hidden className="absolute inset-0 bg-[color-mix(in_srgb,var(--g-bg)_80%,transparent)]" />
                    </>
                  ) : (
                    <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,var(--g-accent-soft),transparent_65%)]" />
                  )}
                  <div className="relative z-10 flex h-full items-center justify-center px-5 py-24 text-center sm:px-10">
                    <div className="max-w-4xl">
                      <Quote className="mx-auto size-7 text-[var(--g-accent)]" aria-hidden />
                      <p className="gift-display mt-6 text-[clamp(1.9rem,4.6vw,3.7rem)] leading-[1.2] font-medium text-balance italic">
                        “{fillGiftTemplate(item.verse || item.caption || item.title, vars)}”
                      </p>
                      {item.reference ? <p className="gift-eyebrow mt-6 opacity-85">{fillGiftTemplate(item.reference, vars)}</p> : null}
                      {item.title && (item.verse || item.caption) ? (
                        <p className="gift-display mt-4 text-[1.15rem] italic opacity-65">{fillGiftTemplate(item.title, vars)}</p>
                      ) : null}
                    </div>
                  </div>
                </>
              ) : itemLayout === 'polaroid' ? (
                <div className="flex h-full items-center justify-center bg-[var(--g-surface)] px-5 py-24">
                  <div className="text-center">
                    {item.title || item.eyebrow ? (
                      <p className="gift-eyebrow mb-6 opacity-75">{[item.eyebrow, item.title].filter(Boolean).map((piece) => fillGiftTemplate(piece, vars)).join(' · ')}</p>
                    ) : null}
                    <div className="mx-auto w-[min(82vw,520px)] rotate-[-2deg] bg-[var(--g-paper)] p-3 pb-6 text-[var(--g-paper-ink)] shadow-[0_50px_100px_-35px_rgba(0,0,0,0.75)] sm:p-4 sm:pb-8">
                      {item.mediaUrl ? <img src={item.mediaUrl} alt={item.title || ''} className="aspect-[4/3] w-full object-cover" /> : <div className="aspect-[4/3] w-full bg-[var(--g-surface)]" />}
                      {item.caption || item.verse ? (
                        <p className="gift-display mt-5 px-3 text-[1.35rem] leading-snug italic sm:text-[1.55rem]">{fillGiftTemplate(item.caption || item.verse, vars)}</p>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : itemLayout === 'strip' ? (
                <div className="flex h-full flex-col items-center justify-center bg-[#08080a] px-3 py-24 text-[#f5f0e6]">
                  <p className="gift-eyebrow mb-5 text-[0.58rem] text-[var(--g-accent)] opacity-95">
                    {[item.eyebrow, item.title].filter(Boolean).map((piece) => fillGiftTemplate(piece, vars)).join(' · ') || 'Now showing'}
                  </p>
                  <div className="w-full max-w-4xl bg-[#111114] px-3 py-3 shadow-2xl sm:px-5 sm:py-4">
                    <div className="mb-2.5 flex items-center justify-between">{sprockets(18)}</div>
                    {item.mediaUrl ? <img src={item.mediaUrl} alt={item.title || ''} className="aspect-video w-full object-cover" /> : <div className="aspect-video w-full bg-[#1c1c22]" />}
                    <div className="mt-2.5 flex items-center justify-between">{sprockets(18)}</div>
                  </div>
                  {item.caption || item.verse ? (
                    <p className="gift-display mt-6 max-w-2xl px-4 text-center text-[1.35rem] leading-snug italic sm:text-[1.6rem]">
                      {fillGiftTemplate(item.caption || item.verse, vars)}
                    </p>
                  ) : null}
                </div>
              ) : itemLayout === 'collage' ? (
                <div className="relative h-full bg-[var(--g-surface)]">
                  <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-1.5 p-1.5 sm:gap-2 sm:p-2">
                    <div className="relative col-span-2 row-span-2 overflow-hidden rounded-xl">
                      {item.mediaUrl ? <img src={item.mediaUrl} alt={item.title || ''} className="h-full w-full object-cover" /> : <div className="h-full w-full bg-[var(--g-bg)]" />}
                    </div>
                    <div className="overflow-hidden rounded-xl">
                      {item.mediaUrl ? <img src={item.mediaUrl} alt="" className="h-full w-full object-cover object-left" /> : <div className="h-full w-full bg-[var(--g-bg)]" />}
                    </div>
                    <div className="overflow-hidden rounded-xl">
                      {item.mediaUrl ? <img src={item.mediaUrl} alt="" className="h-full w-full object-cover object-right" /> : <div className="h-full w-full bg-[var(--g-bg)]" />}
                    </div>
                  </div>
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 px-5 pb-28 sm:px-10">
                    {item.title || item.caption ? (
                      <>
                        {item.title ? (
                          <h3 className="gift-display text-[clamp(1.9rem,4.5vw,3.6rem)] leading-tight font-medium" style={{ color: OVERLAY_TEXT, textShadow: '0 2px 24px rgba(0,0,0,0.7)' }}>
                            {fillGiftTemplate(item.title, vars)}
                          </h3>
                        ) : null}
                        {item.caption ? (
                          <p className="mt-2 max-w-xl text-[0.95rem] leading-relaxed" style={{ color: 'color-mix(in srgb, #fbf6ec 82%, transparent)', textShadow: '0 2px 16px rgba(0,0,0,0.7)' }}>
                            {fillGiftTemplate(item.caption, vars)}
                          </p>
                        ) : null}
                      </>
                    ) : null}
                  </div>
                </div>
              ) : itemLayout === 'split' ? (
                <div className="grid h-full md:grid-cols-2">
                  <div className="relative min-h-[46svh] overflow-hidden md:min-h-0">
                    {item.mediaUrl ? <img src={item.mediaUrl} alt={item.title || ''} className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-[var(--g-bg)]" />}
                  </div>
                  <div className="flex items-center bg-[var(--g-surface)] px-6 py-8 sm:px-12">
                    <div className="max-w-xl">
                      {item.eyebrow ? <p className="gift-eyebrow text-[0.58rem] text-[var(--g-accent)]">{fillGiftTemplate(item.eyebrow, vars)}</p> : null}
                      {item.title ? <h3 className="gift-display mt-3 text-[clamp(2rem,4.2vw,3.5rem)] leading-[1.0] font-medium text-balance">{fillGiftTemplate(item.title, vars)}</h3> : null}
                      {item.caption ? <p className="mt-4 text-[0.97rem] leading-relaxed opacity-80">{fillGiftTemplate(item.caption, vars)}</p> : null}
                      {item.verse ? <p className="gift-display mt-5 border-l-2 border-[var(--g-accent)] pl-4 text-[1.2rem] leading-snug italic text-[var(--g-accent)]">{fillGiftTemplate(item.verse, vars)}{item.reference ? <span className="mt-1 block text-[0.75rem] not-italic opacity-70">{fillGiftTemplate(item.reference, vars)}</span> : null}</p> : null}
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {item.mediaUrl ? (
                    <img
                      src={item.mediaUrl}
                      alt={active ? item.title : ''}
                      className={cn('absolute inset-0 h-full w-full object-cover', active && (itemIndex % 2 === 0 ? 'scene-ken-a' : 'scene-ken-b'))}
                      style={{ animationPlayState: paused && active ? 'paused' : 'running', '--scene-duration': `${durationSeconds}s` } as React.CSSProperties}
                    />
                  ) : (
                    <div className="absolute inset-0 bg-[var(--g-bg)]" />
                  )}
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/55" />
                  <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/15 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 px-5 pb-28 sm:px-10 lg:px-14">{active ? overlayText : null}</div>
                </>
              )}
            </div>
          )
        })}

        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-20 h-24 bg-gradient-to-b from-black/60 to-transparent" />

        {/* Progress */}
        <div className="absolute inset-x-0 top-[72px] z-30 px-4 sm:px-8">
          <div
            role="progressbar"
            aria-label="Film progress"
            aria-valuemin={1}
            aria-valuemax={totalScenes}
            aria-valuenow={index + 1}
            className="mx-auto flex max-w-6xl gap-1.5"
          >
            {scenes.map((item, itemIndex) => {
              const fill = itemIndex < index ? 100 : itemIndex === index ? progress * 100 : 0
              return (
                <span key={item.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/25">
                  <span
                    className="block h-full rounded-full bg-[var(--g-accent)]"
                    style={{ width: `${fill}%`, transition: itemIndex === index ? 'width 90ms linear' : 'width 300ms ease' }}
                  />
                </span>
              )
            })}
          </div>
        </div>

        {/* Controls */}
        <div className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 px-4 pb-6 sm:px-8">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => goToScene(index - 1)}
              disabled={index === 0}
              aria-label="Previous scene"
              className="grid size-11 place-items-center rounded-full border border-white/25 bg-black/40 text-white/85 backdrop-blur-md transition-colors hover:border-white/60 hover:text-white disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronLeft className="size-4.5" strokeWidth={1.8} aria-hidden />
            </button>
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={paused ? 'Resume film' : 'Pause film'}
              className="grid size-12 place-items-center rounded-full bg-[var(--g-accent)] text-[var(--g-on-accent)] shadow-xl transition-all hover:brightness-105 active:scale-95"
            >
              {paused ? <Play className="ml-0.5 size-4.5 fill-current" aria-hidden /> : <Pause className="size-4.5 fill-current" aria-hidden />}
            </button>
            <button
              type="button"
              onClick={manualNext}
              aria-label={index >= totalScenes - 1 ? 'Finish film' : 'Next scene'}
              className="grid size-11 place-items-center rounded-full border border-white/25 bg-black/40 text-white/85 backdrop-blur-md transition-colors hover:border-white/60 hover:text-white"
            >
              <ChevronRight className="size-4.5" strokeWidth={1.8} aria-hidden />
            </button>
            <span className="ml-2 hidden text-[0.62rem] font-semibold tracking-[0.16em] whitespace-nowrap text-white/70 uppercase sm:inline">
              {String(index + 1).padStart(2, '0')}
              <span className="ml-1 text-white/40">/ {String(totalScenes).padStart(2, '0')}</span>
            </span>
          </div>

          {preferredTrack ? (
            <button
              type="button"
              onClick={() => void audio.toggleType(preferredTrack.type)}
              aria-pressed={audio.activeType === preferredTrack.type && audio.playing}
              aria-label={audio.playing ? `Pause ${preferredTrack.title || 'soundtrack'}` : `Play ${preferredTrack.title || 'soundtrack'}`}
              className="inline-flex h-11 max-w-[56%] items-center gap-2.5 rounded-full border border-white/25 bg-black/40 px-3.5 text-white/85 backdrop-blur-md transition-colors hover:border-white/60 hover:text-white"
            >
              <Music2 className="size-3.5 shrink-0 text-[var(--g-accent)]" aria-hidden />
              <span className="truncate text-[0.66rem] font-semibold tracking-[0.12em] uppercase">{preferredTrack.title || 'Soundtrack'}</span>
            </button>
          ) : null}
        </div>
      </div>
    </section>
  )
}
