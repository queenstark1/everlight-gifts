'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  ChevronLeft,
  List,
  Loader2,
  Music2,
  Pause,
  Volume2,
  X,
} from 'lucide-react'

import { GiftFilm } from '@/components/gift/gift-film'
import { GiftQuiz, GiftRiddles } from '@/components/gift/gift-quiz'
import { GiftAudioProvider, GiftVisitorProvider, useGiftAudio, useGiftVisitor } from '@/components/gift/gift-runtime'
import {
  ClosingSection,
  CountdownSection,
  GallerySection,
  GiftAmbience,
  GiftSectionShell,
  LetterSection,
  MemoriesSection,
  MusicSection,
  PoemSection,
  PrayerSection,
  VerseSection,
  VideosSection,
  WelcomeSection,
  WishesSection,
  mediaForSection,
  type SectionProps,
} from '@/components/gift/gift-sections'
import type { GiftPublicDetail, GiftSectionItem } from '@/components/gift/types'
import {
  SECTION_DEFS,
  asString,
  filmScenesOf,
  giftVarsFor,
  memoryItemsOf,
  themeCssVars,
  type SectionType,
} from '@/lib/gift-content'
import { cn } from '@/lib/utils'

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

function sectionHasContent(section: GiftSectionItem, detail: GiftPublicDetail): boolean {
  switch (section.type) {
    case 'gallery':
      return mediaForSection(section, detail.media, 'image').length > 0
    case 'videos':
      return mediaForSection(section, detail.media, 'video').length > 0
    case 'quiz':
      return detail.questions.some((question) => question.active && question.kind === 'quiz')
    case 'riddles':
      return detail.questions.some((question) => question.active && question.kind === 'riddle')
    case 'music':
      return detail.music.length > 0
    case 'memories':
      return memoryItemsOf(section.content).length > 0
    case 'countdown':
      return Boolean(asString(section.content.target))
    case 'film':
      return (
        filmScenesOf(section.content).some((scene) => scene.mediaKind === 'quote' || Boolean(scene.mediaUrl)) ||
        detail.media.some((item) => item.kind === 'image')
      )
    default:
      return true
  }
}

function sectionLabel(section: GiftSectionItem): string {
  return section.title || SECTION_DEFS[section.type].label
}

function SectionBody({
  section,
  detail,
  vars,
  onContinue,
}: SectionProps & { onContinue: () => void }) {
  const common: SectionProps = { section, detail, vars }
  const type: SectionType = section.type
  switch (type) {
    case 'welcome':
      return <WelcomeSection {...common} />
    case 'letter':
      return <LetterSection {...common} />
    case 'gallery':
      return <GallerySection {...common} />
    case 'videos':
      return <VideosSection {...common} />
    case 'memories':
      return <MemoriesSection {...common} />
    case 'poem':
      return <PoemSection {...common} />
    case 'prayer':
      return <PrayerSection {...common} />
    case 'verse':
      return <VerseSection {...common} />
    case 'music':
      return <MusicSection {...common} />
    case 'countdown':
      return <CountdownSection {...common} />
    case 'wishes':
      return <WishesSection {...common} />
    case 'closing':
      return <ClosingSection {...common} />
    case 'quiz':
      return (
        <GiftQuiz
          key={`quiz-${section.id}-${detail.questions.filter((question) => question.kind === 'quiz').map((question) => question.id).join(',')}`}
          {...common}
          questions={detail.questions.filter((question) => question.active && question.kind === 'quiz')}
        />
      )
    case 'riddles':
      return (
        <GiftRiddles
          key={`riddles-${section.id}-${detail.questions.filter((question) => question.kind === 'riddle').map((question) => question.id).join(',')}`}
          {...common}
          questions={detail.questions.filter((question) => question.active && question.kind === 'riddle')}
        />
      )
    default:
      void onContinue
      return null
  }
}

/* -------------------------------------------------------------------------- */
/* Entry                                                                       */
/* -------------------------------------------------------------------------- */

