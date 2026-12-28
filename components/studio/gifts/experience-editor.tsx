'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  Archive,
  ArchiveRestore,
  BarChart3,
  Clapperboard,
  ExternalLink,
  Images,
  Layers,
  ListChecks,
  Loader2,
  Music2,
  Palette,
  Send,
  Share2,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmButton } from '@/components/studio/confirm-button'
import { AnalyticsPanel } from '@/components/studio/gifts/analytics-panel'
import { DesignEditor } from '@/components/studio/gifts/design-editor'
import { DetailsForm } from '@/components/studio/gifts/details-form'
import { FilmManager } from '@/components/studio/gifts/film-manager'
import { MediaManager } from '@/components/studio/gifts/media-manager'
import { GiftMusicManager } from '@/components/studio/gifts/music-manager'
import { QuestionsManager } from '@/components/studio/gifts/questions-manager'
import { SectionsEditor } from '@/components/studio/gifts/sections-editor'
import { ShareControls } from '@/components/studio/gifts/share-controls'
import type { AdminDetail } from '@/components/studio/gifts/types'
import { SectionCard } from '@/components/studio/ui'
import {
  deleteExperienceAction,
  setExperienceStatusAction,
} from '@/lib/actions/gifts'
import { MUSIC_TYPE_LABELS, STATUS_LABELS, type ExperienceStatus } from '@/lib/gift-content'
import { cn } from '@/lib/utils'

type TabId = 'details' | 'media' | 'sections' | 'questions' | 'music' | 'film' | 'design' | 'share' | 'analytics'

const TABS: { id: TabId; label: string; icon: typeof UserRound }[] = [
  { id: 'details', label: 'Details', icon: UserRound },
  { id: 'media', label: 'Media', icon: Images },
  { id: 'sections', label: 'Sections', icon: Layers },
  { id: 'questions', label: 'Quiz & riddles', icon: ListChecks },
  { id: 'music', label: 'Music', icon: Music2 },
  { id: 'film', label: 'Film', icon: Clapperboard },
  { id: 'design', label: 'Design', icon: Palette },
  { id: 'share', label: 'Share & publish', icon: Share2 },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
]

