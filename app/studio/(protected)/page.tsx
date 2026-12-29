import type { Metadata } from 'next'
import Link from 'next/link'
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Film,
  Mail,
  MessageCircle,
  Music2,
  Sparkles,
  Users,
} from 'lucide-react'

import { EmptyState, PageHeader, SectionCard } from '@/components/studio/ui'
import { getSettings, getStudioStats, listVisitors, listWishes } from '@/lib/supabase/site-store'
import { formatDateTime } from '@/lib/format'
import { initialsFor } from '@/lib/content'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Overview' }

export default async function StudioOverviewPage() {
  const settings = await getSettings()
  const stats = await getStudioStats()
  const recentWishes = (await listWishes()).slice(0, 4)
  const recentGuests = await listVisitors(4)

  const statCards = [
    {
      label: 'Guests welcomed',
      value: stats.guests,
      detail: stats.guests === 0 ? 'Names appear as visitors step inside' : 'People who have stepped inside so far',
      icon: Users,
    },
    {
      label: 'Quiz average',
      value: stats.averagePercent === null ? '—' : `${stats.averagePercent}%`,
      detail:
        stats.quizCompleted === 0
          ? 'No quiz scores recorded yet'
          : `${stats.quizCompleted} guest${stats.quizCompleted === 1 ? '' : 's'} finished the quiz`,
      icon: Sparkles,
    },
    {
      label: 'Films watched',
      value: stats.filmsWatched,
      detail: stats.filmsWatched === 0 ? 'No one has rolled the film yet' : 'Guests who reached the closing card',
      icon: Film,
    },
    {
      label: 'Wishes to review',
      value: stats.pendingWishes,
      detail:
        stats.pendingWishes === 0
          ? `${stats.approvedWishes} published on the wall`
          : `${stats.approvedWishes} published · ${stats.pendingWishes} waiting for you`,
      icon: MessageCircle,
      highlight: stats.pendingWishes > 0,
    },
  ]

  const chapters = [
    {
      href: '/studio/quiz',
      title: 'The merry quiz',
      meta: `${stats.activeQuestions} live question${stats.activeQuestions === 1 ? '' : 's'} across three chapters`,
      icon: Sparkles,
      badge: stats.activeQuestions > 0 ? 'Live' : 'Draft',
    },
    {
      href: '/studio/film',
      title: 'The memory film',
      meta: `${stats.activeScenes} scene${stats.activeScenes === 1 ? '' : 's'} · ${settings.filmCopy.sceneDuration} seconds each`,
      icon: Film,
      badge: stats.activeScenes > 0 ? 'Live' : 'Draft',
    },
    {
      href: '/studio/card',
      title: 'The greeting card',
      meta: `Envelope reveal, personal letter and the family wish wall`,
      icon: Mail,
      badge: 'Live',
    },
    {
      href: '/studio/music',
      title: 'Music & sound',
      meta: `${settings.audio.welcomeTitle} · ${settings.audio.memoryTitle}`,
      icon: Music2,
      badge: 'Two tracks',
    },
  ]

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Host studio"
        title={`${settings.brand.familyName}, at a glance.`}
        description="Everything here updates the live celebration as soon as you save. The names, photographs, quiz answers and letters start as sample content — replace them with your own to make it personal."
      >
        <Link href="/studio/experience" className="btn-line">
          <BookOpen className="size-4" aria-hidden />
          Edit the words
        </Link>
        <a href="/" target="_blank" rel="noreferrer" className="btn-ink">
          Open celebration
          <ArrowUpRight className="size-4" aria-hidden />
        </a>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="studio-card p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[0.62rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">{card.label}</p>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/8 text-primary">
                  <Icon className="size-4" strokeWidth={1.8} aria-hidden />
                </span>
              </div>
              <p className={`mt-4 font-serif text-[2.9rem] leading-none font-medium lining-nums ${card.highlight ? 'text-berry' : 'text-ink'}`}>
                {card.value}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{card.detail}</p>
            </div>
          )
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <SectionCard
          title="The celebration"
          description="The three chapters your guests move through — plus the music that carries them."
          className="xl:col-span-7"
          bodyClassName="p-0 sm:p-0"
          actions={
            <Link href="/studio/experience" className="btn-line">
              Experience copy
            </Link>
          }
        >
          <ul className="divide-y divide-border">
            {chapters.map((chapter) => {
              const Icon = chapter.icon
              return (
                <li key={chapter.href}>
                  <Link
                    href={chapter.href}
                    className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/45 sm:px-6"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-muted/50 text-primary">
                      <Icon className="size-4.5" strokeWidth={1.7} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="font-serif text-[1.35rem] leading-tight font-medium text-ink">{chapter.title}</span>
                        <span className="rounded-full bg-primary/8 px-2 py-0.5 text-[0.56rem] font-bold tracking-[0.12em] text-primary uppercase">
                          {chapter.badge}
                        </span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs leading-relaxed text-muted-foreground">
                        {chapter.meta}
                      </span>
                    </span>
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" aria-hidden />
                  </Link>
                </li>
              )
            })}
          </ul>
        </SectionCard>

        <div className="space-y-6 xl:col-span-5">
          <SectionCard
            title="Family wishes"
            description="New notes wait for your nod before they appear on the wall."
            actions={
              <Link href="/studio/wishes" className="btn-line">
                Manage
              </Link>
            }
            bodyClassName="p-0 sm:p-0"
          >
            {recentWishes.length === 0 ? (
              <div className="p-5 sm:p-6">
                <EmptyState title="No wishes yet" description="When guests leave a note on the card chapter, it will show up here." />
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {recentWishes.map((wish) => (
                  <li key={wish.id} className="px-5 py-3.5 sm:px-6">
                    <div className="flex items-start justify-between gap-3">
                      <p className="line-clamp-2 text-[0.83rem] leading-relaxed text-ink/85">{wish.message}</p>
                      <span
                        className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[0.55rem] font-bold tracking-[0.1em] uppercase ${
                          wish.approved ? 'bg-primary/8 text-primary' : 'bg-berry/10 text-berry'
                        }`}
                      >
                        {wish.approved ? 'Live' : 'Review'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[0.68rem] font-medium text-muted-foreground">
                      {wish.name} · {formatDateTime(wish.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>

          <SectionCard
            title="Recent guests"
            description="Who has stepped inside and how far they wandered."
            actions={
              <Link href="/studio/guests" className="btn-line">
                All guests
              </Link>
            }
            bodyClassName="p-0 sm:p-0"
          >
            {recentGuests.length === 0 ? (
              <div className="p-5 sm:p-6">
                <EmptyState title="No guests yet" description="Enter a name on the welcome screen to see a guest appear here." />
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {recentGuests.map((guest) => (
                  <li key={guest.id} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-forest-700 font-serif text-sm text-gold">
                      {initialsFor(guest.name) || 'G'}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{guest.name}</p>
                      <p className="truncate text-[0.68rem] text-muted-foreground">Last seen {formatDateTime(guest.lastSeenAt)}</p>
                    </div>
                    <p className="shrink-0 text-right text-[0.66rem] font-medium text-muted-foreground">
                      {guest.quizTotal ? (
                        <>
                          Quiz <span className="font-bold text-ink">{guest.quizScore}/{guest.quizTotal}</span>
                        </>
                      ) : (
                        'Quiz —'
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  )
}
