'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Loader2,
  Music2,
  Pause,
  Volume2,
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
  onComplete,
}: SectionProps & { onContinue: () => void; onComplete: () => void }) {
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
          onComplete={onComplete}
        />
      )
    case 'riddles':
      return (
        <GiftRiddles
          key={`riddles-${section.id}-${detail.questions.filter((question) => question.kind === 'riddle').map((question) => question.id).join(',')}`}
          {...common}
          questions={detail.questions.filter((question) => question.active && question.kind === 'riddle')}
          onComplete={onComplete}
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
  const [completedSectionIds, setCompletedSectionIds] = useState<string[]>([])
  const [readySectionIds, setReadySectionIds] = useState<string[]>([])
  const journeyStorageKey = `everlight.gift.${experience.slug}.${visitor?.id ?? 'visitor'}.journey`
  const currentSection = visibleSections.find((section) => !completedSectionIds.includes(section.id)) ?? null
  const completedRef = useRef(false)
  const autoEnteredRef = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Restore the visitor's completed chapters for this experience.
  useEffect(() => {
    if (!visitor || preview) return
    try {
      const raw = window.localStorage.getItem(journeyStorageKey)
      const parsed = raw ? JSON.parse(raw) : []
      if (Array.isArray(parsed)) {
        const valid = parsed.filter((id): id is string => typeof id === 'string' && visibleSections.some((section) => section.id === id))
        setCompletedSectionIds(valid)
      }
    } catch {
      setCompletedSectionIds([])
    }
  }, [journeyStorageKey, preview, visitor, visibleSections])

  // In the admin preview we skip the name gate so the whole journey is visible immediately.
  useEffect(() => {
    if (!preview || !ready || visitor || autoEnteredRef.current) return
    autoEnteredRef.current = true
    void enter(experience.preferredName || 'Guest')
  }, [enter, experience.preferredName, preview, ready, visitor])

  const continueAfter = useCallback(
    (currentId: string) => {
      setCompletedSectionIds((previous) => {
        const next = previous.includes(currentId) ? previous : [...previous, currentId]
        try { window.localStorage.setItem(journeyStorageKey, JSON.stringify(next)) } catch { /* storage may be unavailable */ }
        return next
      })
      setReadySectionIds((previous) => previous.filter((id) => id !== currentId))
      if (visibleSections.find((section) => section.id === currentId)?.type === 'closing') {
        if (!completedRef.current) {
          completedRef.current = true
          void markCompleted()
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' })
    },
    [journeyStorageKey, markCompleted, visibleSections],
  )

  const unlockContinue = useCallback((sectionId: string) => {
    setReadySectionIds((previous) => previous.includes(sectionId) ? previous : [...previous, sectionId])
  }, [])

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
  const journeySections = preview ? visibleSections : currentSection ? [currentSection] : []
  const currentIsInteractive = currentSection ? ['quiz', 'riddles', 'film'].includes(currentSection.type) : false
  const canContinue = Boolean(currentSection && (!currentIsInteractive || readySectionIds.includes(currentSection.id)))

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

          </div>
        </div>


      </header>

      <main className="relative z-10">
        {journeySections.map((section) => {
          if (section.type === 'film') {
            return (
              <GiftFilm
                key={section.id}
                section={section}
                detail={detail}
                vars={vars}
                onContinue={() => continueAfter(section.id)}
                onFilmComplete={() => unlockContinue(section.id)}
              />
            )
          }
          return (
            <GiftSectionShell key={section.id} section={section} layout={theme.layout}>
              <SectionBody section={section} detail={detail} vars={vars} onContinue={() => continueAfter(section.id)} onComplete={() => unlockContinue(section.id)} />
            </GiftSectionShell>
          )
        })}

        {!preview && visibleSections.length > 0 && !currentSection ? (
          <div className="flex min-h-[75svh] items-center justify-center px-5 text-center">
            <div className="max-w-xl">
              <p className="gift-eyebrow opacity-70">A journey completed</p>
              <h2 className="gift-display mt-4 text-[clamp(2.2rem,5vw,3.6rem)] leading-tight font-medium">Thank you for being part of this memory.</h2>
              <p className="mt-4 text-[0.98rem] leading-relaxed opacity-70">You have reached the end of this gift.</p>
            </div>
          </div>
        ) : null}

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
          <span className="gift-eyebrow text-[0.52rem] opacity-55">{currentSection ? `Chapter ${visibleSections.findIndex((item) => item.id === currentSection.id) + 1} of ${visibleSections.length}` : 'Journey complete'}</span>
          <p className="gift-display hidden text-center text-[1.02rem] italic opacity-60 sm:block">Made with love for {experience.preferredName}</p>
          {currentSection ? (
            <button type="button" onClick={() => continueAfter(currentSection.id)} disabled={!canContinue} className="gift-btn disabled:cursor-not-allowed disabled:opacity-40">
              {currentSection.type === 'closing' ? 'Finish the gift' : currentIsInteractive ? 'Continue' : 'Continue'}
              <ArrowRight className="size-3.5" aria-hidden />
            </button>
          ) : <span className="gift-eyebrow text-[0.52rem] opacity-55">Thank you for visiting</span>}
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
