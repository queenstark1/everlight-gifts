import type { Metadata } from 'next'
import { Film, Mail, ShieldCheck, Sparkles, Users } from 'lucide-react'

import { EmptyState, PageHeader } from '@/components/studio/ui'
import { initialsFor } from '@/lib/content'
import { getStudioStats, listVisitors } from '@/lib/supabase/site-store'
import { formatDateTime } from '@/lib/format'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Guests' }

export default async function StudioGuestsPage() {
  const stats = await getStudioStats()
  const guests = await listVisitors(200)

  const metrics = [
    { label: 'Guests welcomed', value: stats.guests, icon: Users },
    { label: 'Quiz finished', value: stats.quizCompleted, icon: Sparkles },
    { label: 'Films watched', value: stats.filmsWatched, icon: Film },
    { label: 'Cards opened', value: stats.cardsOpened, icon: Mail },
  ]

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Library"
        title="Who stepped inside"
        description="A quiet record of the people who have entered their name and how far through the evening they wandered. Nothing more than first names and progress is kept."
      />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {metrics.map((metric) => {
          const Icon = metric.icon
          return (
            <div key={metric.label} className="studio-card flex items-center gap-4 p-4 sm:p-5">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/8 text-primary">
                <Icon className="size-4.5" strokeWidth={1.8} aria-hidden />
              </span>
              <div className="min-w-0">
                <p className="font-serif text-[2.2rem] leading-none font-medium text-ink lining-nums">{metric.value}</p>
                <p className="mt-1 truncate text-[0.62rem] font-bold tracking-[0.12em] text-muted-foreground uppercase">
                  {metric.label}
                </p>
              </div>
            </div>
          )
        })}
      </div>

      {guests.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" aria-hidden />}
          title="No guests yet"
          description="Open the celebration in another tab or share the link with someone you love. As soon as they step inside, their name will appear here."
        />
      ) : (
        <div className="studio-card overflow-hidden">
          <div className="hidden items-center gap-4 border-b border-border bg-muted/35 px-6 py-3 text-[0.6rem] font-bold tracking-[0.14em] text-muted-foreground uppercase md:flex">
            <span className="min-w-0 flex-1">Guest</span>
            <span className="w-[24rem] shrink-0">Journey</span>
          </div>
          <ul className="divide-y divide-border">
            {guests.map((guest) => (
              <li key={guest.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 sm:px-6">
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-forest-700 font-serif text-base text-gold">
                  {initialsFor(guest.name) || 'G'}
                </span>
                <div className="min-w-0 flex-1 basis-48">
                  <p className="truncate text-sm font-semibold text-ink">{guest.name}</p>
                  <p className="mt-0.5 text-[0.68rem] leading-relaxed text-muted-foreground">
                    First in {formatDateTime(guest.createdAt)} · Last seen {formatDateTime(guest.lastSeenAt)}
                  </p>
                </div>
                <div className="flex w-full flex-wrap items-center gap-2 md:w-[24rem] md:shrink-0">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.64rem] font-semibold ${
                      guest.quizTotal
                        ? 'bg-primary/8 text-primary'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <Sparkles className="size-3" aria-hidden />
                    {guest.quizTotal ? `Quiz ${guest.quizScore} / ${guest.quizTotal}` : 'Quiz not finished'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.64rem] font-semibold ${
                      guest.filmCompleted
                        ? 'bg-primary/8 text-primary'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <Film className="size-3" aria-hidden />
                    {guest.filmCompleted ? 'Film watched' : 'Film not yet'}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[0.64rem] font-semibold ${
                      guest.cardOpened
                        ? 'bg-primary/8 text-primary'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <Mail className="size-3" aria-hidden />
                    {guest.cardOpened ? 'Card opened' : 'Card sealed'}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex items-start gap-3 rounded-xl border border-border bg-card px-4 py-3.5 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <p>
          Each guest is identified by a random ID kept only in their browser tab. We store their first name, best quiz score,
          and which chapters they reached — no email addresses, passwords or tracking cookies are used on the celebration.
        </p>
      </div>
    </div>
  )
}
