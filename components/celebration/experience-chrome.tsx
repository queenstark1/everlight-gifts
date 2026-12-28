'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { BookOpen, Check, Film, Loader2, Mail, Volume2, VolumeX } from 'lucide-react'

import { BrandMark } from '@/components/brand-mark'
import { useAudio } from '@/components/celebration/audio-provider'
import { useVisitor } from '@/components/celebration/visitor-provider'
import type { SiteSettings } from '@/lib/content'
import { cn } from '@/lib/utils'

type ChromeSettings = {
  brand: SiteSettings['brand']
  audio: SiteSettings['audio']
}

const STEPS = [
  { href: '/quiz', label: 'Quiz', kicker: '01', icon: BookOpen, progressKey: 'quiz' as const },
  { href: '/film', label: 'Memory film', kicker: '02', icon: Film, progressKey: 'film' as const },
  { href: '/card', label: 'Your card', kicker: '03', icon: Mail, progressKey: 'card' as const },
]

export function ExperienceChrome({
  settings,
  children,
}: {
  settings: ChromeSettings
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { ready, visitor } = useVisitor()
  const { playing, needsGesture, toggle, currentTitle, unavailable } = useAudio()

  const isWelcome = pathname === '/'
  const blocked = !isWelcome && (!ready || !visitor)

  useEffect(() => {
    if (!isWelcome && ready && !visitor) {
      router.replace('/')
    }
  }, [isWelcome, ready, visitor, router])

  if (blocked) {
    return (
      <div className="grain relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-forest-900 px-6 text-ivory">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,rgba(215,179,108,0.12),transparent_58%)]"
        />
        <div className="relative z-10 flex flex-col items-center gap-5 text-center">
          <BrandMark name={settings.brand.name} href="/" />
          <span className="eyebrow flex items-center gap-2 text-gold/80">
            <Loader2 className="size-3.5 animate-spin" aria-hidden />
            Opening your invitation
          </span>
        </div>
      </div>
    )
  }

  const isDone = (key: 'quiz' | 'film' | 'card') => {
    if (!visitor) return false
    if (key === 'quiz') return visitor.progress.quizBest !== null
    if (key === 'film') return visitor.progress.filmDone
    return visitor.progress.cardOpened
  }

  const soundLabel = unavailable ? 'Music unavailable' : playing ? 'Sound on' : needsGesture ? 'Tap for music' : 'Play music'

  return (
    <div className="relative min-h-[100svh] bg-forest-900 text-ivory">
      {!isWelcome ? (
        <header className="fixed inset-x-0 top-0 z-50">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-forest-950/95 via-forest-950/55 to-transparent"
          />
          <div className="relative mx-auto flex h-[72px] w-full max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-8">
            <BrandMark
              name={settings.brand.name}
              href={visitor ? '/quiz' : '/'}
              tagline={settings.brand.occasion}
              className="shrink-0"
            />

            <nav aria-label="Celebration chapters" className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex">
              {STEPS.map((step) => {
                const active = pathname.startsWith(step.href)
                const done = isDone(step.progressKey)
                return (
                  <Link
                    key={step.href}
                    href={step.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group relative flex items-center gap-2 rounded-full px-4 py-2 text-[0.68rem] font-semibold tracking-[0.16em] uppercase transition-colors',
                      active ? 'text-gold' : 'text-ivory/60 hover:text-ivory',
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-5 place-items-center rounded-full border text-[0.58rem] tracking-normal transition-colors',
                        active
                          ? 'border-gold/60 bg-gold/15 text-gold'
                          : done
                            ? 'border-gold/30 bg-gold/10 text-gold/80'
                            : 'border-ivory/15 text-ivory/50 group-hover:border-ivory/30',
                      )}
                    >
                      {done && !active ? <Check className="size-2.5" strokeWidth={2.5} aria-hidden /> : step.kicker}
                    </span>
                    <span>{step.label}</span>
                    {active ? (
                      <span aria-hidden className="absolute inset-x-4 -bottom-0.5 h-px bg-gradient-to-r from-transparent via-gold/80 to-transparent" />
                    ) : null}
                  </Link>
                )
              })}
            </nav>

            <button
              type="button"
              onClick={() => void toggle()}
              aria-pressed={playing}
              aria-label={playing ? `Pause ${currentTitle}` : `Play ${currentTitle}`}
              title={currentTitle}
              className="group inline-flex h-10 shrink-0 items-center gap-2.5 rounded-full border border-ivory/15 bg-forest-950/45 pr-3.5 pl-3 text-ivory/80 backdrop-blur-md transition-colors hover:border-gold/45 hover:text-ivory"
            >
              {playing ? (
                <span aria-hidden className="flex h-3.5 w-4 items-end justify-center gap-[2.5px]">
                  <span className="equalizer-bar" />
                  <span className="equalizer-bar" />
                  <span className="equalizer-bar" />
                </span>
              ) : unavailable ? (
                <VolumeX className="size-4 text-ivory/50" aria-hidden />
              ) : (
                <Volume2 className="size-4 text-gold" aria-hidden />
              )}
              <span className="hidden text-[0.62rem] font-semibold tracking-[0.18em] uppercase sm:inline">{soundLabel}</span>
            </button>
          </div>
        </header>
      ) : null}

      <main className={isWelcome ? '' : 'min-h-[100svh] pb-24 md:pb-0'}>{children}</main>

      {!isWelcome && visitor ? (
        <nav
          aria-label="Celebration chapters"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-4 pt-4 pb-[max(0.8rem,env(safe-area-inset-bottom))] md:hidden"
        >
          <div className="pointer-events-auto mx-auto flex max-w-sm items-center gap-1 rounded-full border border-ivory/12 bg-forest-950/90 p-1.5 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.8)] backdrop-blur-xl">
            {STEPS.map((step) => {
              const active = pathname.startsWith(step.href)
              const done = isDone(step.progressKey)
              const Icon = done && !active ? Check : step.icon
              return (
                <Link
                  key={step.href}
                  href={step.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-2 text-[0.64rem] font-semibold tracking-[0.12em] uppercase transition-colors',
                    active ? 'bg-gold text-forest-950' : 'text-ivory/60 hover:text-ivory',
                  )}
                >
                  <Icon className="size-3.5" strokeWidth={active ? 2.2 : 1.7} aria-hidden />
                  <span>{step.label === 'Memory film' ? 'Film' : step.label === 'Your card' ? 'Card' : step.label}</span>
                </Link>
              )
            })}
          </div>
        </nav>
      ) : null}
    </div>
  )
}
