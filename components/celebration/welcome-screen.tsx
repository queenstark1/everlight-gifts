'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Lock } from 'lucide-react'

import { BrandMark } from '@/components/brand-mark'
import { AmbientField } from '@/components/celebration/ambient-field'
import { useAudio } from '@/components/celebration/audio-provider'
import { useVisitor } from '@/components/celebration/visitor-provider'
import type { SiteSettings } from '@/lib/content'

type WelcomeSettings = {
  brand: SiteSettings['brand']
  welcome: SiteSettings['welcome']
}

function splitHeading(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length <= 2) return { lead: '', accent: text.trim() }
  const accentCount = words.length >= 5 ? 2 : words.length === 4 ? 2 : 1
  return {
    lead: words.slice(0, -accentCount).join(' '),
    accent: words.slice(-accentCount).join(' '),
  }
}

export function WelcomeScreen({ settings }: { settings: WelcomeSettings }) {
  const router = useRouter()
  const { visitor, enter } = useVisitor()
  const { playTrack, pause } = useAudio()
  const inputRef = useRef<HTMLInputElement>(null)
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const { lead, accent } = splitHeading(settings.welcome.heading)

  useEffect(() => {
    if (visitor?.name) setName(visitor.name)
  }, [visitor?.name])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError(null)
    setSubmitting(true)

    const pending = enter(name)
    // play() must run inside the visitor gesture; the entry chime starts here.
    const audioPromise = playTrack('welcome')
    const result = await pending

    if (!result.ok) {
      pause()
      void audioPromise
      setError(result.error)
      setSubmitting(false)
      inputRef.current?.focus()
      return
    }

    void audioPromise
    router.push('/quiz')
  }

  return (
    <section className="grain relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-forest-950 text-ivory">
      <Image
        src="/media/hero.webp"
        alt="A linen-bound invitation tied with a red velvet ribbon beside a candle, pine branches and a glowing Christmas tree on a snowy night."
        fill
        priority
        sizes="100vw"
        className="object-cover object-[72%_center] md:object-[68%_center]"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-r from-forest-950 via-forest-950/88 to-forest-950/10 md:via-forest-950/78"
      />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-forest-950 via-forest-950/18 to-forest-950/65" />
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_18%_45%,transparent_0%,rgba(4,16,13,0.35)_60%,rgba(4,16,13,0.72)_100%)]"
      />
      <AmbientField embers={14} snow={22} stars={10} seed={2027} className="absolute inset-0 z-[5]" />

      <header className="relative z-10 mx-auto flex w-full max-w-[1400px] items-center justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-7">
        <BrandMark name={settings.brand.name} tagline={settings.brand.occasion} />
        <Link
          href="/studio"
          className="inline-flex items-center gap-1.5 rounded-full border border-ivory/10 bg-forest-950/25 px-3 py-1.5 text-[0.6rem] font-semibold tracking-[0.2em] text-ivory/50 uppercase backdrop-blur-sm transition-colors hover:border-gold/35 hover:text-ivory/85"
        >
          <Lock className="size-3" strokeWidth={1.8} aria-hidden />
          Host entrance
        </Link>
      </header>

      <main className="relative z-10 flex flex-1 items-center px-5 py-7 sm:px-8 sm:py-9">
        <div className="mx-auto w-full max-w-[1400px]">
          <div className="max-w-[760px]">
            <p className="reveal eyebrow flex items-center gap-3 text-gold/90" style={{ '--reveal-delay': '80ms' } as React.CSSProperties}>
              <span aria-hidden className="h-px w-8 bg-gold/60 sm:w-12" />
              {settings.welcome.eyebrow}
            </p>

            <h1
              className="reveal mt-5 font-serif text-[clamp(3.2rem,8.2vw,7.9rem)] leading-[0.88] font-light tracking-[-0.025em] text-ivory text-balance story-shadow"
              style={{ '--reveal-delay': '180ms' } as React.CSSProperties}
            >
              {lead ? <span className="block">{lead}</span> : null}
              <span className="gold-text block pr-2 pb-1.5 font-medium italic">{accent}</span>
            </h1>

            <p
              className="reveal mt-5 max-w-xl text-[0.98rem] leading-relaxed text-ivory/75 text-pretty sm:text-[1.06rem]"
              style={{ '--reveal-delay': '300ms' } as React.CSSProperties}
            >
              {settings.welcome.subtitle}
            </p>

            <div
              className="reveal mt-7 flex flex-wrap items-center gap-x-6 gap-y-3"
              style={{ '--reveal-delay': '420ms' } as React.CSSProperties}
            >
              <span className="inline-flex items-center gap-2.5 rounded-full border border-gold/25 bg-forest-950/35 px-3.5 py-1.5 text-[0.64rem] font-semibold tracking-[0.18em] text-ivory/75 uppercase backdrop-blur-sm">
                <span className="font-serif text-base leading-none text-gold normal-case">{settings.brand.year}</span>
                <span aria-hidden className="h-3 w-px bg-ivory/20" />
                {settings.brand.familyName}
              </span>
              {visitor ? (
                <Link
                  href="/quiz"
                  className="group inline-flex items-center gap-2 text-[0.68rem] font-semibold tracking-[0.18em] text-gold uppercase transition-colors hover:text-gold-light"
                >
                  Continue as {visitor.name}
                  <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" aria-hidden />
                </Link>
              ) : null}
            </div>

            <form
              onSubmit={handleSubmit}
              noValidate
              className="reveal mt-7 max-w-[460px]"
              style={{ '--reveal-delay': '520ms' } as React.CSSProperties}
            >
              <label htmlFor="visitor-name" className="eyebrow block text-[0.62rem] text-gold/85">
                {settings.welcome.namePrompt}
              </label>
              <div className="mt-2.5 border-b border-ivory/25 pb-1.5 transition-colors focus-within:border-gold">
                <input
                  ref={inputRef}
                  id="visitor-name"
                  name="name"
                  type="text"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={settings.welcome.namePlaceholder}
                  autoComplete="given-name"
                  enterKeyHint="go"
                  maxLength={40}
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? 'visitor-name-error' : undefined}
                  className="w-full bg-transparent font-serif text-[2rem] leading-tight font-light text-ivory placeholder:text-ivory/28 focus:outline-none sm:text-[2.35rem]"
                />
              </div>
              {error ? (
                <p id="visitor-name-error" role="alert" className="mt-2.5 text-sm leading-snug text-berry-light">
                  {error}
                </p>
              ) : null}

              <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                <button type="submit" className="btn-gold" disabled={submitting}>
                  {submitting ? 'Opening…' : settings.welcome.continueLabel}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </button>
                <span className="inline-flex items-center gap-2 text-[0.64rem] font-medium tracking-[0.16em] text-ivory/50 uppercase">
                  <span aria-hidden className="flex h-3 items-end gap-[2px]">
                    <span className="h-1.5 w-[2px] rounded-full bg-gold/70" />
                    <span className="h-3 w-[2px] rounded-full bg-gold/50" />
                    <span className="h-2 w-[2px] rounded-full bg-gold/70" />
                  </span>
                  {settings.welcome.soundNote}
                </span>
              </div>
            </form>
          </div>
        </div>
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-[1400px] flex-col gap-2 px-5 pb-5 text-[0.62rem] font-medium tracking-[0.2em] text-ivory/40 uppercase sm:flex-row sm:items-center sm:justify-between sm:px-8 sm:pb-6">
        <span>{settings.brand.familyName} · {settings.brand.year}</span>
        <span>{settings.welcome.footnote}</span>
      </footer>
    </section>
  )
}
