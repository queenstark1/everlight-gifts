'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pause,
  Play,
  Quote,
  Send,
  Sparkles,
  X,
} from 'lucide-react'

import { useGiftAudio, useGiftVisitor } from '@/components/gift/gift-runtime'
import type { GiftMediaItem, GiftPublicDetail, GiftSectionItem } from '@/components/gift/types'
import { submitGiftWishAction } from '@/lib/actions/gift-visitor'
import {
  MUSIC_TYPE_LABELS,
  asString,
  fillGiftTemplate,
  memoryItemsOf,
  type GiftVars,
  type SectionAnimation,
  type SectionBackground,
  type SectionType,
} from '@/lib/gift-content'
import { cn } from '@/lib/utils'

export type SectionProps = {
  section: GiftSectionItem
  detail: GiftPublicDetail
  vars: GiftVars
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function shortDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`
}

export function animationOf(section: GiftSectionItem): SectionAnimation {
  const value = section.config.animation
  return value === 'fade' || value === 'zoom' || value === 'slide' ? value : 'rise'
}

/* -------------------------------------------------------------------------- */
/* Reveal, ambience & shells                                                   */
/* -------------------------------------------------------------------------- */

export function Reveal({
  children,
  className,
  anim = 'rise',
  delay = 0,
}: {
  children: ReactNode
  className?: string
  anim?: SectionAnimation
  delay?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true)
      return
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true)
            observer.disconnect()
            break
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={ref}
      data-visible={visible}
      data-anim={anim}
      style={{ '--g-reveal-delay': `${delay}ms` } as CSSProperties}
      className={cn('gift-reveal', className)}
    >
      {children}
    </div>
  )
}

export function GiftAmbience({ decoration }: { decoration: GiftPublicDetail['experience']['theme']['decoration'] }) {
  if (decoration === 'none') return null

  const count = decoration === 'stars' ? 26 : decoration === 'bokeh' ? 9 : decoration === 'petals' ? 18 : decoration === 'embers' ? 16 : decoration === 'snow' ? 34 : 36
  const particles = Array.from({ length: count }, (_, index) => {
    const seed = index * 7919 + 17
    const left = (seed * 37) % 100
    if (decoration === 'stars') {
      return {
        shape: 'star',
        style: {
          '--p-left': `${left}%`,
          '--p-top': `${(seed * 29) % 92}%`,
          '--p-size': `${2 + (index % 3)}px`,
          '--p-duration': `${2.6 + ((index * 7) % 30) / 10}s`,
          '--p-delay': `${((index * 13) % 40) / 10}s`,
          '--p-color': index % 3 === 0 ? 'var(--g-ink)' : 'var(--g-accent)',
          '--p-opacity': 0.85,
        } as CSSProperties,
      }
    }
    if (decoration === 'bokeh') {
      return {
        shape: 'bokeh',
        style: {
          '--p-left': `${left}%`,
          '--p-top': `${(seed * 23) % 88}%`,
          '--p-size': `${70 + (index % 4) * 26}px`,
          '--p-duration': `${18 + (index % 5) * 3}s`,
          '--p-delay': `${index * 1.7}s`,
          '--p-drift': `${30 + (index % 3) * 22}px`,
          '--p-color': index % 2 === 0 ? 'var(--g-accent)' : 'var(--g-accent-2)',
        } as CSSProperties,
      }
    }
    const shapes: Record<string, string> = { petals: 'petal', confetti: 'confetti', snow: 'snow', embers: 'ember' }
    const baseDuration = decoration === 'snow' ? 14 : decoration === 'confetti' ? 10 : decoration === 'petals' ? 16 : 15
    const colors =
      decoration === 'petals'
        ? ['var(--g-accent)', 'var(--g-accent-2)', 'var(--g-ink)']
        : decoration === 'confetti'
          ? ['var(--g-accent)', 'var(--g-accent-2)', 'var(--g-ink)']
          : decoration === 'embers'
            ? ['var(--g-accent)', 'var(--g-accent-2)']
            : ['var(--g-ink)', 'var(--g-ink)', 'var(--g-accent)']
    return {
      shape: shapes[decoration],
      style: {
        '--p-left': `${left}%`,
        '--p-size': `${decoration === 'snow' ? 3 + (index % 4) : 5 + (index % 4)}px`,
        '--p-duration': `${baseDuration + (index % 7) + (index % 3) * 0.6}s`,
        '--p-delay': `${(index % 12) * 1.3}s`,
        '--p-drift': `${(index % 2 === 0 ? 1 : -1) * (20 + (index % 5) * 18)}px`,
        '--p-color': colors[index % colors.length],
        '--p-opacity': decoration === 'snow' ? 0.7 : 0.8,
      } as CSSProperties,
    }
  })

  return (
    <div aria-hidden className="gift-ambience">
      {particles.map((particle, index) => (
        <span key={index} className="gift-particle" data-shape={particle.shape} style={particle.style} />
      ))}
    </div>
  )
}

const BG_CLASSES: Record<SectionBackground, string> = {
  base: 'bg-[var(--g-bg)] text-[var(--g-ink)]',
  alt: 'bg-[var(--g-surface)] text-[var(--g-ink)]',
  paper: 'gift-paper',
  accent: 'bg-[var(--g-accent)] text-[var(--g-on-accent)]',
}

export function GiftSectionShell({
  section,
  layout,
  children,
}: {
  section: GiftSectionItem
  layout: 'journey' | 'column'
  children: ReactNode
}) {
  const background: SectionBackground =
    section.config.background === 'alt' || section.config.background === 'paper' || section.config.background === 'accent'
      ? section.config.background
      : 'base'
  return (
    <section
      id={`gift-section-${section.id}`}
      data-section-id={section.id}
      data-section-type={section.type}
      className={cn('relative scroll-mt-16', BG_CLASSES[background])}
    >
      <div className={cn('mx-auto w-full px-5 py-20 sm:px-8 sm:py-24 lg:py-28', layout === 'column' ? 'max-w-3xl' : 'max-w-6xl')}>
        {children}
      </div>
    </section>
  )
}

function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('gift-eyebrow flex items-center gap-3 opacity-90', className)}>
      <span aria-hidden className="h-px w-7 bg-current opacity-50" />
      <span>{children}</span>
    </p>
  )
}

export function SectionIntro({
  eyebrow,
  title,
  subtitle,
  anim = 'rise',
  vars,
  align = 'left',
}: {
  eyebrow?: string
  title?: string
  subtitle?: string
  anim?: SectionAnimation
  vars: GiftVars
  align?: 'left' | 'center'
}) {
  const centered = align === 'center'
  return (
    <div className={cn('max-w-3xl', centered && 'mx-auto text-center')}>
      {eyebrow ? (
        <Reveal anim={anim}>
          <Kicker className={centered ? 'justify-center' : undefined}>{fillGiftTemplate(eyebrow, vars)}</Kicker>
        </Reveal>
      ) : null}
      {title ? (
        <Reveal anim={anim} delay={90}>
          <h2 className="gift-display mt-5 text-[clamp(2.3rem,4.8vw,3.9rem)] leading-[1.0] font-medium text-balance">
            {fillGiftTemplate(title, vars)}
          </h2>
        </Reveal>
      ) : null}
      {subtitle ? (
        <Reveal anim={anim} delay={170}>
          <p className={cn('mt-4 max-w-2xl text-[0.98rem] leading-relaxed opacity-75 text-pretty', centered && 'mx-auto')}>
            {fillGiftTemplate(subtitle, vars)}
          </p>
        </Reveal>
      ) : null}
    </div>
  )
}

export function mediaForSection(section: GiftSectionItem, media: GiftMediaItem[], kind: 'image' | 'video'): GiftMediaItem[] {
  const pool = media.filter((item) => item.kind === kind)
  const ids = section.config.mediaIds
  if (Array.isArray(ids)) {
    const lookup = new Map(pool.map((item) => [item.id, item]))
    return ids.map((id) => lookup.get(id)).filter((item): item is GiftMediaItem => Boolean(item))
  }
  return pool
}

/* -------------------------------------------------------------------------- */
/* Welcome                                                                     */
/* -------------------------------------------------------------------------- */

export function WelcomeSection({ section, vars }: SectionProps) {
  const content = section.content
  const anim = animationOf(section)
  return (
    <div className="text-center">
      <Reveal anim={anim}>
        <Kicker className="justify-center">{fillGiftTemplate(asString(content.eyebrow, 'A gift for you'), vars)}</Kicker>
      </Reveal>
      <Reveal anim={anim} delay={140}>
        <h2 className="gift-display mt-6 text-[clamp(2.6rem,6.4vw,5rem)] leading-[0.98] font-medium text-balance">
          {fillGiftTemplate(asString(content.heading), vars)}
        </h2>
      </Reveal>
      <Reveal anim={anim} delay={280}>
        <p className="gift-prose mx-auto mt-6 max-w-2xl text-[1.04rem] leading-[1.85] opacity-80 text-pretty">
          {fillGiftTemplate(asString(content.message), vars)}
        </p>
      </Reveal>
      <Reveal anim={anim} delay={420}>
        <div aria-hidden className="mx-auto mt-9 h-px w-16 bg-[var(--g-accent)]" />
      </Reveal>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Letter                                                                      */
/* -------------------------------------------------------------------------- */

export function LetterSection({ section, vars }: SectionProps) {
  const content = section.content
  const anim = animationOf(section)
  const body = fillGiftTemplate(asString(content.body), vars)
  const signature = fillGiftTemplate(asString(content.signature), vars)
  const ps = fillGiftTemplate(asString(content.ps), vars)
  const [opened, setOpened] = useState(false)
  const recipient = vars.preferred_name || 'you'

  return (
    <Reveal anim={anim}>
      <div className="mx-auto max-w-3xl text-center">
        <Kicker className="opacity-70">{fillGiftTemplate(asString(content.eyebrow, 'A letter for you'), vars)}</Kicker>
        <h2 className="gift-display mt-5 text-[clamp(2.2rem,4.6vw,3.4rem)] leading-[1.02] font-medium text-balance">
          {fillGiftTemplate(asString(content.title, 'For you,'), vars)}
        </h2>
        <p className="mt-4 text-sm opacity-65">A personal letter has been sealed for {recipient}.</p>

        <button
          type="button"
          onClick={() => setOpened((value) => !value)}
          aria-expanded={opened}
          aria-controls={`gift-letter-${section.id}`}
          aria-label={opened ? 'Close your letter' : 'Tap to open your letter'}
          className="group relative mx-auto mt-9 block w-full max-w-[390px] rounded-[1.35rem] text-left outline-offset-8 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--g-accent)]"
        >
          <div className="relative aspect-[1.62/1] overflow-visible [perspective:1000px]">
            <div
              aria-hidden
              className={cn(
                'absolute inset-x-[7%] top-0 bottom-[12%] rounded-xl border border-black/10 bg-[var(--g-surface)] shadow-[0_12px_30px_-18px_rgba(0,0,0,.55)] transition-transform duration-700 ease-[cubic-bezier(.2,.75,.25,1)]',
                opened ? '-translate-y-[48%] rotate-[-2deg]' : 'translate-y-[14%]',
              )}
            >
              <div className="flex h-full flex-col items-center justify-center px-4 text-center text-[var(--g-ink)]">
                <span className="gift-display text-xl italic">A note for {recipient}</span>
                <span className="mt-2 text-[0.55rem] font-semibold tracking-[0.22em] uppercase opacity-55">sealed with love</span>
              </div>
            </div>
            <div aria-hidden className="absolute inset-0 overflow-hidden rounded-[1.2rem] border border-black/10 bg-[var(--g-accent-soft)] shadow-[0_28px_55px_-28px_rgba(0,0,0,.65)]">
              <div className="absolute inset-x-0 bottom-0 h-[68%] bg-[var(--g-accent)] opacity-20 [clip-path:polygon(0_100%,50%_24%,100%_100%)]" />
              <div className="absolute inset-x-0 top-0 h-[70%] origin-top bg-[var(--g-surface)] opacity-95 transition-transform duration-700 ease-[cubic-bezier(.2,.75,.25,1)] [clip-path:polygon(0_0,100%_0,50%_100%)]" style={{ transform: opened ? 'rotateX(180deg)' : 'rotateX(0deg)' }} />
              <div className="absolute inset-0 rounded-[1.2rem] ring-1 ring-inset ring-black/5" />
            </div>
            <span
              aria-hidden
              className={cn(
                'absolute left-1/2 top-[53%] z-10 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/35 bg-[var(--g-accent)] text-[var(--g-on-accent)] shadow-lg transition-all duration-500 sm:size-16',
                opened ? 'scale-50 opacity-0' : 'scale-100 opacity-100 group-hover:scale-105',
              )}
            >
              <Sparkles className="size-6" aria-hidden />
            </span>
          </div>
          <span className="mt-4 block text-center text-[0.66rem] font-semibold tracking-[0.18em] uppercase text-[var(--g-accent)]">
            {opened ? 'Tap to seal your letter' : 'Tap the envelope to open your letter'}
          </span>
        </button>

        <div
          id={`gift-letter-${section.id}`}
          aria-hidden={!opened}
          className={cn(
            'grid transition-[grid-template-rows,opacity,transform] duration-700 ease-[cubic-bezier(.2,.75,.25,1)]',
            opened ? 'mt-10 translate-y-0 grid-rows-[1fr] opacity-100' : 'translate-y-5 grid-rows-[0fr] opacity-0',
          )}
        >
          <div className="overflow-hidden">
            <article className="gift-paper relative mx-auto overflow-hidden rounded-[1.8rem] px-6 py-10 text-left shadow-[0_50px_100px_-45px_rgba(0,0,0,0.7)] sm:rounded-[2.2rem] sm:px-14 sm:py-14">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-3 rounded-[1.4rem] border sm:inset-4 sm:rounded-[1.8rem]"
                style={{ borderColor: 'color-mix(in srgb, currentColor 18%, transparent)' }}
              />
              <div className="relative">
                <div aria-hidden className="mb-6 h-px w-14" style={{ background: 'color-mix(in srgb, currentColor 30%, transparent)' }} />
                <p className="gift-prose text-[1rem] leading-[1.95] whitespace-pre-line opacity-90 text-pretty sm:text-[1.04rem]">{body}</p>
                {signature ? (
                  <p className="gift-display mt-9 text-right text-[1.5rem] leading-[1.3] font-medium whitespace-pre-line sm:text-[1.75rem]">{signature}</p>
                ) : null}
                {ps ? <p className="gift-display mt-4 text-right text-[1.02rem] leading-relaxed italic opacity-70">{ps}</p> : null}
              </div>
            </article>
          </div>
        </div>
      </div>
    </Reveal>
  )
}

/* -------------------------------------------------------------------------- */
/* Gallery & videos                                                            */
/* -------------------------------------------------------------------------- */

export function GallerySection({ section, detail, vars }: SectionProps) {
  const anim = animationOf(section)
  const content = section.content
  const layout = section.config.layout === 'mosaic' || section.config.layout === 'film' ? section.config.layout : 'grid'
  const images = useMemo(() => mediaForSection(section, detail.media, 'image').slice(0, 2), [section, detail.media])
  const [active, setActive] = useState<number | null>(null)

  const close = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.state?.giftGalleryViewer) {
      window.history.back()
      return
    }
    setActive(null)
  }, [])
  const step = useCallback(
    (direction: number) => {
      setActive((current) => {
        if (current === null) return current
        return (current + direction + images.length) % images.length
      })
    },
    [images.length],
  )

  useEffect(() => {
    if (active === null) return

    window.history.pushState(
      { ...window.history.state, giftGalleryViewer: true },
      '',
      window.location.href
    )

    const onPopState = () => setActive(null)
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
      else if (event.key === 'ArrowRight') step(1)
      else if (event.key === 'ArrowLeft') step(-1)
    }

    window.addEventListener('popstate', onPopState)
    window.addEventListener('keydown', onKey)

    return () => {
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('keydown', onKey)
    }
  }, [active, close, step])

  const current = active !== null ? images[active] : null

  return (
    <div>
      <SectionIntro eyebrow={section.title} title={asString(content.title)} subtitle={asString(content.subtitle)} anim={anim} vars={vars} />
      {images.length === 0 ? (
        <p className="mt-8 text-sm opacity-65">Photographs will appear here as soon as they are added.</p>
      ) : layout === 'mosaic' ? (
        <div className="mt-10 columns-1 gap-4 space-y-4 sm:columns-2 lg:columns-3">
          {images.map((item, index) => (
            <Reveal key={item.id} anim={anim} delay={index * 60} className="break-inside-avoid">
              <button type="button" onClick={() => setActive(index)} className="group block w-full text-left">
                <img
                  src={item.url}
                  alt={item.caption || item.originalName || 'A shared photograph'}
                  loading="lazy"
                  className="max-h-[75vh] w-full rounded-[1.4rem] border border-[var(--g-line)] bg-black/5 object-contain transition-transform duration-500"
                />
                {item.caption ? <span className="gift-display mt-2 block text-[1.05rem] italic opacity-70">{item.caption}</span> : null}
              </button>
            </Reveal>
          ))}
        </div>
      ) : layout === 'film' ? (
        <div className="no-scrollbar mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4">
          {images.map((item, index) => (
            <Reveal key={item.id} anim={anim} delay={index * 60} className="w-[80%] shrink-0 snap-center sm:w-[46%] lg:w-[32%]">
              <button type="button" onClick={() => setActive(index)} className="group relative block w-full overflow-hidden rounded-[1.6rem] text-left">
                <img
                  src={item.url}
                  alt={item.caption || item.originalName || 'A shared photograph'}
                  loading="lazy"
                  className="aspect-[4/5] w-full bg-black/5 object-contain transition-transform duration-700"
                />
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                {item.caption ? (
                  <span className="gift-display absolute inset-x-5 bottom-5 text-[1.35rem] leading-tight text-white italic">{item.caption}</span>
                ) : null}
              </button>
            </Reveal>
          ))}
        </div>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {images.map((item, index) => (
            <Reveal key={item.id} anim={anim} delay={index * 70}>
              <button
                type="button"
                onClick={() => setActive(index)}
                className="group block w-full overflow-hidden rounded-[1.5rem] border border-[var(--g-line)] bg-[var(--g-surface)] text-left transition-transform duration-500 hover:-translate-y-1"
              >
                <span className="block overflow-hidden">
                  <img
                    src={item.url}
                    alt={item.caption || item.originalName || 'A shared photograph'}
                    loading="lazy"
                    className="aspect-[4/3] w-full bg-black/5 object-contain transition-transform duration-700"
                  />
                </span>
                {item.caption ? (
                  <span className="gift-display block px-4 py-3 text-[1.08rem] leading-snug italic opacity-80">{item.caption}</span>
                ) : null}
              </button>
            </Reveal>
          ))}
        </div>
      )}

      {current && active !== null ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={current.caption || 'Photograph'}
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black/92 px-4 py-6 backdrop-blur-sm"
          onClick={close}
        >
          <button type="button" onClick={close} aria-label="Close photograph" className="absolute top-5 right-5 grid size-11 place-items-center rounded-full border border-white/20 text-white/80 hover:bg-white/10 hover:text-white">
            <X className="size-4.5" aria-hidden />
          </button>
          <img
            src={current.url}
            alt={current.caption || current.originalName || 'Photograph'}
            className="max-h-[78dvh] max-w-[calc(100vw-2rem)] rounded-xl object-contain shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          />
          <div className="mt-5 max-w-2xl text-center text-white" onClick={(event) => event.stopPropagation()}>
            {current.caption ? <p className="gift-display text-2xl leading-snug italic">{current.caption}</p> : null}
            {current.description ? <p className="mt-2 text-sm leading-relaxed text-white/70">{current.description}</p> : null}
            <p className="mt-3 text-[0.62rem] font-semibold tracking-[0.2em] text-white/45 uppercase">
              {active + 1} / {images.length}
            </p>
          </div>
          {images.length > 1 ? (
            <>
              <button
                type="button"
                aria-label="Previous photograph"
                onClick={(event) => {
                  event.stopPropagation()
                  step(-1)
                }}
                className="absolute left-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/30 text-white/85 hover:bg-white/10 sm:left-6"
              >
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button
                type="button"
                aria-label="Next photograph"
                onClick={(event) => {
                  event.stopPropagation()
                  step(1)
                }}
                className="absolute right-3 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/30 text-white/85 hover:bg-white/10 sm:right-6"
              >
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

export function VideosSection({ section, detail, vars }: SectionProps) {
  const anim = animationOf(section)
  const content = section.content
  const videos = useMemo(() => mediaForSection(section, detail.media, 'video'), [section, detail.media])
  const layout = section.config.layout === 'grid' ? 'grid' : 'feature'

  return (
    <div>
      <SectionIntro eyebrow={section.title} title={asString(content.title)} subtitle={asString(content.subtitle)} anim={anim} vars={vars} />
      {videos.length === 0 ? (
        <p className="mt-8 text-sm opacity-65">Videos will appear here as soon as they are added.</p>
      ) : (
        <div className={cn('mt-10 grid gap-6', layout === 'grid' ? 'sm:grid-cols-2' : videos.length > 1 ? 'lg:grid-cols-2' : 'mx-auto max-w-3xl')}>
          {videos.map((item, index) => (
            <Reveal key={item.id} anim={anim} delay={index * 90} className={cn(layout === 'feature' && index === 0 && videos.length > 1 && 'lg:col-span-2')}>
              <figure className={cn('overflow-hidden rounded-[1.5rem] border border-[var(--g-line)] bg-black/40', layout === 'feature' && index === 0 && 'shadow-[0_40px_80px_-40px_rgba(0,0,0,0.8)]')}>
                <video
                  src={item.url}
                  controls
                  playsInline
                  preload="metadata"
                  className={cn('w-full bg-black object-contain', layout === 'feature' && index === 0 && videos.length > 1 ? 'max-h-[70vh]' : 'aspect-video')}
                />
                {item.caption || item.description ? (
                  <figcaption className="px-5 py-4">
                    {item.caption ? <p className="gift-display text-[1.2rem] leading-snug font-medium">{item.caption}</p> : null}
                    {item.description ? <p className="mt-1.5 text-sm leading-relaxed opacity-70">{item.description}</p> : null}
                  </figcaption>
                ) : null}
              </figure>
            </Reveal>
          ))}
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Memories, poem, prayer, verse                                               */
/* -------------------------------------------------------------------------- */

export function MemoriesSection({ section, vars }: SectionProps) {
  const anim = animationOf(section)
  const content = section.content
  const items = memoryItemsOf(content)

  return (
    <div>
      <SectionIntro
        eyebrow={asString(content.eyebrow) || section.title}
        title={asString(content.title)}
        subtitle={asString(content.subtitle)}
        anim={anim}
        vars={vars}
      />
      {items.length === 0 ? (
        <p className="mt-8 text-sm opacity-65">Memories will appear here as soon as they are added.</p>
      ) : (
        <ol className="relative mt-12 space-y-12 border-l border-[var(--g-line)] pl-6 sm:pl-10">
          {items.map((item, index) => (
            <li key={`${item.id}-${index}`} className="relative">
              <span aria-hidden className="absolute top-2 -left-[calc(1.5rem+5px)] size-2.5 rounded-full bg-[var(--g-accent)] sm:-left-[calc(2.5rem+5px)]" />
              <Reveal anim={anim} delay={index * 80}>
                <div className="grid gap-6 md:grid-cols-12 md:items-center">
                  {item.imageUrl ? (
                    <div className={cn('md:col-span-5', index % 2 === 1 && 'md:order-2 md:col-start-8')}>
                      <img
                        src={item.imageUrl}
                        alt={item.title || 'A remembered moment'}
                        loading="lazy"
                        className="aspect-[4/3] w-full rounded-[1.5rem] border border-[var(--g-line)] object-cover shadow-[0_30px_60px_-38px_rgba(0,0,0,0.7)]"
                      />
                    </div>
                  ) : null}
                  <div className={cn(item.imageUrl ? 'md:col-span-7' : 'md:col-span-10', index % 2 === 1 && item.imageUrl && 'md:order-1 md:col-start-1')}>
                    {item.dateLabel ? <p className="gift-eyebrow text-[var(--g-accent)] opacity-90">{item.dateLabel}</p> : null}
                    <h3 className="gift-display mt-2 text-[clamp(1.7rem,3.2vw,2.5rem)] leading-[1.05] font-medium text-balance">{item.title}</h3>
                    {item.text ? <p className="gift-prose mt-3 max-w-2xl text-[0.98rem] leading-[1.85] opacity-78">{fillGiftTemplate(item.text, vars)}</p> : null}
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export function PoemSection({ section, vars }: SectionProps) {
  const anim = animationOf(section)
  const content = section.content
  const body = fillGiftTemplate(asString(content.body), vars)
  const signature = fillGiftTemplate(asString(content.signature), vars)
  return (
    <div className="mx-auto max-w-2xl text-center">
      <SectionIntro eyebrow={asString(content.eyebrow) || section.title} title={asString(content.title)} anim={anim} vars={vars} align="center" />
      <Reveal anim={anim} delay={240}>
        <p className="gift-prose gift-display mt-10 text-[clamp(1.35rem,2.5vw,1.85rem)] leading-[1.6] font-medium whitespace-pre-line text-balance">
          {body}
        </p>
      </Reveal>
      {signature ? (
        <Reveal anim={anim} delay={360}>
          <p className="gift-display mt-8 text-xl italic opacity-70">{signature}</p>
        </Reveal>
      ) : null}
    </div>
  )
}

export function PrayerSection({ section, vars }: SectionProps) {
  const anim = animationOf(section)
  const content = section.content
  const body = fillGiftTemplate(asString(content.body), vars)
  const closing = fillGiftTemplate(asString(content.closing), vars)
  return (
    <Reveal anim={anim}>
      <article className="gift-paper relative mx-auto max-w-3xl overflow-hidden rounded-[1.8rem] px-6 py-10 shadow-[0_50px_100px_-45px_rgba(0,0,0,0.7)] sm:rounded-[2.2rem] sm:px-14 sm:py-14">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-3 rounded-[1.4rem] border sm:inset-4 sm:rounded-[1.8rem]"
          style={{ borderColor: 'color-mix(in srgb, currentColor 18%, transparent)' }}
        />
        <div className="relative text-center">
          <Kicker className="justify-center opacity-70">{fillGiftTemplate(asString(content.eyebrow, 'A prayer'), vars)}</Kicker>
          <h2 className="gift-display mt-5 text-[clamp(2.1rem,4.4vw,3.2rem)] leading-[1.05] font-medium text-balance">
            {fillGiftTemplate(asString(content.title), vars)}
          </h2>
          <p className="gift-prose gift-display mx-auto mt-7 max-w-2xl text-left text-[clamp(1.15rem,2vw,1.4rem)] leading-[1.85] whitespace-pre-line opacity-90 sm:text-center">
            {body}
          </p>
          {closing ? <p className="gift-display mt-8 text-[1.6rem] font-medium italic">{closing}</p> : null}
        </div>
      </article>
    </Reveal>
  )
}

export function VerseSection({ section, vars }: SectionProps) {
  const anim = animationOf(section)
  const content = section.content
  const note = fillGiftTemplate(asString(content.note), vars)
  return (
    <div className="mx-auto max-w-4xl text-center">
      <Reveal anim={anim}>
        <span className="mx-auto grid size-12 place-items-center rounded-full border border-current/20 opacity-80">
          <Quote className="size-5" aria-hidden />
        </span>
      </Reveal>
      <Reveal anim={anim} delay={120}>
        <blockquote className="gift-display mt-7 text-[clamp(1.9rem,4.2vw,3.3rem)] leading-[1.22] font-medium text-balance italic">
          “{fillGiftTemplate(asString(content.text), vars)}”
        </blockquote>
      </Reveal>
      {asString(content.reference) ? (
        <Reveal anim={anim} delay={260}>
          <p className="gift-eyebrow mt-7 opacity-85">{asString(content.reference)}</p>
        </Reveal>
      ) : null}
      {note ? (
        <Reveal anim={anim} delay={340}>
          <p className="mx-auto mt-5 max-w-xl text-[0.98rem] leading-relaxed opacity-70">{note}</p>
        </Reveal>
      ) : null}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Music player                                                                */
/* -------------------------------------------------------------------------- */

export function MusicSection({ section, detail, vars }: SectionProps) {
  const anim = animationOf(section)
  const content = section.content
  const audio = useGiftAudio()

  return (
    <div>
      <SectionIntro
        eyebrow={asString(content.eyebrow) || section.title}
        title={asString(content.title)}
        subtitle={asString(content.subtitle)}
        anim={anim}
        vars={vars}
        align="center"
      />
      <div className="mx-auto mt-10 grid max-w-2xl gap-3">
        {detail.music.map((track, index) => {
          const isActive = audio.activeType === track.type
          const isPlaying = isActive && audio.playing
          return (
            <Reveal key={track.type} anim={anim} delay={180 + index * 80}>
              <button
                type="button"
                onClick={() => void audio.toggleType(track.type)}
                aria-pressed={isPlaying}
                aria-label={isPlaying ? `Pause ${track.title || MUSIC_TYPE_LABELS[track.type].label}` : `Play ${track.title || MUSIC_TYPE_LABELS[track.type].label}`}
                className={cn(
                  'flex w-full items-center gap-4 rounded-[1.3rem] border px-4 py-4 text-left transition-all sm:px-5',
                  isActive ? 'border-[var(--g-accent)] bg-[var(--g-accent-soft)]' : 'border-[var(--g-line)] bg-[var(--g-surface)] hover:border-[var(--g-accent)]',
                )}
              >
                <span className={cn('grid size-12 shrink-0 place-items-center rounded-full transition-colors', isActive ? 'bg-[var(--g-accent)] text-[var(--g-on-accent)]' : 'bg-[var(--g-accent-soft)] text-[var(--g-accent)]')}>
                  {isPlaying ? <Pause className="size-4.5 fill-current" aria-hidden /> : <Play className="ml-0.5 size-4.5 fill-current" aria-hidden />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="gift-eyebrow block text-[0.56rem] opacity-60">{MUSIC_TYPE_LABELS[track.type].label}</span>
                  <span className="gift-display mt-1 block truncate text-[1.4rem] leading-tight font-medium">{track.title || MUSIC_TYPE_LABELS[track.type].label}</span>
                </span>
                {isPlaying ? (
                  <span aria-hidden className="flex h-4 w-5 items-end justify-center gap-[3px]">
                    <span className="equalizer-bar" style={{ background: 'var(--g-accent)' }} />
                    <span className="equalizer-bar" style={{ background: 'var(--g-accent)' }} />
                    <span className="equalizer-bar" style={{ background: 'var(--g-accent)' }} />
                  </span>
                ) : null}
              </button>
            </Reveal>
          )
        })}
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Countdown                                                                   */
/* -------------------------------------------------------------------------- */

function countdownParts(diffMs: number) {
  const totalSeconds = Math.max(0, Math.floor(diffMs / 1000))
  return [
    { label: 'Days', value: Math.floor(totalSeconds / 86400) },
    { label: 'Hours', value: Math.floor((totalSeconds % 86400) / 3600) },
    { label: 'Minutes', value: Math.floor((totalSeconds % 3600) / 60) },
    { label: 'Seconds', value: totalSeconds % 60 },
  ]
}

export function CountdownSection({ section, vars }: SectionProps) {
  const anim = animationOf(section)
  const content = section.content
  const targetIso = asString(content.target)
  const targetMs = targetIso ? new Date(targetIso).getTime() : NaN
  const [now, setNow] = useState<number | null>(null)

  useEffect(() => {
    setNow(Date.now())
    if (!Number.isFinite(targetMs)) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [targetMs])

  const arrived = now !== null && Number.isFinite(targetMs) && targetMs - now <= 0
  const parts = now !== null && Number.isFinite(targetMs) ? countdownParts(targetMs - now) : null

  return (
    <div className="text-center">
      <Reveal anim={anim}>
        <Kicker className="justify-center">{fillGiftTemplate(asString(content.eyebrow, 'Counting down'), vars)}</Kicker>
      </Reveal>
      <Reveal anim={anim} delay={100}>
        <h2 className="gift-display mt-5 text-[clamp(2.3rem,5vw,4rem)] leading-[1.0] font-medium text-balance">
          {fillGiftTemplate(asString(content.title), vars)}
        </h2>
      </Reveal>
      {asString(content.subtitle) ? (
        <Reveal anim={anim} delay={180}>
          <p className="mx-auto mt-4 max-w-xl text-[0.98rem] leading-relaxed opacity-80">{fillGiftTemplate(asString(content.subtitle), vars)}</p>
        </Reveal>
      ) : null}

      {arrived ? (
        <Reveal anim="zoom" delay={220}>
          <p className="gift-display mx-auto mt-9 max-w-2xl text-[clamp(1.8rem,3.6vw,2.8rem)] leading-tight font-medium text-balance">
            {fillGiftTemplate(asString(content.finishedMessage, 'The day is here.'), vars)}
          </p>
        </Reveal>
      ) : (
        <Reveal anim={anim} delay={240}>
          <div className="mx-auto mt-10 grid max-w-2xl grid-cols-4 gap-2 sm:gap-4" role="timer" aria-live="off">
            {(parts ?? countdownParts(0)).map((part) => (
              <div key={part.label} className="rounded-[1.2rem] border border-current/20 bg-[color-mix(in_srgb,currentColor_6%,transparent)] px-2 py-4 sm:px-4 sm:py-6">
                <p className="gift-display text-[clamp(2rem,5vw,3.4rem)] leading-none font-medium lining-nums tabular-nums">
                  {parts ? String(part.value).padStart(2, '0') : '—'}
                </p>
                <p className="gift-eyebrow mt-2 text-[0.52rem] opacity-75">{part.label}</p>
              </div>
            ))}
          </div>
        </Reveal>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Wishes                                                                      */
/* -------------------------------------------------------------------------- */

export function WishesSection({ section, detail, vars }: SectionProps) {
  const anim = animationOf(section)
  const content = section.content
  const { visitor, preview } = useGiftVisitor()
  const [name, setName] = useState(visitor?.name ?? '')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    if (visitor?.name) setName((current) => current || visitor.name)
  }, [visitor?.name])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'sending' || !visitor) return
    if (!name.trim()) {
      setStatus('error')
      setFeedback('Please add your name so we know who sent the message.')
      return
    }
    if (message.trim().length < 5) {
      setStatus('error')
      setFeedback('A message needs at least a few words.')
      return
    }
    if (preview) {
      setStatus('sent')
      setFeedback(asString(content.pendingMessage, 'Thank you — your message is waiting for a nod from the host.'))
      setMessage('')
      return
    }
    setStatus('sending')
    setFeedback('')
    try {
      const result = await submitGiftWishAction({
        token: detail.experience.slug,
        visitorId: visitor.id,
        name,
        message,
      })
      if (!result.ok) {
        setStatus('error')
        setFeedback(result.error)
        return
      }
      setStatus('sent')
      setFeedback(asString(content.pendingMessage, 'Thank you — your message is waiting for a nod from the host.'))
      setMessage('')
    } catch {
      setStatus('error')
      setFeedback('We couldn’t send your message just now. Please try again.')
    }
  }

  const wishes = detail.approvedWishes

  return (
    <div>
      <SectionIntro eyebrow={asString(content.eyebrow) || section.title} title={asString(content.title)} subtitle={asString(content.subtitle)} anim={anim} vars={vars} />
      <div className="mt-10 grid gap-10 md:grid-cols-12 md:gap-8 lg:gap-12">
        <Reveal anim={anim} delay={160} className="md:col-span-5">
          <div className="gift-card p-5 sm:p-6">
            {status === 'sent' ? (
              <div className="scale-in py-3 text-center">
                <span className="mx-auto grid size-11 place-items-center rounded-full border border-[var(--g-accent)] bg-[var(--g-accent-soft)] text-[var(--g-accent)]">
                  <Check className="size-4.5" strokeWidth={2.2} aria-hidden />
                </span>
                <p role="status" className="gift-display mt-4 text-[1.45rem] leading-snug">
                  {feedback}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatus('idle')
                    setFeedback('')
                  }}
                  className="mt-4 text-[0.66rem] font-semibold tracking-[0.16em] text-[var(--g-accent)] uppercase underline-offset-4 hover:underline"
                >
                  Write another
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate>
                <div>
                  <label htmlFor={`wish-name-${section.id}`} className="gift-eyebrow mb-2 block text-[0.56rem] opacity-65">
                    {asString(content.nameLabel, 'Your name')}
                  </label>
                  <input
                    id={`wish-name-${section.id}`}
                    type="text"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    maxLength={40}
                    autoComplete="given-name"
                    placeholder="Your first name"
                    className="gift-input"
                  />
                </div>
                <div className="mt-4">
                  <div className="mb-2 flex items-baseline justify-between gap-3">
                    <label htmlFor={`wish-message-${section.id}`} className="gift-eyebrow text-[0.56rem] opacity-65">
                      {asString(content.messageLabel, 'Your message')}
                    </label>
                    <span className="text-[0.68rem] font-medium opacity-50 tabular-nums">{message.length} / 320</span>
                  </div>
                  <textarea
                    id={`wish-message-${section.id}`}
                    rows={4}
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    maxLength={320}
                    placeholder={asString(content.placeholder, 'Write something warm…')}
                    className="gift-input resize-y"
                  />
                </div>
                {status === 'error' && feedback ? (
                  <p role="alert" className="mt-3 text-sm leading-relaxed text-[var(--g-accent-2)]">
                    {feedback}
                  </p>
                ) : null}
                <button type="submit" className="gift-btn mt-5 w-full" disabled={status === 'sending'}>
                  {status === 'sending' ? (
                    <>
                      <Loader2 className="size-4 animate-spin" aria-hidden />
                      Sending…
                    </>
                  ) : (
                    <>
                      <Send className="size-3.5" aria-hidden />
                      {asString(content.submitLabel, 'Send my message')}
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </Reveal>

        <Reveal anim={anim} delay={240} className="md:col-span-7">
          <div className="flex items-end justify-between gap-4">
            <h3 className="gift-display text-[clamp(1.8rem,3.2vw,2.5rem)] leading-none font-medium text-balance">
              {asString(content.wallTitle, 'Messages on the wall')}
            </h3>
            <span className="shrink-0 pb-1 text-[0.62rem] font-semibold tracking-[0.16em] opacity-55 uppercase">
              {wishes.length} {wishes.length === 1 ? 'note' : 'notes'}
            </span>
          </div>
          {wishes.length === 0 ? (
            <p className="mt-6 rounded-[1.3rem] border border-dashed border-[var(--g-line)] px-5 py-8 text-center text-sm opacity-65">
              {asString(content.emptyMessage, 'The wall is waiting for its first note.')}
            </p>
          ) : (
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {wishes.map((wish) => (
                <li key={wish.id} className="gift-card flex flex-col gap-3 p-5">
                  <Sparkles className="size-4 text-[var(--g-accent)]" aria-hidden />
                  <p className="text-[0.93rem] leading-relaxed opacity-90">{wish.message}</p>
                  <p className="mt-auto text-[0.66rem] font-semibold tracking-[0.12em] opacity-55 uppercase">
                    {wish.name} · {shortDate(wish.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Reveal>
      </div>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Closing                                                                     */
/* -------------------------------------------------------------------------- */

export function ClosingSection({ section, vars }: SectionProps) {
  const anim = animationOf(section)
  const content = section.content
  const { visitor, markCompleted } = useGiftVisitor()
  const completed = Boolean(visitor?.progress.completed)
  const signature = fillGiftTemplate(asString(content.signature), vars)
  const ps = fillGiftTemplate(asString(content.ps), vars)

  return (
    <div className="mx-auto max-w-3xl text-center">
      <Reveal anim={anim}>
        <Kicker className="justify-center">{fillGiftTemplate(asString(content.eyebrow, 'With all my heart'), vars)}</Kicker>
      </Reveal>
      <Reveal anim={anim} delay={120}>
        <h2 className="gift-display mt-6 text-[clamp(2.8rem,6.8vw,5.4rem)] leading-[0.95] font-medium text-balance">
          {fillGiftTemplate(asString(content.title), vars)}
        </h2>
      </Reveal>
      <Reveal anim={anim} delay={240}>
        <p className="gift-prose mx-auto mt-6 max-w-2xl text-[1.02rem] leading-[1.85] opacity-80 text-pretty">
          {fillGiftTemplate(asString(content.body), vars)}
        </p>
      </Reveal>
      {signature ? (
        <Reveal anim={anim} delay={340}>
          <p className="gift-display mt-8 text-[clamp(1.4rem,2.6vw,1.9rem)] leading-snug font-medium whitespace-pre-line italic opacity-90">{signature}</p>
        </Reveal>
      ) : null}
      {ps ? (
        <Reveal anim={anim} delay={420}>
          <p className="gift-display mx-auto mt-4 max-w-md text-[1.08rem] leading-relaxed italic opacity-65">{ps}</p>
        </Reveal>
      ) : null}
      <Reveal anim={anim} delay={520}>
        {completed ? (
          <p role="status" className="mt-10 inline-flex items-center gap-2.5 rounded-full border border-[var(--g-accent)] bg-[var(--g-accent-soft)] px-5 py-2.5 text-[0.66rem] font-semibold tracking-[0.16em] text-[var(--g-accent)] uppercase">
            <Check className="size-3.5" strokeWidth={2.4} aria-hidden />
            Gift received with love
          </p>
        ) : (
          <button type="button" className="gift-btn mt-10" onClick={() => markCompleted()}>
            <Check className="size-4" aria-hidden />
            I’ve opened my gift
          </button>
        )}
      </Reveal>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Navigation helpers                                                          */
/* -------------------------------------------------------------------------- */

export function NextChapterButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <div className="mt-14 flex justify-center">
      <button type="button" className="gift-btn-ghost" onClick={onClick}>
        {label}
        <ArrowRight className="size-3.5" aria-hidden />
      </button>
    </div>
  )
}

export function BackToChapters({ onOpen }: { onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="gift-btn-ghost">
      <ArrowLeft className="size-3.5" aria-hidden />
      All chapters
    </button>
  )
}

export const SECTION_COMPONENTS: Partial<Record<SectionType, (props: SectionProps) => ReactNode>> = {
  welcome: WelcomeSection,
  letter: LetterSection,
  gallery: GallerySection,
  videos: VideosSection,
  memories: MemoriesSection,
  poem: PoemSection,
  prayer: PrayerSection,
  verse: VerseSection,
  music: MusicSection,
  countdown: CountdownSection,
  wishes: WishesSection,
  closing: ClosingSection,
}
