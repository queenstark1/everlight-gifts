'use client'

import { useEffect, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Archive,
  ArchiveRestore,
  Copy,
  Eye,
  Film,
  Images,
  Lock,
  Pencil,
  Plus,
  Search,
  Send,
  Share2,
  Users,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmButton } from '@/components/studio/confirm-button'
import { ShareControls } from '@/components/studio/gifts/share-controls'
import type { ExperienceCardView } from '@/components/studio/gifts/types'
import { EmptyState } from '@/components/studio/ui'
import {
  deleteExperienceAction,
  duplicateExperienceAction,
  setExperienceStatusAction,
} from '@/lib/actions/gifts'
import { STATUS_LABELS, type ExperienceStatus } from '@/lib/gift-content'
import { cn } from '@/lib/utils'

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function formatDay(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`
}

function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

const STATUS_STYLES: Record<ExperienceStatus, string> = {
  draft: 'bg-amber-500/90 text-white',
  published: 'bg-emerald-600/95 text-white',
  archived: 'bg-zinc-600/90 text-white',
}

const STATUS_TABS: { value: string; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'draft', label: 'Drafts' },
  { value: 'published', label: 'Published' },
  { value: 'archived', label: 'Archived' },
]

export function ExperienceList({
  cards,
  occasions,
  query,
}: {
  cards: ExperienceCardView[]
  occasions: string[]
  query: { status: string; occasion: string; q: string }
}) {
  const router = useRouter()
  const [q, setQ] = useState(query.q)
  const [status, setStatus] = useState(query.status)
  const [occasion, setOccasion] = useState(query.occasion)
  const [shareCard, setShareCard] = useState<ExperienceCardView | null>(null)

  useEffect(() => {
    setQ(query.q)
    setStatus(query.status)
    setOccasion(query.occasion)
  }, [query.q, query.status, query.occasion])

  function go(next: { status?: string; occasion?: string; q?: string }) {
    const params = new URLSearchParams()
    const nextStatus = next.status ?? status
    const nextOccasion = next.occasion ?? occasion
    const nextQ = next.q ?? q
    if (nextStatus) params.set('status', nextStatus)
    if (nextOccasion) params.set('occasion', nextOccasion)
    if (nextQ.trim()) params.set('q', nextQ.trim())
    const search = params.toString()
    router.push(search ? `/studio/experiences?${search}` : '/studio/experiences')
  }

  const filtering = Boolean(query.q || query.status || query.occasion)

  return (
    <div className="space-y-6">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          go({ q })
        }}
        className="studio-card flex flex-col gap-3 p-3 sm:flex-row sm:items-center"
        role="search"
        aria-label="Search and filter experiences"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <label htmlFor="gift-search" className="sr-only">
            Search experiences
          </label>
          <input
            id="gift-search"
            type="search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            placeholder="Search by recipient, title, occasion…"
            className="field pl-9"
          />
        </div>
        <label htmlFor="gift-filter-occasion" className="sr-only">
          Filter by occasion
        </label>
        <select
          id="gift-filter-occasion"
          value={occasion}
          onChange={(event) => {
            setOccasion(event.target.value)
            go({ occasion: event.target.value })
          }}
          className="field sm:w-44"
        >
          <option value="">All occasions</option>
          {occasions.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <label htmlFor="gift-filter-status" className="sr-only">
          Filter by status
        </label>
        <select
          id="gift-filter-status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value)
            go({ status: event.target.value })
          }}
          className="field sm:w-36"
        >
          <option value="">All statuses</option>
          <option value="draft">Drafts</option>
          <option value="published">Published</option>
          <option value="archived">Archived</option>
        </select>
        <div className="flex items-center gap-2">
          <button type="submit" className="btn-ink">
            Search
          </button>
          {filtering ? (
            <button
              type="button"
              className="btn-line"
              onClick={() => {
                setQ('')
                setStatus('')
                setOccasion('')
                router.push('/studio/experiences')
              }}
            >
              Clear
            </button>
          ) : null}
        </div>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Filter experiences by status" className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const active = query.status === tab.value
            const params = new URLSearchParams()
            if (tab.value) params.set('status', tab.value)
            if (query.occasion) params.set('occasion', query.occasion)
            if (query.q) params.set('q', query.q)
            const search = params.toString()
            return (
              <Link
                key={tab.label}
                href={search ? `/studio/experiences?${search}` : '/studio/experiences'}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-[0.72rem] font-semibold tracking-wide transition-colors',
                  active ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:text-ink',
                )}
              >
                {tab.label}
              </Link>
            )
          })}
        </nav>
        <p className="text-xs font-medium text-muted-foreground">
          {cards.length} experience{cards.length === 1 ? '' : 's'}
          {filtering ? (cards.length === 1 ? ' matches your filters' : ' match your filters') : ' · newest first'}
        </p>
      </div>

      {cards.length === 0 ? (
        <EmptyState
          icon={<Share2 className="size-5" aria-hidden />}
          title={filtering ? 'No gifts match those filters' : 'No personalized gifts yet'}
          description={
            filtering
              ? 'Try a different occasion, status or search word — or clear the filters to see every gift.'
              : 'Create your first personalized experience: choose a recipient, pick a template, then make every section your own.'
          }
        >
          {!filtering ? (
            <Link href="/studio/experiences/new" className="btn-ink">
              <Plus className="size-4" aria-hidden />
              Create new experience
            </Link>
          ) : null}
        </EmptyState>
      ) : (
        <ul className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
          {cards.map((card) => (
            <li key={card.id}>
              <ExperienceCard card={card} onShare={() => setShareCard(card)} />
            </li>
          ))}
        </ul>
      )}

      {shareCard ? (
        <ShareDialog
          card={shareCard}
          onClose={() => setShareCard(null)}
          onSlugChange={(slug) => {
            setShareCard((current) => (current ? { ...current, slug } : current))
            router.refresh()
          }}
        />
      ) : null}
    </div>
  )
}

function ExperienceCard({ card, onShare }: { card: ExperienceCardView; onShare: () => void }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const name = card.preferredName || card.recipientName

  function run(
    task: () => Promise<{ ok: true; message?: string; data?: unknown } | { ok: false; error: string }>,
    options?: { redirectTo?: string },
  ) {
    startTransition(async () => {
      try {
        const result = await task()
        if (!result.ok) {
          toast.error(result.error ?? 'Something went wrong. Please try again.')
          return
        }
        if (result.message) toast.success(result.message)
        if (options?.redirectTo) router.push(options.redirectTo)
        router.refresh()
      } catch {
        toast.error('Something went wrong. Please try again.')
      }
    })
  }

  return (
    <article className={cn('studio-card flex h-full flex-col overflow-hidden', pending && 'opacity-70')} aria-busy={pending}>
      <div className="relative aspect-[16/9] w-full overflow-hidden" style={{ background: card.theme.background }}>
        {card.coverUrl ? (
          <img src={card.coverUrl} alt={`Cover for ${name}’s gift`} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <div className="flex h-full w-full items-center justify-center" style={{ background: `linear-gradient(135deg, ${card.theme.background} 0%, ${card.theme.primary} 140%)` }}>
            <span className="font-serif text-[3.6rem] leading-none font-medium" style={{ color: card.theme.ink, opacity: 0.9 }}>
              {initialsOf(card.recipientName) || 'G'}
            </span>
          </div>
        )}
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
        <span className={cn('absolute top-3 left-3 rounded-full px-2.5 py-1 text-[0.58rem] font-bold tracking-[0.12em] uppercase shadow-sm', STATUS_STYLES[card.status])}>
          {STATUS_LABELS[card.status]}
        </span>
        <span className="absolute top-3 right-3 rounded-full bg-black/45 px-2.5 py-1 text-[0.58rem] font-bold tracking-[0.12em] text-white uppercase backdrop-blur-sm">
          {card.occasion}
        </span>
        {card.hasPin ? (
          <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-black/50 px-2 py-1 text-[0.56rem] font-bold tracking-[0.1em] text-white uppercase backdrop-blur-sm">
            <Lock className="size-3" aria-hidden />
            PIN
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="text-[0.6rem] font-bold tracking-[0.18em] text-muted-foreground uppercase">For {card.recipientName}</p>
        <h2 className="mt-1.5 font-serif text-[1.6rem] leading-[1.05] font-medium text-ink text-balance">{card.giftTitle}</h2>
        <p className="mt-1.5 text-xs text-muted-foreground">
          {card.relationship ? `${card.relationship} · ` : ''}Created {formatDay(card.createdAt)}
        </p>

        <dl className="mt-4 grid grid-cols-2 gap-2 text-[0.72rem] sm:grid-cols-4">
          <div className="rounded-lg bg-muted/55 px-2.5 py-2">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <Images className="size-3.5" aria-hidden />
              Photos
            </dt>
            <dd className="mt-0.5 text-sm font-bold text-ink">{card.photoCount}</dd>
          </div>
          <div className="rounded-lg bg-muted/55 px-2.5 py-2">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <Film className="size-3.5" aria-hidden />
              Videos
            </dt>
            <dd className="mt-0.5 text-sm font-bold text-ink">{card.videoCount}</dd>
          </div>
          <div className="rounded-lg bg-muted/55 px-2.5 py-2">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <Eye className="size-3.5" aria-hidden />
              Visits
            </dt>
            <dd className="mt-0.5 text-sm font-bold text-ink">{card.visits}</dd>
          </div>
          <div className="rounded-lg bg-muted/55 px-2.5 py-2">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              <Users className="size-3.5" aria-hidden />
              Sections
            </dt>
            <dd className="mt-0.5 text-sm font-bold text-ink">{card.sectionCount}</dd>
          </div>
        </dl>

        <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-muted/35 px-2.5 py-1.5">
          <code className="min-w-0 flex-1 truncate text-[0.7rem] text-muted-foreground">/gift/{card.slug}</code>
          <button type="button" onClick={onShare} className="text-[0.66rem] font-bold tracking-[0.1em] text-primary uppercase hover:underline">
            Share
          </button>
        </div>

        <div className="mt-auto space-y-2 pt-5">
          <div className="flex flex-wrap items-center gap-2">
            <Link href={`/studio/experiences/${card.id}/edit`} className="btn-ink flex-1">
              <Pencil className="size-3.5" aria-hidden />
              Edit
            </Link>
            <a href={`/preview/${card.id}`} target="_blank" rel="noreferrer" className="btn-line">
              <Eye className="size-3.5" aria-hidden />
              Preview
            </a>
            <button type="button" onClick={onShare} className="btn-line" aria-label={`Share ${name}’s gift`}>
              <Share2 className="size-3.5" aria-hidden />
              Share
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
            {card.status === 'draft' ? (
              <button type="button" disabled={pending} onClick={() => run(() => setExperienceStatusAction(card.id, 'published'))} className="btn-ink min-h-8 px-2.5 py-1.5 text-[0.72rem]">
                <Send className="size-3.5" aria-hidden />
                Publish
              </button>
            ) : null}
            {card.status === 'published' ? (
              <button type="button" disabled={pending} onClick={() => run(() => setExperienceStatusAction(card.id, 'draft'))} className="btn-line min-h-8 px-2.5 py-1.5 text-[0.72rem]">
                Unpublish
              </button>
            ) : null}
            {card.status === 'archived' ? (
              <button type="button" disabled={pending} onClick={() => run(() => setExperienceStatusAction(card.id, 'draft'))} className="btn-line min-h-8 px-2.5 py-1.5 text-[0.72rem]">
                <ArchiveRestore className="size-3.5" aria-hidden />
                Restore to draft
              </button>
            ) : (
              <button type="button" disabled={pending} onClick={() => run(() => setExperienceStatusAction(card.id, 'archived'))} className="btn-line min-h-8 px-2.5 py-1.5 text-[0.72rem]">
                <Archive className="size-3.5" aria-hidden />
                Archive
              </button>
            )}
            <button type="button" disabled={pending} onClick={() => run(() => duplicateExperienceAction(card.id), { redirectTo: '/studio/experiences' })} className="btn-line min-h-8 px-2.5 py-1.5 text-[0.72rem]" aria-label={`Duplicate ${name}’s gift`}>
              <Copy className="size-3.5" aria-hidden />
              Duplicate
            </button>
            <ConfirmButton
              className="ml-auto min-h-8 px-2.5 py-1.5 text-[0.72rem]"
              label="Delete"
              confirmLabel="Tap again to delete"
              onConfirm={async () => {
                const result = await deleteExperienceAction(card.id)
                if (!result.ok) {
                  toast.error(result.error)
                  return
                }
                toast.success(result.message ?? 'Experience deleted.')
                router.refresh()
              }}
            />
          </div>
        </div>
      </div>
    </article>
  )
}

function ShareDialog({
  card,
  onClose,
  onSlugChange,
}: {
  card: ExperienceCardView
  onClose: () => void
  onSlugChange: (slug: string) => void
}) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-3 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={`Share ${card.giftTitle}`}>
      <button type="button" aria-label="Close share dialog" onClick={onClose} className="absolute inset-0 cursor-default bg-[#0c211b]/60 backdrop-blur-sm" />
      <div className="scale-in relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-[1.4rem] border border-border bg-card p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[0.6rem] font-bold tracking-[0.18em] text-muted-foreground uppercase">Share this gift</p>
            <h2 className="mt-1 font-serif text-2xl leading-tight font-medium text-ink">{card.giftTitle}</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              For {card.recipientName} ·{' '}
              <span className={cn('font-semibold', card.status === 'published' ? 'text-primary' : 'text-destructive')}>{STATUS_LABELS[card.status]}</span>
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close share dialog" className="icon-btn shrink-0">
            <X className="size-4" aria-hidden />
          </button>
        </div>
        <div className="mt-5">
          <ShareControls
            experienceId={card.id}
            slug={card.slug}
            recipientName={card.recipientName}
            preferredName={card.preferredName}
            giftTitle={card.giftTitle}
            status={card.status}
            onSlugChange={onSlugChange}
          />
        </div>
        {card.status !== 'published' ? (
          <p className="mt-4 rounded-xl border border-primary/15 bg-primary/8 px-3.5 py-2.5 text-xs leading-relaxed text-ink">
            Publish the gift first and the link above will open their experience for them.
          </p>
        ) : null}
      </div>
    </div>
  )
}
