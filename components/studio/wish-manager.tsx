'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Eye, EyeOff, MessageCircle } from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmButton } from '@/components/studio/confirm-button'
import { EmptyState, PageHeader } from '@/components/studio/ui'
import { deleteWishAction, moderateWishAction } from '@/lib/actions/studio'
import { initialsFor, type Wish } from '@/lib/content'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

type Filter = 'all' | 'pending' | 'approved'

export function WishManager({ initialWishes }: { initialWishes: Wish[] }) {
  const router = useRouter()
  const [wishes, setWishes] = useState<Wish[]>(initialWishes)
  const [filter, setFilter] = useState<Filter>('all')
  const [busyId, setBusyId] = useState<string | null>(null)

  const counts = useMemo(
    () => ({
      all: wishes.length,
      pending: wishes.filter((wish) => !wish.approved).length,
      approved: wishes.filter((wish) => wish.approved).length,
    }),
    [wishes],
  )

  const visible = useMemo(() => {
    if (filter === 'pending') return wishes.filter((wish) => !wish.approved)
    if (filter === 'approved') return wishes.filter((wish) => wish.approved)
    return wishes
  }, [filter, wishes])

  async function moderate(wish: Wish, approved: boolean) {
    if (busyId) return
    setBusyId(wish.id)
    try {
      const result = await moderateWishAction({ id: wish.id, approved })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setWishes((previous) =>
        previous.map((item) => (item.id === wish.id ? { ...item, approved } : item)),
      )
      toast.success(result.message ?? 'Wish updated.')
      router.refresh()
    } catch {
      toast.error('We couldn’t update that wish. Please try again.')
    } finally {
      setBusyId(null)
    }
  }

  async function remove(wish: Wish) {
    const result = await deleteWishAction(wish.id)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    setWishes((previous) => previous.filter((item) => item.id !== wish.id))
    toast.success(result.message ?? 'Wish deleted.')
    router.refresh()
  }

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: 'all', label: 'All wishes', count: counts.all },
    { id: 'pending', label: 'Needs approval', count: counts.pending },
    { id: 'approved', label: 'Published', count: counts.approved },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Library"
        title="Family wishes"
        description="Notes guests leave on the greeting card. New wishes wait here until you approve them — only published wishes appear on the public wish wall."
      />

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter wishes">
        {filters.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={filter === item.id}
            onClick={() => setFilter(item.id)}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors',
              filter === item.id
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:text-ink',
            )}
          >
            {item.label}
            <span
              className={cn(
                'rounded-full px-1.5 py-0.5 text-[0.6rem] tabular-nums',
                filter === item.id ? 'bg-primary-foreground/15 text-primary-foreground' : 'bg-muted text-muted-foreground',
              )}
            >
              {item.count}
            </span>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={<MessageCircle className="size-6" aria-hidden />}
          title={filter === 'pending' ? 'Nothing waiting for you' : filter === 'approved' ? 'No published wishes yet' : 'No wishes yet'}
          description={
            filter === 'pending'
              ? 'Every wish has been reviewed. New notes from guests will appear here for approval.'
              : 'When a guest sends a wish from the greeting card, it will appear here for you to review.'
          }
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {visible.map((wish) => {
            const pending = !wish.approved
            return (
              <li key={wish.id} className={cn('studio-card flex flex-col p-5', pending && 'border-berry/25')}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-forest-700 font-serif text-sm text-gold">
                      {initialsFor(wish.name) || 'G'}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">{wish.name}</p>
                      <p className="truncate text-[0.68rem] text-muted-foreground">{formatDateTime(wish.createdAt)}</p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      'shrink-0 rounded-full px-2.5 py-1 text-[0.56rem] font-bold tracking-[0.1em] uppercase',
                      pending ? 'bg-berry/10 text-berry' : 'bg-primary/8 text-primary',
                    )}
                  >
                    {pending ? 'Needs approval' : 'Published'}
                  </span>
                </div>

                <blockquote className="mt-4 flex-1 font-serif text-[1.22rem] leading-[1.45] text-ink">
                  “{wish.message}”
                </blockquote>

                <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
                  {pending ? (
                    <button type="button" className="btn-ink" onClick={() => void moderate(wish, true)} disabled={busyId === wish.id}>
                      <Check className="size-4" aria-hidden />
                      Approve & publish
                    </button>
                  ) : (
                    <button type="button" className="btn-line" onClick={() => void moderate(wish, false)} disabled={busyId === wish.id}>
                      <EyeOff className="size-3.5" aria-hidden />
                      Hide from wall
                    </button>
                  )}
                  <ConfirmButton onConfirm={() => remove(wish)} label="Delete" confirmLabel="Confirm delete" />
                </div>
                {pending ? (
                  <p className="mt-2 flex items-center justify-end gap-1.5 text-[0.66rem] text-muted-foreground">
                    <Eye className="size-3.5" aria-hidden />
                    Preview only — not visible to guests yet.
                  </p>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