export function GiftExperience({
  detail,
  preview = false,
  defaultSender = 'Someone who loves you',
  backHref,
}: {
  detail: GiftPublicDetail
  preview?: boolean
  defaultSender?: string
  backHref?: string
}) {
  return (
    <GiftVisitorProvider token={detail.experience.slug} preview={preview}>
      <GiftAudioProvider tracks={detail.music}>
        <GiftStage detail={detail} preview={preview} defaultSender={defaultSender} backHref={backHref} />
      </GiftAudioProvider>
    </GiftVisitorProvider>
  )
}

function GiftStage({
  detail,
  preview,
  defaultSender,
  backHref,
}: {
  detail: GiftPublicDetail
  preview: boolean
  defaultSender: string
  backHref?: string
}) {
  const { experience } = detail
  const theme = experience.theme
  const style = useMemo(() => themeCssVars(theme) as React.CSSProperties, [theme])
  const { ready, visitor, enter, markCompleted } = useGiftVisitor()
  const audio = useGiftAudio()

  const welcomeSection = detail.sections.find((section) => section.type === 'welcome' && section.active)
  const welcomeCopy = welcomeSection?.content ?? {}
  const coverImage = detail.media.find((item) => item.isCover && item.kind === 'image') ?? detail.media.find((item) => item.kind === 'image')

  const visibleSections = useMemo(
    () => detail.sections.filter((section) => section.active && sectionHasContent(section, detail)),
    [detail],
  )

  const vars = useMemo(
    () => giftVarsFor(experience, experience.senderName || defaultSender, visitor?.name),
    [experience, defaultSender, visitor?.name],
  )

  const [name, setName] = useState('')
  const [coverError, setCoverError] = useState<string | null>(null)
  const [entering, setEntering] = useState(false)
  const [contentsOpen, setContentsOpen] = useState(false)
  const [activeId, setActiveId] = useState<string | null>(visibleSections[0]?.id ?? null)
  const completedRef = useRef(false)
  const autoEnteredRef = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // In the admin preview we skip the name gate so the whole journey is visible immediately.
  useEffect(() => {
    if (!preview || !ready || visitor || autoEnteredRef.current) return
    autoEnteredRef.current = true
    void enter(experience.preferredName || 'Guest')
  }, [enter, experience.preferredName, preview, ready, visitor])

  // Track the section in the middle of the viewport; reaching the closing message completes the gift.
  useEffect(() => {
    if (!visitor) return
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-section-id]'))
    if (nodes.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const id = entry.target.getAttribute('data-section-id')
          if (id) setActiveId(id)
          if (entry.target.getAttribute('data-section-type') === 'closing' && !completedRef.current) {
            completedRef.current = true
            void markCompleted()
          }
        }
      },
      { rootMargin: '-42% 0px -48% 0px', threshold: 0 },
    )
    nodes.forEach((node) => observer.observe(node))
    return () => observer.disconnect()
  }, [markCompleted, visibleSections, visitor])

  useEffect(() => {
    if (!contentsOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setContentsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [contentsOpen])

  const scrollToSection = useCallback((id: string) => {
    const node = document.getElementById(`gift-section-${id}`)
    if (node) node.scrollIntoView({ behavior: 'smooth', block: 'start' })
    setContentsOpen(false)
  }, [])

  const continueAfter = useCallback(
    (currentId: string) => {
      const index = visibleSections.findIndex((section) => section.id === currentId)
      const next = visibleSections[index + 1]
      if (next) scrollToSection(next.id)
      else window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
    },
    [scrollToSection, visibleSections],
  )

  async function handleEnter(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (entering) return
    setCoverError(null)
    setEntering(true)
    // Audio must start inside the visitor gesture, before any awaited action.
    void audio.startPreferred()
    const result = await enter(name)
    if (!result.ok) {
      audio.stop()
      setCoverError(result.error)
      setEntering(false)
      inputRef.current?.focus()
    }
  }

  /* ------------------------------- Loading ------------------------------- */

  if (!ready) {
    return (
      <div className="gift-root flex min-h-[100svh] items-center justify-center" style={style} data-animation={theme.animation}>
        <GiftAmbience decoration={theme.decoration} />
        <div className="relative z-10 flex flex-col items-center gap-4">
          <span className="grid size-14 place-items-center rounded-full bg-[var(--g-accent)] text-[var(--g-on-accent)]">
            <Loader2 className="size-5 animate-spin" aria-hidden />
          </span>
          <p className="gift-eyebrow opacity-70">Opening your gift</p>
        </div>
      </div>
    )
  }

  /* -------------------------------- Cover -------------------------------- */

  if (!visitor) {
    const coverEyebrow =
      fill(asString(welcomeCopy.eyebrow, ''), { preferred: experience.preferredName, occasion: experience.occasion, sender: vars.sender }) ||
      `${/^[aeiou]/i.test(experience.occasion) ? 'An' : 'A'} ${experience.occasion} gift for ${experience.preferredName}`
    const recipientLine = experience.recipientName || experience.preferredName
    return (
      <div className="gift-root" style={style} data-animation={theme.animation}>
        <GiftAmbience decoration={theme.decoration} />
        <section className="relative isolate flex min-h-[100svh] flex-col overflow-hidden">
          {coverImage ? (
            <>
              <img src={coverImage.url} alt="" className="absolute inset-0 h-full w-full object-cover" />
              <div aria-hidden className="absolute inset-0 bg-[color-mix(in_srgb,var(--g-bg)_80%,transparent)]" />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[var(--g-bg)] via-[color-mix(in_srgb,var(--g-bg)_35%,transparent)] to-[color-mix(in_srgb,var(--g-bg)_70%,transparent)]" />
            </>
          ) : (
            <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_28%_22%,var(--g-accent-soft),transparent_62%)]" />
          )}

          <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pt-8 pb-8 sm:px-8 sm:pt-10">
            <header className="flex items-center justify-between gap-4">
              <span className="gift-eyebrow flex items-center gap-2.5 text-[0.56rem] opacity-70">
                <span className="grid size-5 place-items-center rounded-full bg-[var(--g-accent)] text-[var(--g-on-accent)]">
                  <span className="gift-display text-[0.7rem] leading-none font-semibold">
                    {(experience.senderName || defaultSender).trim().charAt(0).toUpperCase() || 'G'}
                  </span>
                </span>
                From {vars.sender}
              </span>
              <span className="gift-eyebrow hidden items-center gap-2 rounded-full border border-[var(--g-line)] px-3.5 py-1.5 text-[0.52rem] opacity-70 sm:inline-flex">
                {experience.occasion} · {vars.year}
              </span>
            </header>

            <div className="flex flex-1 items-center py-10">
              <div className="max-w-3xl">
                <p className="reveal eyebrow flex items-center gap-3 text-[var(--g-accent)]">
                  <span aria-hidden className="h-px w-8 bg-current opacity-70 sm:w-12" />
                  {coverEyebrow}
                </p>
                <p className="reveal mt-6 text-[0.7rem] font-semibold tracking-[0.22em] opacity-65 uppercase" style={{ '--reveal-delay': '100ms' } as React.CSSProperties}>
                  For {recipientLine}
                </p>
                <h1
                  className="gift-display reveal mt-3 text-[clamp(3.1rem,8vw,7.2rem)] leading-[0.9] font-medium tracking-[-0.025em] text-balance"
                  style={{ '--reveal-delay': '180ms' } as React.CSSProperties}
                >
                  {experience.giftTitle}
                </h1>
                {experience.description ? (
                  <p
                    className="reveal mt-6 max-w-xl text-[1rem] leading-relaxed opacity-80 text-pretty sm:text-[1.08rem]"
                    style={{ '--reveal-delay': '300ms' } as React.CSSProperties}
                  >
                    {experience.description}
                  </p>
                ) : null}

                <form
                  onSubmit={handleEnter}
                  noValidate
                  className="reveal mt-9 max-w-[460px]"
                  style={{ '--reveal-delay': '420ms' } as React.CSSProperties}
                >
                  <label htmlFor="gift-visitor-name" className="gift-eyebrow block text-[0.58rem] text-[var(--g-accent)]">
                    {asString(welcomeCopy.namePrompt, 'What should we call you?')}
                  </label>
                  <div className="mt-2.5 border-b border-current/25 pb-1.5 transition-colors focus-within:border-[var(--g-accent)]">
                    <input
                      ref={inputRef}
                      id="gift-visitor-name"
                      name="name"
                      type="text"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      placeholder={asString(welcomeCopy.namePlaceholder, 'Your first name')}
                      autoComplete="given-name"
                      enterKeyHint="go"
                      maxLength={40}
                      aria-invalid={coverError ? true : undefined}
                      aria-describedby={coverError ? 'gift-visitor-name-error' : undefined}
                      className="gift-display w-full bg-transparent text-[2rem] leading-tight font-light placeholder:opacity-35 focus:outline-none sm:text-[2.3rem]"
                      style={{ color: 'var(--g-ink)' }}
                    />
                  </div>
                  {coverError ? (
                    <p id="gift-visitor-name-error" role="alert" className="mt-2.5 text-sm leading-snug" style={{ color: 'var(--g-accent-2)' }}>
                      {coverError}
                    </p>
                  ) : null}

                  <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <button type="submit" className="gift-btn" disabled={entering}>
                      {entering ? 'Opening…' : asString(welcomeCopy.continueLabel, 'Open your gift')}
                      <ArrowRight className="size-4" aria-hidden />
                    </button>
                    {audio.tracks.length > 0 ? (
                      <span className="inline-flex items-center gap-2 text-[0.62rem] font-medium tracking-[0.16em] opacity-55 uppercase">
                        <Music2 className="size-3.5 text-[var(--g-accent)]" aria-hidden />
                        Best with sound on
                      </span>
                    ) : null}
                  </div>
                </form>
              </div>
            </div>

            <footer className="flex flex-col gap-2 text-[0.56rem] font-semibold tracking-[0.2em] opacity-50 uppercase sm:flex-row sm:items-center sm:justify-between">
              <span>{asString(welcomeCopy.footnote, 'Made with love, just for you.')}</span>
              <span>
                {experience.occasion} · {vars.year}
              </span>
            </footer>
          </div>
        </section>
        {preview && backHref ? <PreviewBanner href={backHref} name={experience.preferredName} /> : null}
      </div>
    )
  }

  /* ------------------------------- Journey ------------------------------- */

  const currentTrack = audio.tracks.find((track) => track.type === audio.activeType) ?? audio.tracks.find((track) => track.type === 'welcome') ?? audio.tracks[0]
  const soundOn = audio.playing
  const activeIndex = visibleSections.findIndex((section) => section.id === activeId)
  const previous = activeIndex > 0 ? visibleSections[activeIndex - 1] : null
  const next = activeIndex >= 0 && activeIndex < visibleSections.length - 1 ? visibleSections[activeIndex + 1] : null

  return (
    <div className="gift-root" style={style} data-animation={theme.animation}>
      <GiftAmbience decoration={theme.decoration} />

      <header
        className="fixed inset-x-0 top-0 z-50"
        style={{
          background: 'color-mix(in srgb, var(--g-bg) 84%, transparent)',
          borderBottom: '1px solid var(--g-line)',
          backdropFilter: 'blur(14px)',
        }}
      >
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[var(--g-accent)] text-[var(--g-on-accent)]">
              <span className="gift-display text-[1.1rem] leading-none font-semibold">{experience.preferredName.trim().charAt(0).toUpperCase() || 'G'}</span>
            </span>
            <div className="min-w-0">
              <p className="gift-eyebrow text-[0.5rem] opacity-60">A gift for {experience.preferredName}</p>
              <p className="gift-display truncate text-[1.08rem] leading-tight font-medium">{experience.giftTitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {audio.tracks.length > 0 ? (
              <button
                type="button"
                onClick={() => {
                  if (audio.activeType && soundOn) void audio.toggleType(audio.activeType)
                  else if (audio.activeType) void audio.playType(audio.activeType)
                  else void audio.startPreferred()
                }}
                aria-pressed={soundOn}
                aria-label={soundOn ? `Pause ${currentTrack?.title || 'music'}` : `Play ${currentTrack?.title || 'music'}`}
                title={currentTrack?.title || 'Music'}
                className="grid size-10 place-items-center rounded-full border border-[var(--g-line)] bg-[color-mix(in_srgb,var(--g-bg)_60%,transparent)] text-[var(--g-ink)] transition-colors hover:border-[var(--g-accent)] sm:h-10 sm:w-auto sm:gap-2.5 sm:rounded-full sm:px-3.5"
              >
                {soundOn ? (
                  <Pause className="size-3.5 text-[var(--g-accent)]" aria-hidden />
                ) : (
                  <Volume2 className="size-4 text-[var(--g-accent)]" aria-hidden />
                )}
                <span className="hidden max-w-36 truncate text-[0.6rem] font-semibold tracking-[0.14em] uppercase sm:inline">
                  {soundOn ? 'Sound on' : audio.activeType ? 'Resume music' : 'Play music'}
                </span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setContentsOpen((open) => !open)}
              aria-expanded={contentsOpen}
              aria-controls="gift-contents"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--g-line)] bg-[color-mix(in_srgb,var(--g-bg)_60%,transparent)] px-3.5 text-[0.6rem] font-semibold tracking-[0.14em] uppercase transition-colors hover:border-[var(--g-accent)]"
            >
              <List className="size-3.5 text-[var(--g-accent)]" aria-hidden />
              Contents
            </button>
          </div>
        </div>

        {contentsOpen ? (
          <>
            <button
              type="button"
              aria-label="Close contents"
              className="fixed inset-0 top-16 cursor-default bg-black/30"
              style={{ zIndex: -1 }}
              onClick={() => setContentsOpen(false)}
            />
            <nav
              id="gift-contents"
              aria-label="Gift chapters"
              className="absolute top-[calc(100%+0.6rem)] right-4 left-4 mx-auto max-h-[70vh] max-w-md overflow-y-auto rounded-[1.4rem] p-2 shadow-2xl sm:right-8 sm:left-auto sm:w-80"
              style={{ background: 'var(--g-surface)', border: '1px solid var(--g-line)' }}
            >
              <div className="flex items-center justify-between px-3 pt-2 pb-1.5">
                <p className="gift-eyebrow text-[0.52rem] opacity-60">Chapters of this gift</p>
                <button type="button" onClick={() => setContentsOpen(false)} aria-label="Close contents" className="grid size-7 place-items-center rounded-full opacity-60 hover:opacity-100">
                  <X className="size-3.5" aria-hidden />
                </button>
              </div>
              <ol className="grid gap-0.5">
                {visibleSections.map((section, index) => {
                  const active = section.id === activeId
                  return (
                    <li key={section.id}>
                      <button
                        type="button"
                        onClick={() => scrollToSection(section.id)}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                          active ? 'bg-[var(--g-accent-soft)] text-[var(--g-accent)]' : 'hover:bg-[color-mix(in_srgb,var(--g-ink)_7%,transparent)]',
                        )}
                      >
                        <span className="gift-display w-6 shrink-0 text-[0.95rem] opacity-60 tabular-nums">{String(index + 1).padStart(2, '0')}</span>
                        <span className="min-w-0 flex-1 truncate text-[0.86rem] font-semibold">{sectionLabel(section)}</span>
                        {active ? <span aria-hidden className="size-1.5 rounded-full bg-[var(--g-accent)]" /> : null}
                      </button>
                    </li>
                  )
                })}
              </ol>
            </nav>
          </>
        ) : null}
      </header>

      <main className="relative z-10">
        {visibleSections.map((section) => {
          if (section.type === 'film') {
            return (
              <GiftFilm
                key={section.id}
                section={section}
                detail={detail}
                vars={vars}
                onContinue={() => continueAfter(section.id)}
              />
            )
          }
          return (
            <GiftSectionShell key={section.id} section={section} layout={theme.layout}>
              <SectionBody section={section} detail={detail} vars={vars} onContinue={() => continueAfter(section.id)} />
            </GiftSectionShell>
          )
        })}

        {visibleSections.length === 0 ? (
          <div className="flex min-h-[70svh] items-center justify-center px-5 text-center">
            <div className="max-w-lg">
              <p className="gift-eyebrow opacity-70">Almost ready</p>
              <h2 className="gift-display mt-4 text-[clamp(2.2rem,5vw,3.6rem)] leading-tight font-medium">This gift is still being wrapped.</h2>
              <p className="mt-4 text-[0.98rem] leading-relaxed opacity-70">Please check back in a moment.</p>
            </div>
          </div>
        ) : null}
      </main>

      <div className="relative z-10 border-t border-[var(--g-line)] bg-[var(--g-bg)]">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-6 sm:px-8">
          <button type="button" onClick={() => previous && scrollToSection(previous.id)} disabled={!previous} className="gift-btn-ghost" aria-label={previous ? `Previous chapter: ${sectionLabel(previous)}` : 'First chapter'}>
            <ChevronLeft className="size-3.5" aria-hidden />
            Previous
          </button>
          <p className="gift-display hidden text-center text-[1.02rem] italic opacity-60 sm:block">Made with love for {experience.preferredName}</p>
          <button type="button" onClick={() => next && scrollToSection(next.id)} disabled={!next} className="gift-btn-ghost" aria-label={next ? `Next chapter: ${sectionLabel(next)}` : 'Last chapter'}>
            {next ? 'Next chapter' : 'The end'}
            <ArrowRight className="size-3.5" aria-hidden />
          </button>
        </div>
        <footer className="mx-auto w-full max-w-6xl px-5 pb-10 text-center sm:px-8">
          <p className="gift-eyebrow text-[0.52rem] opacity-45">
            {experience.occasion} · {vars.year} · From {vars.sender}
          </p>
        </footer>
      </div>

      {preview && backHref ? <PreviewBanner href={backHref} name={experience.preferredName} /> : null}
    </div>
  )
}