export function ExperienceEditor({ detail }: { detail: AdminDetail }) {
  const router = useRouter()
  const { experience, sections, media, music, questions, wishes, stats } = detail
  const [tab, setTab] = useState<TabId>('details')
  const [status, setStatus] = useState<ExperienceStatus>(experience.status)
  const [slug, setSlug] = useState(experience.slug)
  const [pending, startTransition] = useTransition()

  const activeSectionCount = sections.filter((section) => section.active).length
  const photoCount = media.filter((item) => item.kind === 'image').length
  const videoCount = media.filter((item) => item.kind === 'video').length

  function changeStatus(next: ExperienceStatus) {
    startTransition(async () => {
      try {
        const result = await setExperienceStatusAction(experience.id, next)
        if (!result.ok) {
          toast.error(result.error)
          return
        }
        setStatus(next)
        toast.success(result.message ?? 'Status updated.')
        router.refresh()
      } catch {
        toast.error('The status could not be changed.')
      }
    })
  }

  async function removeGift() {
    try {
      const result = await deleteExperienceAction(experience.id)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? 'Gift deleted.')
      router.push('/studio/experiences')
      router.refresh()
    } catch {
      toast.error('The gift could not be deleted.')
    }
  }

  return (
    <div className="space-y-5">
      <div className="studio-card overflow-hidden">
        <div role="tablist" aria-label="Experience editor sections" className="flex flex-wrap gap-1 p-2">
          {TABS.map((item) => {
            const Icon = item.icon
            const active = tab === item.id
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`editor-tab-${item.id}`}
                aria-selected={active}
                aria-controls={`editor-panel-${item.id}`}
                onClick={() => setTab(item.id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2.5 text-[0.8rem] font-semibold whitespace-nowrap transition-colors',
                  active ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted hover:text-ink',
                )}
              >
                <Icon className="size-4" strokeWidth={1.9} aria-hidden />
                {item.label}
                {item.id === 'media' && photoCount + videoCount > 0 ? <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[0.6rem] font-bold">{photoCount + videoCount}</span> : null}
                {item.id === 'sections' ? <span className="rounded-full bg-black/10 px-1.5 py-0.5 text-[0.6rem] font-bold">{activeSectionCount}</span> : null}
                {item.id === 'analytics' && stats.wishesPending > 0 ? <span className="rounded-full bg-berry px-1.5 py-0.5 text-[0.6rem] font-bold text-white">{stats.wishesPending}</span> : null}
              </button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-muted/30 px-4 py-3 text-xs text-muted-foreground">
          <p>
            <span className="font-semibold text-ink">{STATUS_LABELS[status]}</span> · {photoCount} photo{photoCount === 1 ? '' : 's'} · {videoCount} video{videoCount === 1 ? '' : 's'} · {activeSectionCount} active section{activeSectionCount === 1 ? '' : 's'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {status === 'published' ? (
              <a href={`/gift/${slug}`} target="_blank" rel="noreferrer" className="btn-line min-h-8 px-2.5 py-1.5 text-[0.72rem]">
                Open public gift
                <ExternalLink className="size-3.5" aria-hidden />
              </a>
            ) : null}
            {status === 'draft' ? (
              <button type="button" className="btn-ink min-h-8 px-3 py-1.5 text-[0.72rem]" disabled={pending} onClick={() => changeStatus('published')}>
                <Send className="size-3.5" aria-hidden />
                Publish gift
              </button>
            ) : null}
            {status === 'published' ? (
              <button type="button" className="btn-line min-h-8 px-3 py-1.5 text-[0.72rem]" disabled={pending} onClick={() => changeStatus('draft')}>
                Unpublish
              </button>
            ) : null}
            {status === 'archived' ? (
              <button type="button" className="btn-line min-h-8 px-3 py-1.5 text-[0.72rem]" disabled={pending} onClick={() => changeStatus('draft')}>
                <ArchiveRestore className="size-3.5" aria-hidden />
                Restore to draft
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <div role="tabpanel" id={`editor-panel-${tab}`} aria-labelledby={`editor-tab-${tab}`} className="min-h-[20rem]">
        {tab === 'details' ? <DetailsForm experience={experience} /> : null}

        {tab === 'media' ? (
          <SectionCard
            title="Media library for this gift"
            description={`Photos, videos and music that belong only to ${experience.preferredName}’s experience. Nothing here can appear in another recipient’s gift.`}
          >
            <MediaManager experienceId={experience.id} initialMedia={media} />
          </SectionCard>
        ) : null}

        {tab === 'sections' ? (
          <SectionCard
            title="The journey, chapter by chapter"
            description="Add, rearrange, hide, duplicate and customise every section. Each section can carry its own background, animation and layout."
          >
            <SectionsEditor experienceId={experience.id} initialSections={sections} media={media} />
          </SectionCard>
        ) : null}

        {tab === 'questions' ? (
          <SectionCard
            title="Quiz questions & riddles"
            description={`Questions for ${experience.preferredName}’s quiz and riddles. The Interactive quiz section uses quiz questions; the Riddles section uses riddles.`}
          >
            <QuestionsManager experienceId={experience.id} initialQuestions={questions} />
          </SectionCard>
        ) : null}

        {tab === 'music' ? (
          <SectionCard
            title="Music for this gift"
            description="Independent welcome, memory film and background music with volume, start point, fades and transitions."
          >
            <GiftMusicManager
              experienceId={experience.id}
              initialMusic={music}
              initialAudio={media.filter((item) => item.kind === 'audio')}
            />
          </SectionCard>
        ) : null}

        {tab === 'film' ? (
          <SectionCard
            title="Cinematic memory film"
            description="Scenes, layouts, transitions and wording for this recipient’s film — independent from every other gift."
          >
            <FilmManager experienceId={experience.id} sections={sections} media={media} />
          </SectionCard>
        ) : null}

        {tab === 'design' ? (
          <SectionCard
            title="Design & cover"
            description="Theme preset, colours, typography, animation, transitions, decorative ambience, page layout and cover photograph."
          >
            <DesignEditor
              experienceId={experience.id}
              initialTheme={experience.theme}
              initialMedia={media}
              previewName={experience.preferredName}
              previewTitle={experience.giftTitle}
              previewSender={experience.senderName || 'you'}
            />
          </SectionCard>
        ) : null}

        {tab === 'share' ? (
          <div className="space-y-6">
            <SectionCard
              title="Publish & share"
              description="Publishing activates the private link. Unpublishing or archiving pauses it immediately — the content is kept, but the link stops working for visitors."
            >
              <div className="flex flex-wrap items-center gap-2.5">
                {status === 'draft' ? (
                  <button type="button" className="btn-ink" disabled={pending} onClick={() => changeStatus('published')}>
                    {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
                    Publish this gift
                  </button>
                ) : null}
                {status === 'published' ? (
                  <>
                    <a href={`/gift/${slug}`} target="_blank" rel="noreferrer" className="btn-ink">
                      Open the public gift
                      <ExternalLink className="size-4" aria-hidden />
                    </a>
                    <button type="button" className="btn-line" disabled={pending} onClick={() => changeStatus('draft')}>
                      Unpublish
                    </button>
                  </>
                ) : null}
                {status === 'archived' ? (
                  <button type="button" className="btn-ink" disabled={pending} onClick={() => changeStatus('draft')}>
                    <ArchiveRestore className="size-4" aria-hidden />
                    Restore to draft
                  </button>
                ) : (
                  <button type="button" className="btn-line" disabled={pending} onClick={() => changeStatus('archived')}>
                    <Archive className="size-4" aria-hidden />
                    Archive
                  </button>
                )}
                <Link href={`/preview/${experience.id}`} target="_blank" className="btn-line">
                  Preview as {experience.preferredName}
                  <ExternalLink className="size-4" aria-hidden />
                </Link>
              </div>
              <p className="mt-4 rounded-xl border border-border bg-muted/35 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
                {status === 'published'
                  ? `Live. ${experience.preferredName} (or anyone you send it to) can open the gift without an account and see only their own experience.`
                  : status === 'archived'
                    ? 'Archived. The link and its media are no longer served publicly. Restore it to a draft to make changes and publish again.'
                    : 'Draft. The private link and its media are only visible to you while signed in. Publish when everything feels right.'}
                {experience.hasPin ? ' This gift also asks for a PIN before it opens.' : ''}
              </p>
            </SectionCard>

            <SectionCard title="Private link, QR & sharing" description="Copy the link, scan the QR code, or send it by WhatsApp or email.">
              <ShareControls
                experienceId={experience.id}
                slug={slug}
                recipientName={experience.recipientName}
                preferredName={experience.preferredName}
                giftTitle={experience.giftTitle}
                status={status}
                onSlugChange={(next) => {
                  setSlug(next)
                  router.refresh()
                }}
              />
            </SectionCard>

            <SectionCard title="Danger zone" description="Deleting removes this recipient’s gift, its uploaded photos, videos and music, and all of its analytics. This cannot be undone.">
              <ConfirmButton label="Delete this gift permanently" confirmLabel="Tap again to delete permanently" onConfirm={removeGift} />
            </SectionCard>
          </div>
        ) : null}

        {tab === 'analytics' ? (
          <AnalyticsPanel
            experienceId={experience.id}
            stats={stats}
            wishes={wishes}
            recipientName={experience.preferredName}
          />
        ) : null}
      </div>

      {tab !== 'share' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
          <p>
            Music slots configured: {music.length === 0 ? 'none yet' : music.map((track) => MUSIC_TYPE_LABELS[track.type].label.toLowerCase()).join(', ')}
          </p>
          <Link href={`/preview/${experience.id}`} target="_blank" className="font-semibold text-primary hover:underline">
            Preview the gift in a new tab
          </Link>
        </div>
      ) : null}
    </div>
  )
}
