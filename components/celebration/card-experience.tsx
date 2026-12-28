'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, Film, Loader2, Lock, Quote, Send, Share2, Sparkles } from 'lucide-react'

import { AmbientField } from '@/components/celebration/ambient-field'
import { useAudio } from '@/components/celebration/audio-provider'
import { Confetti } from '@/components/celebration/confetti'
import { PersonalizedText } from '@/components/celebration/personalized-text'
import { useVisitor } from '@/components/celebration/visitor-provider'
import { submitWishAction } from '@/lib/actions/visitor'
import { personalize, type SiteSettings, type TemplateVars, type Wish } from '@/lib/content'
import { cn } from '@/lib/utils'

type CardSettings = {
  brand: SiteSettings['brand']
  cardCopy: SiteSettings['cardCopy']
}

type CardProps = CardSettings & {
  approvedWishes: Wish[]
  shareTitle: string
  shareText: string
}

type Phase = 'sealed' | 'open'

export function CardExperience({ brand, cardCopy, approvedWishes, shareTitle, shareText }: CardProps) {
  const router = useRouter()
  const { visitor, markCardOpened } = useVisitor()
  const { playTrack } = useAudio()

  const [phase, setPhase] = useState<Phase>('sealed')
  const [opening, setOpening] = useState(false)
  const openTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const [wishName, setWishName] = useState(visitor?.name ?? '')
  const [wishMessage, setWishMessage] = useState('')
  const [wishStatus, setWishStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [wishFeedback, setWishFeedback] = useState('')
  const [shareFeedback, setShareFeedback] = useState('')

  const name = visitor?.name ?? 'friend'
  const vars: TemplateVars = { name, family: brand.familyName, year: brand.year }
  const initial = brand.name.trim().charAt(0).toUpperCase() || 'E'

  useEffect(() => {
    return () => {
      if (openTimer.current) clearTimeout(openTimer.current)
    }
  }, [])

  function openCard() {
    if (opening) return
    setOpening(true)
    void playTrack('memory')
    openTimer.current = setTimeout(() => {
      setPhase('open')
      setOpening(false)
      markCardOpened()
      window.scrollTo({ top: 0, behavior: 'auto' })
    }, 820)
  }

  async function handleWishSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!visitor || wishStatus === 'sending') return
    if (!wishName.trim()) {
      setWishStatus('error')
      setWishFeedback('Please add your name so we know who sent the wish.')
      return
    }
    if (wishMessage.trim().length < 5) {
      setWishStatus('error')
      setWishFeedback('A wish needs at least a few words.')
      return
    }
    setWishStatus('sending')
    setWishFeedback('')

    try {
      const result = await submitWishAction({
        visitorId: visitor.id,
        name: wishName,
        message: wishMessage,
      })
      if (!result.ok) {
        setWishStatus('error')
        setWishFeedback(result.error)
        return
      }
      setWishStatus('sent')
      setWishFeedback(cardCopy.wishPending)
      setWishMessage('')
      router.refresh()
    } catch {
      setWishStatus('error')
      setWishFeedback('We couldn’t send your wish just now. Please try again.')
    }
  }

  async function handleShare() {
    const url = `${window.location.origin}/`
    const shareData = { title: shareTitle, text: shareText, url }
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share(shareData)
        return
      }
      await navigator.clipboard.writeText(url)
      setShareFeedback('Link copied — share it with someone you love.')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      try {
        await navigator.clipboard.writeText(url)
        setShareFeedback('Link copied — share it with someone you love.')
      } catch {
        setShareFeedback(`Copy this link to share: ${url}`)
      }
    }
  }

  /* ------------------------------ Sealed card ----------------------------- */
  if (phase === 'sealed') {
    return (
      <section className="grain relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-forest-900 text-ivory">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_38%,rgba(215,179,108,0.16),transparent_55%)]"
        />
        <AmbientField stars={22} embers={10} snow={8} seed={512} className="absolute inset-0" />

        <div className="relative z-10 mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-5 pt-24 pb-14 text-center sm:px-8 sm:pt-28">
          <p className="reveal eyebrow flex items-center gap-3 text-gold/90">
            <span aria-hidden className="h-px w-8 bg-gold/60" />
            {cardCopy.eyebrow}
            <span aria-hidden className="h-px w-8 bg-gold/60" />
          </p>
          <h1
            className="reveal mt-5 font-serif text-[clamp(2.7rem,6.4vw,5.2rem)] leading-[0.94] font-light tracking-[-0.02em] text-ivory text-balance"
            style={{ '--reveal-delay': '110ms' } as React.CSSProperties}
          >
            <PersonalizedText template={cardCopy.envelopePrompt} vars={vars} nameClassName="gold-text font-medium italic pr-1.5" />
          </h1>
          <p
            className="reveal mt-4 text-[0.98rem] leading-relaxed text-ivory/60"
            style={{ '--reveal-delay': '210ms' } as React.CSSProperties}
          >
            {cardCopy.envelopeHint}
          </p>

          <button
            type="button"
            onClick={openCard}
            disabled={opening}
            aria-label={`Open your card from ${brand.familyName}`}
            className="reveal group relative mx-auto mt-8 block w-full max-w-[380px] cursor-pointer border-0 bg-transparent p-0 text-left disabled:cursor-default sm:mt-10"
            style={{ '--reveal-delay': '320ms' } as React.CSSProperties}
          >
            <div className="animate-card-float relative aspect-[1.58/1] w-full rounded-[18px]">
              {/* Letter peeking from inside */}
              <div
                aria-hidden
                className={cn(
                  'paper-texture absolute inset-x-5 top-2 bottom-5 rounded-[14px] text-ink shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)] transition-all duration-700 ease-out',
                  opening ? '-translate-y-[38%] rotate-[-2.5deg] scale-[1.02]' : 'translate-y-1 rotate-0',
                )}
              >
                <div className="flex h-full flex-col items-center justify-end px-5 pb-6">
                  <span className="font-serif text-xl leading-tight italic text-ink/75">For you, {name}.</span>
                  <span className="mt-1 text-[0.56rem] font-semibold tracking-[0.22em] text-ink-soft/70 uppercase">
                    with love
                  </span>
                </div>
              </div>

              {/* Envelope body */}
              <div
                aria-hidden
                className="paper-texture absolute inset-0 z-10 overflow-hidden rounded-[18px] border border-ink/10 shadow-[0_36px_70px_-28px_rgba(0,0,0,0.85)]"
              >
                <div className="absolute inset-x-0 bottom-0 h-[58%] bg-paper-deep/70 [clip-path:polygon(0_100%,50%_30%,100%_100%)]" />
                <div className="absolute inset-x-0 top-0 h-[64%] bg-paper [clip-path:polygon(0_0,50%_72%,100%_0)] opacity-90" />
                <div className="absolute inset-0 border border-ink/10" />
                <span className="absolute inset-x-0 bottom-[9%] text-center text-[0.56rem] font-semibold tracking-[0.24em] text-ink-soft/70 uppercase">
                  {brand.familyName}
                </span>
              </div>

              {/* Opening flap */}
              <div
                aria-hidden
                className={cn(
                  'absolute inset-x-0 top-0 h-[64%] origin-top bg-paper-deep transition-transform duration-700 ease-out [clip-path:polygon(0_0,100%_0,50%_100%)]',
                  opening ? 'z-[5] [transform:rotateX(172deg)]' : 'z-20 [transform:rotateX(0deg)]',
                )}
              />

              {/* Wax seal */}
              <span
                aria-hidden
                className={cn(
                  'absolute top-[53%] left-1/2 z-30 grid size-[4.2rem] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-berry text-paper shadow-[inset_0_0_0_2px_rgba(247,240,226,0.35),0_14px_28px_-10px_rgba(0,0,0,0.6)] transition-all duration-500 sm:size-[4.8rem]',
                  opening ? 'scale-50 opacity-0' : 'animate-seal group-hover:scale-105',
                )}
              >
                <span className="absolute inset-[6px] rounded-full border border-paper/35" />
                <span className="font-serif text-[1.85rem] leading-none italic sm:text-[2.1rem]">{initial}</span>
              </span>
            </div>
          </button>

          <p className="reveal mt-8 max-w-md text-[0.68rem] leading-relaxed font-medium tracking-[0.18em] text-ivory/38 uppercase" style={{ '--reveal-delay': '430ms' } as React.CSSProperties}>
            {opening ? 'Opening with love…' : 'A letter, a little music & a place for your wish'}
          </p>

          <Link
            href="/studio"
            className="mt-10 inline-flex items-center gap-1.5 text-[0.6rem] font-semibold tracking-[0.2em] text-ivory/30 uppercase transition-colors hover:text-ivory/65"
          >
            <Lock className="size-3" aria-hidden />
            Host entrance
          </Link>
        </div>
      </section>
    )
  }

  /* ------------------------------ Opened card ----------------------------- */
  return (
    <section className="relative isolate overflow-hidden bg-forest-900 pt-28 pb-20 text-ivory sm:pt-32 lg:pb-28">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(215,179,108,0.16),transparent_46%),radial-gradient(ellipse_at_8%_70%,rgba(185,75,62,0.08),transparent_38%)]"
      />
      <AmbientField stars={16} embers={8} seed={733} className="absolute inset-0 -z-10" />
      <Confetti count={52} seed={23} />

      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="text-center">
          <p className="reveal eyebrow inline-flex items-center gap-3 text-gold/90">
            <span aria-hidden className="h-px w-8 bg-gold/60" />
            {cardCopy.eyebrow}
            <span aria-hidden className="h-px w-8 bg-gold/60" />
          </p>
          <p className="reveal mt-3 text-[0.66rem] font-medium tracking-[0.18em] text-ivory/42 uppercase" style={{ '--reveal-delay': '80ms' } as React.CSSProperties}>
            For {name} · from {brand.familyName}
          </p>
        </div>

        {/* The card */}
        <article
          className="paper-texture scale-in relative mx-auto mt-7 w-full max-w-3xl overflow-hidden rounded-[1.8rem] px-6 py-10 text-ink shadow-[0_55px_100px_-38px_rgba(0,0,0,0.9)] sm:rounded-[2.2rem] sm:px-14 sm:py-14"
          style={{ animationDelay: '120ms' }}
        >
          <div aria-hidden className="pointer-events-none absolute inset-3 rounded-[1.4rem] border border-gold/50 sm:inset-4 sm:rounded-[1.7rem]" />
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-berry/70 to-transparent" />

          <div className="relative">
            <div className="flex flex-col items-center text-center">
              <span className="grid size-10 place-items-center rounded-full border border-ink/10 bg-white/45 text-gold">
                <Sparkles className="size-4" strokeWidth={1.6} aria-hidden />
              </span>
              <p className="eyebrow mt-4 text-[0.56rem] text-ink-soft/75">
                A note for the new year · {brand.occasion} · {brand.year}
              </p>
              <h1 className="mt-4 font-serif text-[clamp(2.7rem,5.6vw,4.2rem)] leading-[0.95] font-medium tracking-[-0.015em] text-ink text-balance">
                <PersonalizedText template={cardCopy.title} vars={vars} nameClassName="italic font-medium text-berry" />
              </h1>
              <div aria-hidden className="mt-5 h-px w-14 bg-gold/70" />
            </div>

            <p className="mt-7 whitespace-pre-line text-[0.97rem] leading-[1.95] text-ink/80 text-pretty first-letter:float-left first-letter:mr-2.5 first-letter:font-serif first-letter:text-[4.2rem] first-letter:leading-[0.72] first-letter:font-medium first-letter:text-berry sm:mt-9 sm:text-[1.01rem]">
              {personalize(cardCopy.message, vars)}
            </p>

            <div className="mt-8 flex flex-col items-end gap-2">
              <p className="whitespace-pre-line text-right font-serif text-[1.5rem] leading-[1.3] font-medium text-ink sm:text-[1.72rem]">
                {personalize(cardCopy.signature, vars)}
              </p>
              {cardCopy.ps ? (
                <p className="max-w-md text-right font-serif text-[1.05rem] leading-relaxed text-ink-soft italic">
                  {personalize(cardCopy.ps, vars)}
                </p>
              ) : null}
              <div className="mt-4 flex items-center gap-4">
                <span className="font-serif text-sm text-ink-soft/75 italic">{brand.familyName}</span>
                <span
                  aria-hidden
                  className="relative grid size-14 rotate-[-8deg] place-items-center rounded-full bg-berry text-paper shadow-[inset_0_0_0_2px_rgba(247,240,226,0.35),0_10px_18px_-8px_rgba(0,0,0,0.45)]"
                >
                  <span className="absolute inset-1.5 rounded-full border border-paper/35" />
                  <span className="font-serif text-2xl leading-none italic">{initial}</span>
                </span>
              </div>
            </div>
          </div>
        </article>

        <div className="mt-7 flex flex-col items-center gap-3">
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={() => void handleShare()} className="btn-quiet">
              <Share2 className="size-3.5" aria-hidden />
              {cardCopy.shareLabel}
            </button>
            <Link href="/film" className="btn-quiet">
              <Film className="size-3.5" aria-hidden />
              Replay the film
            </Link>
          </div>
          <p role="status" aria-live="polite" className="min-h-5 text-center text-xs leading-relaxed text-ivory/50">
            {shareFeedback}
          </p>
        </div>

        {/* Wishes */}
        <section aria-labelledby="wishes-heading" className="mt-14 grid gap-10 md:grid-cols-12 md:gap-8 lg:mt-20 lg:gap-12">
          <div className="reveal md:col-span-5">
            <p className="eyebrow flex items-center gap-3 text-gold/85">
              <span aria-hidden className="h-px w-7 bg-gold/60" />
              Add your light
            </p>
            <h2 id="wishes-heading" className="mt-4 font-serif text-[clamp(2.3rem,4.4vw,3.4rem)] leading-[0.98] font-light text-ivory text-balance">
              {cardCopy.wishesTitle}
            </h2>
            <p className="mt-4 max-w-md text-[0.95rem] leading-relaxed text-ivory/62">{cardCopy.wishesSubtitle}</p>

            <div className="mt-7 rounded-[1.5rem] border border-ivory/10 bg-forest-800/65 p-5 shadow-[0_25px_60px_-35px_rgba(0,0,0,0.8)] sm:p-6">
              {wishStatus === 'sent' ? (
                <div className="scale-in py-2 text-center">
                  <span className="mx-auto grid size-11 place-items-center rounded-full border border-gold/35 bg-gold/12 text-gold">
                    <Check className="size-4.5" strokeWidth={2} aria-hidden />
                  </span>
                  <p role="status" className="mt-4 font-serif text-2xl leading-snug text-ivory">
                    {wishFeedback || cardCopy.wishPending}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setWishStatus('idle')
                      setWishFeedback('')
                      setWishName(visitor?.name ?? '')
                    }}
                    className="mt-3 text-[0.66rem] font-semibold tracking-[0.16em] text-gold uppercase underline-offset-4 hover:underline"
                  >
                    Leave another wish
                  </button>
                </div>
              ) : (
                <form onSubmit={handleWishSubmit} noValidate>
                  <div>
                    <label htmlFor="wish-name" className="field-label text-ivory/50">
                      {cardCopy.wishNameLabel}
                    </label>
                    <input
                      id="wish-name"
                      name="wish-name"
                      type="text"
                      value={wishName}
                      onChange={(event) => setWishName(event.target.value)}
                      maxLength={40}
                      autoComplete="given-name"
                      placeholder="Your first name"
                      className="w-full rounded-xl border border-ivory/14 bg-forest-950/40 px-4 py-3 text-sm text-ivory placeholder:text-ivory/28 transition-colors outline-none focus:border-gold/70"
                    />
                  </div>
                  <div className="mt-4">
                    <div className="flex items-baseline justify-between gap-3">
                      <label htmlFor="wish-message" className="field-label text-ivory/50">
                        {cardCopy.wishMessageLabel}
                      </label>
                      <span className="text-[0.68rem] font-medium tracking-wider text-ivory/35 tabular-nums">
                        {wishMessage.length} / 320
                      </span>
                    </div>
                    <textarea
                      id="wish-message"
                      name="wish-message"
                      rows={4}
                      value={wishMessage}
                      onChange={(event) => setWishMessage(event.target.value)}
                      maxLength={320}
                      placeholder={cardCopy.wishPlaceholder}
                      className="w-full resize-y rounded-xl border border-ivory/14 bg-forest-950/40 px-4 py-3 text-sm leading-relaxed text-ivory placeholder:text-ivory/28 transition-colors outline-none focus:border-gold/70"
                    />
                  </div>
                  {wishStatus === 'error' && wishFeedback ? (
                    <p role="alert" className="mt-3 text-sm leading-relaxed text-berry-light">
                      {wishFeedback}
                    </p>
                  ) : null}
                  <button type="submit" className="btn-gold mt-5 w-full" disabled={wishStatus === 'sending'}>
                    {wishStatus === 'sending' ? (
                      <>
                        <Loader2 className="size-4 animate-spin" aria-hidden />
                        Sending…
                      </>
                    ) : (
                      <>
                        <Send className="size-3.5" aria-hidden />
                        {cardCopy.wishSubmit}
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>

          <div className="reveal md:col-span-7" style={{ '--reveal-delay': '140ms' } as React.CSSProperties}>
            <div className="flex items-end justify-between gap-4">
              <h2 className="font-serif text-[clamp(2rem,3.6vw,2.8rem)] leading-none font-light text-ivory text-balance">
                {cardCopy.wallTitle}
              </h2>
              <span className="shrink-0 pb-1 text-[0.64rem] font-semibold tracking-[0.16em] text-ivory/40 uppercase">
                {approvedWishes.length} wish{approvedWishes.length === 1 ? '' : 'es'}
              </span>
            </div>

            {approvedWishes.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-ivory/15 px-6 py-10 text-center text-sm leading-relaxed text-ivory/45">
                {cardCopy.emptyWishes}
              </div>
            ) : (
              <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                {approvedWishes.map((wish) => (
                  <li
                    key={wish.id}
                    className="paper-texture break-inside-avoid rounded-[1.35rem] p-5 text-ink shadow-[0_22px_45px_-28px_rgba(0,0,0,0.8)] sm:p-6"
                  >
                    <Quote className="size-4 text-gold" strokeWidth={1.8} aria-hidden />
                    <p className="mt-3 text-[0.93rem] leading-relaxed text-ink/82 text-pretty">{wish.message}</p>
                    <p className="mt-4 flex items-center gap-2 font-serif text-[1.15rem] text-ink-soft italic">
                      <span aria-hidden className="h-px w-5 bg-gold/65" />
                      {wish.name}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <footer className="mt-16 flex flex-col items-center gap-3 border-t border-ivory/10 pt-7 text-center">
          <p className="text-[0.62rem] font-medium tracking-[0.2em] text-ivory/35 uppercase">
            {brand.familyName} · {brand.occasion} · {brand.year}
          </p>
          <Link
            href="/studio"
            className="inline-flex items-center gap-1.5 text-[0.6rem] font-semibold tracking-[0.2em] text-ivory/28 uppercase transition-colors hover:text-ivory/65"
          >
            <Lock className="size-3" aria-hidden />
            Host entrance
          </Link>
        </footer>
      </div>
    </section>
  )
}
