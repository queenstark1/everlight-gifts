'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  Check,
  Eye,
  Film,
  ListChecks,
  MessageCircle,
  PartyPopper,
  Sparkles,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmButton } from '@/components/studio/confirm-button'
import type { AdminStats, AdminWishItem } from '@/components/studio/gifts/types'
import { EmptyState, SectionCard } from '@/components/studio/ui'
import { deleteExperienceWishAction, moderateExperienceWishAction } from '@/lib/actions/gifts'
import { cn } from '@/lib/utils'

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatWhen(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const hours = String(date.getUTCHours()).padStart(2, '0')
  const minutes = String(date.getUTCMinutes()).padStart(2, '0')
  return `${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()} · ${hours}:${minutes} UTC`
}

export function AnalyticsPanel({
  experienceId,
  stats,
  wishes: initialWishes,
  recipientName,
}: {
  experienceId: string
  stats: AdminStats
  wishes: AdminWishItem[]
  recipientName: string
}) {
  const router = useRouter()
  const [wishes, setWishes] = useState<AdminWishItem[]>(initialWishes)
  const completedPercent = stats.visits > 0 ? Math.round((stats.completed / stats.visits) * 100) : 0
  const quizVisitors = stats.visitors.filter((visitor) => visitor.quizBest && visitor.quizBest.total > 0)
  const quizAverage = quizVisitors.length
    ? Math.round(
        (quizVisitors.reduce((sum, visitor) => sum + (visitor.quizBest!.score / visitor.quizBest!.total) * 100, 0) / quizVisitors.length),
      )
    : null

  const cards = [
    { label: 'Visits', value: stats.visits, detail: stats.visits === 0 ? 'No one has opened this gift yet' : 'People who opened the gift link', icon: Eye, highlight: false },
    {
      label: 'Gift opened',
      value: stats.opened,
      detail: stats.opened > 0 ? `${recipientName} has opened the gift` : 'Not opened yet',
      icon: Sparkles,
      highlight: stats.opened > 0,
    },
    {
      label: 'Quiz completed',
      value: stats.quizCompleted,
      detail: quizAverage === null ? 'No quiz scores recorded yet' : `Average score ${quizAverage}%`,
      icon: ListChecks,
      highlight: false,
    },
    { label: 'Film watched', value: stats.filmWatched, detail: stats.filmWatched === 0 ? 'No one has finished the film yet' : 'Reached the closing card', icon: Film, highlight: false },
    {
      label: 'Experience completed',
      value: stats.completed,
      detail: stats.visits === 0 ? 'No visits yet' : `${completedPercent}% of visitors reached the end`,
      icon: PartyPopper,
      highlight: false,
    },
    { label: 'Answers saved', value: stats.responses, detail: 'Individual quiz & riddle answers', icon: Users, highlight: false },
  ]

  async function moderate(wish: AdminWishItem, approved: boolean) {
    const previous = wishes
    setWishes((current) => current.map((entry) => (entry.id === wish.id ? { ...entry, approved } : entry)))
    try {
      const result = await moderateExperienceWishAction(experienceId, wish.id, approved)
      if (!result.ok) {
        setWishes(previous)
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? 'Message updated.')
      router.refresh()
    } catch {
      setWishes(previous)
      toast.error('The message could not be updated.')
    }
  }

  async function removeWish(wish: AdminWishItem) {
    try {
      const result = await deleteExperienceWishAction(experienceId, wish.id)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setWishes((current) => current.filter((entry) => entry.id !== wish.id))
      toast.success(result.message ?? 'Message deleted.')
      router.refresh()
    } catch {
      toast.error('The message could not be deleted.')
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card px-4 py-3.5 text-xs leading-relaxed text-muted-foreground">
        Private to you: these results belong to {recipientName}’s gift only. No other recipient, and no public visitor, can see them. Last visit: <strong className="text-ink">{formatWhen(stats.lastVisitAt)}</strong>.
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.label} className="studio-card p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[0.62rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">{card.label}</p>
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/8 text-primary">
                  <Icon className="size-4" strokeWidth={1.8} aria-hidden />
                </span>
              </div>
              <p className={cn('mt-4 font-serif text-[2.9rem] leading-none font-medium lining-nums', card.highlight ? 'text-ink' : 'text-ink')}>{card.value}</p>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{card.detail}</p>
            </div>
          )
        })}
      </div>

      <SectionCard
        title="Recipient activity"
        description="Who opened this gift and how far they wandered — never visible to other recipients."
        bodyClassName="p-0 sm:p-0"
      >
        {stats.visitors.length === 0 ? (
          <div className="p-5 sm:p-6">
            <EmptyState title="No visits yet" description="Once the gift is published and the link is opened, every visit and step will appear here." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[0.6rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                  <th scope="col" className="px-5 py-3 sm:px-6">Visitor</th>
                  <th scope="col" className="px-3 py-3">Opened</th>
                  <th scope="col" className="px-3 py-3">Quiz</th>
                  <th scope="col" className="px-3 py-3">Film</th>
                  <th scope="col" className="px-3 py-3">Completed</th>
                  <th scope="col" className="px-5 py-3 sm:px-6">Last visit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stats.visitors.map((visitor) => (
                  <tr key={visitor.id} className="align-top">
                    <td className="px-5 py-3.5 sm:px-6">
                      <p className="font-semibold text-ink">{visitor.name}</p>
                      <p className="mt-0.5 text-[0.68rem] text-muted-foreground">First opened {formatWhen(visitor.createdAt)}</p>
                    </td>
                    <td className="px-3 py-3.5">
                      <StatusDot on label="Opened" />
                    </td>
                    <td className="px-3 py-3.5">
                      {visitor.quizBest ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/8 px-2.5 py-1 text-[0.68rem] font-bold text-primary">
                          <Check className="size-3" strokeWidth={2.6} aria-hidden />
                          {visitor.quizBest.score}/{visitor.quizBest.total}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      <StatusDot on={visitor.filmDone} label="Watched" />
                    </td>
                    <td className="px-3 py-3.5">
                      <StatusDot on={visitor.completed} label="Reached the end" />
                    </td>
                    <td className="px-5 py-3.5 text-xs text-muted-foreground sm:px-6">{formatWhen(visitor.lastSeenAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <div className="grid gap-6 xl:grid-cols-12">
        <SectionCard
          title="Answers submitted"
          description="Quiz choices and riddle answers, newest first."
          className="xl:col-span-7"
          bodyClassName="p-0 sm:p-0"
        >
          {stats.recentResponses.length === 0 ? (
            <div className="p-5 sm:p-6">
              <EmptyState title="No answers yet" description="When the recipient answers a quiz question or riddle, their response is recorded here." />
            </div>
          ) : (
            <ul className="max-h-[28rem] divide-y divide-border overflow-y-auto">
              {stats.recentResponses.map((response) => (
                <li key={response.id} className="px-5 py-3.5 sm:px-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[0.66rem] font-bold tracking-[0.1em] text-primary uppercase">{response.visitorName}</span>
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[0.56rem] font-bold tracking-[0.1em] uppercase',
                        response.isCorrect ? 'bg-primary/10 text-primary' : 'bg-berry/10 text-berry',
                      )}
                    >
                      {response.isCorrect ? 'Correct' : 'Missed'}
                    </span>
                    <span className="ml-auto text-[0.66rem] text-muted-foreground">{formatWhen(response.createdAt)}</span>
                  </div>
                  <p className="mt-1.5 text-[0.78rem] leading-relaxed text-muted-foreground">{response.prompt}</p>
                  <p className="mt-1 text-sm font-semibold text-ink">“{response.response}”</p>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        <SectionCard
          title="Message wall"
          description="Visitor notes wait for your approval before appearing on this gift’s wall."
          className="xl:col-span-5"
          bodyClassName="p-0 sm:p-0"
        >
          {wishes.length === 0 ? (
            <div className="p-5 sm:p-6">
              <EmptyState
                icon={<MessageCircle className="size-5" aria-hidden />}
                title="No messages yet"
                description="Add a Message wall section to the gift and visitors can leave notes for you to approve here."
              />
            </div>
          ) : (
            <ul className="max-h-[28rem] divide-y divide-border overflow-y-auto">
              {wishes.map((wish) => (
                <li key={wish.id} className="px-5 py-3.5 sm:px-6">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[0.86rem] leading-relaxed text-ink/90">{wish.message}</p>
                    <span
                      className={cn(
                        'mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[0.55rem] font-bold tracking-[0.1em] uppercase',
                        wish.approved ? 'bg-primary/8 text-primary' : 'bg-berry/10 text-berry',
                      )}
                    >
                      {wish.approved ? 'On the wall' : 'Waiting'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[0.68rem] font-medium text-muted-foreground">
                    {wish.name} · {formatWhen(wish.createdAt)}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    <button type="button" className={cn('min-h-8 px-2.5 py-1.5 text-[0.72rem]', wish.approved ? 'btn-line' : 'btn-ink')} onClick={() => void moderate(wish, !wish.approved)}>
                      {wish.approved ? 'Hide from wall' : 'Approve & publish'}
                    </button>
                    <ConfirmButton
                      className="min-h-8 px-2.5 py-1.5 text-[0.72rem]"
                      label="Delete"
                      confirmLabel="Tap again"
                      onConfirm={() => removeWish(wish)}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </div>
  )
}

function StatusDot({ on, label }: { on: boolean; label: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs', on ? 'font-semibold text-ink' : 'text-muted-foreground')}>
      <span className={cn('grid size-4 place-items-center rounded-full border', on ? 'border-primary bg-primary text-primary-foreground' : 'border-border')}>
        {on ? <Check className="size-2.5" strokeWidth={3} aria-hidden /> : null}
      </span>
      <span className="sr-only">{label}: </span>
      {on ? 'Yes' : 'No'}
    </span>
  )
}
