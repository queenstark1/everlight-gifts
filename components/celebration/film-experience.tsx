'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Music2,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react'

import { AmbientField } from '@/components/celebration/ambient-field'
import { useAudio } from '@/components/celebration/audio-provider'
import { PersonalizedText } from '@/components/celebration/personalized-text'
import { useVisitor } from '@/components/celebration/visitor-provider'
import type { MemoryScene, SiteSettings, TemplateVars } from '@/lib/content'
import { cn } from '@/lib/utils'

type FilmSettings = {
  brand: SiteSettings['brand']
  filmCopy: SiteSettings['filmCopy']
}

type Phase = 'poster' | 'playing' | 'closing'

function splitTitle(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length <= 2) return { lead: '', accent: text.trim() }
  const accentCount = words.length >= 5 ? 2 : 2
  return {
    lead: words.slice(0, -accentCount).join(' '),
    accent: words.slice(-accentCount).join(' '),
  }
}

function runtimeLabel(seconds: number) {
  if (seconds < 60) return `${seconds} seconds`
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  if (rest === 0) return `${minutes} minute${minutes === 1 ? '' : 's'}`
  return `${minutes} min ${rest} sec`
}

export function FilmExperience({
  brand,
  filmCopy,
  memoryTitle,
  scenes,
}: FilmSettings & { memoryTitle: string; scenes: MemoryScene[] }) {
  const { visitor, markFilmDone } = useVisitor()
  const { playTrack, pause: pauseAudio, toggle, playing: musicPlaying, needsGesture } = useAudio()

  const [phase, setPhase] = useState<Phase>('poster')
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [progress, setProgress] = useState(0)
  const progressRef = useRef(0)

  const name = visitor?.name ?? 'friend'
  const vars: TemplateVars = { name, family: brand.familyName, year: brand.year }
  const totalScenes = scenes.length
  const scene = scenes[index] ?? scenes[0]
  const durationSeconds = Math.max(3, filmCopy.sceneDuration)
  const durationMs = durationSeconds * 1000
  const runtimeSeconds = totalScenes * durationSeconds
  const posterImage = scene?.imageUrl ?? '/media/film/04-winter-walk.webp'
  const { lead, accent } = splitTitle(filmCopy.title)

  const finishFilm = useCallback(() => {
    progressRef.current = 0
    setProgress(0)
    setPhase('closing')
    markFilmDone()
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [markFilmDone])

  const goToScene = useCallback(
    (nextIndex: number) => {
      if (nextIndex < 0 || nextIndex >= totalScenes) return
      progressRef.current = 0
      setProgress(0)
      setIndex(nextIndex)
    },
    [totalScenes],
  )

  const advance = useCallback(() => {
    if (index < totalScenes - 1) goToScene(index + 1)
    else finishFilm()
  }, [finishFilm, goToScene, index, totalScenes])

  // Scene clock: pauses cleanly, resumes from the same frame, and keeps the Ken Burns move in step.
  useEffect(() => {
    if (phase !== 'playing' || paused || !scene) return
    let frame = 0
    let lastPaint = 0
    const start = performance.now() - progressRef.current * durationMs

    const tick = (now: number) => {
      const next = Math.min(1, (now - start) / durationMs)
      progressRef.current = next
      if (now - lastPaint >= 70 || next >= 1) {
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
  }, [advance, durationMs, paused, phase, scene])

  const togglePlayback = useCallback(() => {
    if (phase !== 'playing') return
    if (paused) {
      setPaused(false)
      void playTrack('memory')
    } else {
      setPaused(true)
      pauseAudio()
    }
  }, [pauseAudio, paused, phase, playTrack])

  const manualNext = useCallback(() => {
    if (index >= totalScenes - 1) finishFilm()
    else goToScene(index + 1)
  }, [finishFilm, goToScene, index, totalScenes])

  const handlePlay = useCallback(() => {
    if (totalScenes === 0) return
    setIndex(0)
    progressRef.current = 0
    setProgress(0)
    setPaused(false)
    setPhase('playing')
    window.scrollTo({ top: 0, behavior: 'auto' })
    void playTrack('memory')
  }, [playTrack, totalScenes])

  const handleReplay = useCallback(() => {
    if (totalScenes === 0) return
    setIndex(0)
    progressRef.current = 0
    setProgress(0)
    setPaused(false)
    setPhase('playing')
    void playTrack('memory')
  }, [playTrack, totalScenes])

  // Pause when the tab is hidden so nobody misses a scene.
  useEffect(() => {
    if (phase !== 'playing') return
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        setPaused(true)
        pauseAudio()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [pauseAudio, phase])

  useEffect(() => {
    if (phase !== 'playing') return
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON', 'A'].includes(target.tagName)) {
        if (event.code === 'Space' && target.tagName === 'BUTTON') return
      }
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

  if (totalScenes === 0 || !scene) {
    return (
      <section className="grain relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden bg-forest-950 px-5 py-32 text-center text-ivory sm:px-8">
        <AmbientField stars={18} embers={8} seed={301} />
        <div className="relative z-10 max-w-xl">
          <p className="eyebrow text-gold/85">{filmCopy.eyebrow}</p>
          <h1 className="mt-5 font-serif text-5xl leading-none font-light sm:text-6xl">The film is being prepared.</h1>
          <p className="mt-5 text-ivory/65">
            The scenes for {brand.familyName}&apos;s memory film are still being chosen. Please check back soon, {name}.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link href="/quiz" className="btn-quiet">
              Back to the quiz
            </Link>
            <Link href="/card" className="btn-gold">
              Open your card
              <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      </section>
    )
  }

  /* ----------------------------- Film poster ----------------------------- */
  if (phase === 'poster') {
    return (
      <section className="grain relative flex min-h-[100svh] flex-col overflow-hidden bg-forest-950 text-ivory">
        <Image
          src={posterImage}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover object-center"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/80 to-forest-950/20" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/15 to-forest-950/70" />
        <AmbientField stars={14} embers={8} seed={221} className="absolute inset-0 z-[5]" />

        <div className="relative z-10 mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-5 pt-28 pb-10 sm:px-8 sm:pt-32 sm:pb-14">
          <div className="flex flex-1 items-center">
            <div className="max-w-3xl">
              <p className="reveal eyebrow flex items-center gap-3 text-gold/90">
                <span aria-hidden className="h-px w-8 bg-gold/60" />
                {filmCopy.eyebrow}
              </p>
              <h1
                className="reveal mt-5 font-serif text-[clamp(3.6rem,9.4vw,8.4rem)] leading-[0.85] font-light tracking-[-0.03em] text-ivory text-balance story-shadow"
                style={{ '--reveal-delay': '120ms' } as React.CSSProperties}
              >
                {lead ? <span className="block">{lead}</span> : null}
                <span className="gold-text block pr-2 pb-2 font-medium italic">{accent}</span>
              </h1>
              <p
                className="reveal mt-5 max-w-xl text-[1rem] leading-relaxed text-ivory/75 text-pretty sm:text-[1.08rem]"
                style={{ '--reveal-delay': '260ms' } as React.CSSProperties}
              >
                {personalizeCopy(filmCopy.subtitle, vars)}
              </p>
              {filmCopy.meta ? (
                <p
                  className="reveal mt-4 font-serif text-xl italic text-gold-light/85"
                  style={{ '--reveal-delay': '340ms' } as React.CSSProperties}
                >
                  {personalizeCopy(filmCopy.meta, vars)}
                </p>
              ) : null}

              <div
                className="reveal mt-8 flex flex-wrap items-center gap-x-5 gap-y-4"
                style={{ '--reveal-delay': '440ms' } as React.CSSProperties}
              >
                <button type="button" onClick={handlePlay} className="btn-gold group">
                  <span className="grid size-7 place-items-center rounded-full bg-forest-950/10">
                    <Play className="ml-0.5 size-3.5 fill-current" aria-hidden />
                  </span>
                  {filmCopy.playLabel}
                </button>
                <p className="text-[0.64rem] leading-relaxed font-medium tracking-[0.16em] text-ivory/48 uppercase">
                  {totalScenes} scene{totalScenes === 1 ? '' : 's'} · about {runtimeLabel(runtimeSeconds)}
                  <span className="mt-1 block text-ivory/35">Best with sound · Track Two begins on play</span>
                </p>
              </div>
            </div>
          </div>

          <div className="reveal mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-ivory/10 pt-5 text-[0.62rem] font-medium tracking-[0.2em] text-ivory/40 uppercase" style={{ '--reveal-delay': '560ms' } as React.CSSProperties}>
            <span className="inline-flex items-center gap-2">
              <span aria-hidden className="h-1 w-6 rounded-full bg-gold/50" />
              {filmCopy.eyebrow}
            </span>
            <span className="inline-flex items-center gap-2 font-serif text-[1.02rem] tracking-normal text-ivory/55 normal-case italic">
              <Music2 className="size-3.5 text-gold" aria-hidden />
              Score · {memoryTitle}
            </span>
          </div>
        </div>
      </section>
    )
  }

  /* ----------------------------- Closing card ---------------------------- */
  if (phase === 'closing') {
    return (
      <section className="relative isolate flex min-h-[100svh] items-center justify-center overflow-hidden bg-forest-950 px-5 py-28 text-center text-ivory sm:px-8">
        <Image src={posterImage} alt="" fill sizes="100vw" className="object-cover object-center opacity-25" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-forest-950/85 via-forest-950/82 to-forest-950" />
        <AmbientField stars={22} embers={12} snow={10} seed={404} className="absolute inset-0" />

        <div className="relative z-10 mx-auto max-w-3xl">
          <p className="reveal eyebrow inline-flex items-center gap-3 text-gold/90">
            <span aria-hidden className="h-px w-8 bg-gold/60" />
            {filmCopy.closingEyebrow}
            <span aria-hidden className="h-px w-8 bg-gold/60" />
          </p>
          <h1
            className="reveal mt-6 font-serif text-[clamp(3.1rem,7.6vw,6.6rem)] leading-[0.9] font-light tracking-[-0.02em] text-ivory text-balance"
            style={{ '--reveal-delay': '110ms' } as React.CSSProperties}
          >
            <PersonalizedText template={filmCopy.closingTitle} vars={vars} nameClassName="gold-text font-medium italic pr-2" />
          </h1>
          <p
            className="reveal mx-auto mt-6 max-w-2xl text-[1.02rem] leading-relaxed text-ivory/72 text-pretty sm:text-[1.1rem]"
            style={{ '--reveal-delay': '220ms' } as React.CSSProperties}
          >
            {personalizeCopy(filmCopy.closingBody, vars)}
          </p>
          <p
            className="reveal mt-6 font-serif text-xl italic text-gold-light/80"
            style={{ '--reveal-delay': '300ms' } as React.CSSProperties}
          >
            With love, {brand.familyName}
          </p>

          <div
            className="reveal mt-9 flex flex-wrap items-center justify-center gap-3"
            style={{ '--reveal-delay': '400ms' } as React.CSSProperties}
          >
            <Link href="/card" className="btn-gold">
              {filmCopy.cardCta}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            <button type="button" className="btn-quiet" onClick={handleReplay}>
              <RotateCcw className="size-3.5" aria-hidden />
              {filmCopy.replayLabel}
            </button>
          </div>
          <p className="mt-6 text-[0.62rem] font-medium tracking-[0.2em] text-ivory/35 uppercase">
            Score · {memoryTitle}
          </p>
        </div>
      </section>
    )
  }

  /* ----------------------------- Now playing ----------------------------- */
  const sceneTotal = totalScenes

  return (
    <section
      aria-label={`${filmCopy.title} — memory film`}
      className="grain relative h-[100svh] min-h-[560px] w-full overflow-hidden bg-forest-950 text-ivory select-none"
    >
      <div className="absolute inset-0">
        {scenes.map((item, itemIndex) => {
          const active = itemIndex === index
          return (
            <div
              key={item.id}
              aria-hidden={!active}
              className={cn(
                'absolute inset-0 transition-opacity duration-[1300ms] ease-out',
                active ? 'opacity-100' : 'opacity-0',
              )}
            >
              <Image
                src={item.imageUrl}
                alt={active ? item.title : ''}
                fill
                sizes="100vw"
                priority={itemIndex === 0}
                draggable={false}
                className={cn(
                  'object-cover',
                  active && (itemIndex % 2 === 0 ? 'scene-ken-a' : 'scene-ken-b'),
                )}
                style={
                  {
                    animationPlayState: paused ? 'paused' : 'running',
                    '--scene-duration': `${durationSeconds}s`,
                  } as React.CSSProperties
                }
              />
            </div>
          )
        })}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/20 to-forest-950/65" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-r from-forest-950/85 via-forest-950/20 to-transparent" />
      </div>

      <div className="relative z-40 flex h-full flex-col px-4 pt-[86px] pb-[calc(5.75rem+env(safe-area-inset-bottom))] sm:px-8 sm:pt-[92px] md:pb-6 lg:px-12">
        <div
          role="progressbar"
          aria-label="Film progress"
          aria-valuemin={1}
          aria-valuemax={sceneTotal}
          aria-valuenow={index + 1}
          className="flex gap-1.5"
        >
          {scenes.map((item, itemIndex) => {
            const fill = itemIndex < index ? 100 : itemIndex === index ? progress * 100 : 0
            return (
              <span key={item.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-ivory/20">
                <span
                  className="block h-full rounded-full bg-gold"
                  style={{
                    width: `${fill}%`,
                    transition: itemIndex === index ? 'width 80ms linear' : 'width 300ms ease',
                  }}
                />
              </span>
            )
          })}
        </div>

        <div className="flex-1" />

        <div key={scene.id} className="reveal max-w-3xl pb-5 sm:pb-7" style={{ '--reveal-delay': '100ms' } as React.CSSProperties}>
          <div className="eyebrow flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[0.6rem] text-gold/90">
            <span>{scene.eyebrow}</span>
            {scene.dateLabel || scene.location ? <span aria-hidden className="h-3 w-px bg-ivory/25" /> : null}
            {scene.dateLabel ? <span className="text-ivory/55">{scene.dateLabel}</span> : null}
            {scene.location ? (
              <>
                <span aria-hidden className="size-1 rounded-full bg-gold/70" />
                <span className="text-ivory/55">{scene.location}</span>
              </>
            ) : null}
          </div>
          <h2 className="mt-3 font-serif text-[clamp(2.2rem,5.2vw,4.8rem)] leading-[0.94] font-light tracking-[-0.015em] text-ivory text-balance story-shadow">
            {scene.title}
          </h2>
          <p className="story-shadow mt-3.5 line-clamp-3 max-w-2xl text-[0.92rem] leading-relaxed text-ivory/78 text-pretty sm:line-clamp-none sm:text-[1.03rem]">
            {scene.caption}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={() => goToScene(index - 1)}
              disabled={index === 0}
              aria-label="Previous scene"
              className="grid size-11 place-items-center rounded-full border border-ivory/15 bg-forest-950/40 text-ivory/80 backdrop-blur-md transition-colors hover:border-gold/45 hover:text-ivory disabled:pointer-events-none disabled:opacity-30"
            >
              <ChevronLeft className="size-4.5" strokeWidth={1.8} aria-hidden />
            </button>
            <button
              type="button"
              onClick={togglePlayback}
              aria-label={paused ? 'Resume film' : 'Pause film'}
              className="grid size-12 place-items-center rounded-full bg-gold text-forest-950 shadow-[0_12px_30px_-10px_rgba(215,179,108,0.65)] transition-all hover:brightness-105 active:scale-95"
            >
              {paused ? (
                <Play className="ml-0.5 size-4.5 fill-current" aria-hidden />
              ) : (
                <Pause className="size-4.5 fill-current" aria-hidden />
              )}
            </button>
            <button
              type="button"
              onClick={manualNext}
              aria-label={index >= sceneTotal - 1 ? 'Finish film' : 'Next scene'}
              className="grid size-11 place-items-center rounded-full border border-ivory/15 bg-forest-950/40 text-ivory/80 backdrop-blur-md transition-colors hover:border-gold/45 hover:text-ivory"
            >
              <ChevronRight className="size-4.5" strokeWidth={1.8} aria-hidden />
            </button>
            <span className="ml-2.5 hidden text-[0.62rem] font-semibold tracking-[0.16em] whitespace-nowrap text-ivory/55 uppercase sm:inline">
              {String(index + 1).padStart(2, '0')}
              <span className="ml-1 text-ivory/28">/ {String(sceneTotal).padStart(2, '0')}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => void toggle()}
            aria-pressed={musicPlaying}
            aria-label={musicPlaying ? `Pause ${memoryTitle}` : `Play ${memoryTitle}`}
            title={memoryTitle}
            className="inline-flex h-11 max-w-[54%] items-center gap-2.5 rounded-full border border-ivory/15 bg-forest-950/40 px-3.5 text-ivory/75 backdrop-blur-md transition-colors hover:border-gold/40 hover:text-ivory sm:max-w-none"
          >
            {musicPlaying ? (
              <span aria-hidden className="flex h-3.5 w-4 shrink-0 items-end justify-center gap-[2.5px]">
                <span className="equalizer-bar" />
                <span className="equalizer-bar" />
                <span className="equalizer-bar" />
              </span>
            ) : (
              <Music2 className="size-4 shrink-0 text-gold" aria-hidden />
            )}
            <span className="truncate text-[0.64rem] font-semibold tracking-[0.14em] uppercase">
              {needsGesture && !musicPlaying ? 'Tap for music' : memoryTitle}
            </span>
          </button>
        </div>
      </div>
    </section>
  )
}

function personalizeCopy(template: string, vars: TemplateVars): string {
  return template
    .replace(/\{name\}/gi, vars.name?.trim() || 'friend')
    .replace(/\{family\}/gi, vars.family?.trim() || 'our family')
    .replace(/\{year\}/gi, vars.year?.trim() || 'the new year')
}