function fill(text: string, values: { preferred: string; occasion: string; sender: string }): string {
  return text
    .replace(/\{\{\s*preferred_name\s*\}\}|\{preferred_name\}/gi, values.preferred)
    .replace(/\{\{\s*recipient_name\s*\}\}|\{recipient_name\}/gi, values.preferred)
    .replace(/\{\{\s*occasion\s*\}\}|\{occasion\}/gi, values.occasion)
    .replace(/\{\{\s*sender\s*\}\}|\{sender\}/gi, values.sender)
    .replace(/\{\{\s*visitor_name\s*\}\}|\{visitor_name\}/gi, values.preferred)
}

function PreviewBanner({ href, name }: { href: string; name: string }) {
  return (
    <div className="fixed bottom-4 left-1/2 z-[70] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 sm:left-4 sm:translate-x-0">
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#d7b36c]/40 bg-[#0c211b]/95 px-4 py-3 text-[#f5efe2] shadow-2xl backdrop-blur-md">
        <p className="text-xs leading-relaxed">
          <span className="font-bold tracking-[0.14em] text-[#d7b36c] uppercase">Preview</span> · this is what {name} sees. Nothing is recorded.
        </p>
        <Link href={href} className="shrink-0 rounded-lg border border-white/15 px-3 py-1.5 text-[0.7rem] font-semibold whitespace-nowrap hover:border-[#d7b36c]/60">
          Back to editor
        </Link>
      </div>
    </div>
  )
}
