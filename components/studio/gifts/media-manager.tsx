'use client'

import { useId, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Image as ImageIcon,
  Loader2,
  Music2,
  Pencil,
  Star,
  Upload,
  Video,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmButton } from '@/components/studio/confirm-button'
import type { AdminMediaItem } from '@/components/studio/gifts/types'
import { TextAreaField, TextField } from '@/components/studio/form-fields'
import {
  deleteExperienceMediaAction,
  reorderExperienceMediaAction,
  setExperienceCoverAction,
  updateExperienceMediaAction,
  uploadExperienceMediaAction,
} from '@/lib/actions/gifts'
import { formatBytes, mediaKindLabel, type MediaKind } from '@/lib/gift-content'
import { cn } from '@/lib/utils'

const MAX_BYTES: Record<MediaKind, number> = {
  image: 12 * 1024 * 1024,
  audio: 40 * 1024 * 1024,
  video: 30 * 1024 * 1024,
}

const ACCEPT =
  'image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,audio/mpeg,audio/mp4,audio/wav,audio/ogg,.mp3,.m4a,.wav,.ogg,.mp4,.webm'

type QueueEntry = {
  key: string
  name: string
  kind: MediaKind
  status: 'uploading' | 'done' | 'error'
  error?: string
}

function kindForFile(file: File): MediaKind {
  if (file.type.startsWith('video/') || /\.(mp4|webm)$/i.test(file.name)) return 'video'
  if (file.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg)$/i.test(file.name)) return 'audio'
  return 'image'
}

async function videoDuration(file: File): Promise<number | null> {
  const url = URL.createObjectURL(file)
  try {
    return await new Promise<number | null>((resolve) => {
      const video = document.createElement('video')
      video.preload = 'metadata'
      video.onloadedmetadata = () => {
        URL.revokeObjectURL(url)
        resolve(Number.isFinite(video.duration) ? video.duration : null)
      }
      video.onerror = () => {
        URL.revokeObjectURL(url)
        resolve(null)
      }
      video.src = url
    })
  } catch {
    URL.revokeObjectURL(url)
    return null
  }
}

const FILTERS: { value: 'all' | MediaKind; label: string }[] = [
  { value: 'all', label: 'Everything' },
  { value: 'image', label: 'Photos' },
  { value: 'video', label: 'Videos' },
  { value: 'audio', label: 'Music' },
]

export function MediaManager({
  experienceId,
  initialMedia,
  onMediaChange,
}: {
  experienceId: string
  initialMedia: AdminMediaItem[]
  onMediaChange?: (media: AdminMediaItem[]) => void
}) {
  const router = useRouter()
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [media, setMedia] = useState<AdminMediaItem[]>(initialMedia)
  const [filter, setFilter] = useState<'all' | MediaKind>('all')
  const [queue, setQueue] = useState<QueueEntry[]>([])
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState({ caption: '', description: '' })

  function commit(next: AdminMediaItem[]) {
    setMedia(next)
    onMediaChange?.(next)
  }

  function patchQueue(key: string, patch: Partial<QueueEntry>) {
    setQueue((previous) => previous.map((entry) => (entry.key === key ? { ...entry, ...patch } : entry)))
  }

  async function handleFiles(fileList: FileList | File[] | null) {
    if (!fileList) return
    const files = Array.from(fileList)
    if (files.length === 0) return
    setUploading(true)
    let uploadedAny = false
    let acceptedImages = 0
    let acceptedVideos = 0
    const existingImages = media.filter((item) => item.kind === 'image').length
    const existingVideos = media.filter((item) => item.kind === 'video').length

    for (const file of files) {
      const key = `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
      const kind = kindForFile(file)
      setQueue((previous) => [...previous, { key, name: file.name, kind, status: 'uploading' }])

      if (kind === 'image' && existingImages + acceptedImages >= 10) {
        patchQueue(key, { status: 'error', error: 'This gift is limited to 10 photos.' })
        continue
      }
      if (kind === 'video' && existingVideos + acceptedVideos >= 1) {
        patchQueue(key, { status: 'error', error: 'This gift can have only one video.' })
        continue
      }
      if (file.size > MAX_BYTES[kind]) {
        patchQueue(key, {
          status: 'error',
          error: kind === 'image' ? 'Over 12 MB' : kind === 'audio' ? 'Over 40 MB' : 'Over 30 MB',
        })
        continue
      }
      if (kind === 'video') {
        const duration = await videoDuration(file)
        if (duration === null || duration <= 0 || duration > 30) {
          patchQueue(key, { status: 'error', error: duration === null ? 'Could not read video duration. Please use MP4 or WebM.' : 'Videos must be 30 seconds or shorter.' })
          continue
        }
      }
      if (kind === 'image') acceptedImages += 1
      if (kind === 'video') acceptedVideos += 1

      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('kind', kind)
        const result = await uploadExperienceMediaAction(experienceId, formData)
        if (!result.ok) {
          patchQueue(key, { status: 'error', error: result.error })
          continue
        }
        if (result.data?.item) {
          uploadedAny = true
          const item = result.data.item as AdminMediaItem
          setMedia((previous) => {
            const next = [...previous, item]
            onMediaChange?.(next)
            return next
          })
        }
        patchQueue(key, { status: 'done' })
      } catch {
        patchQueue(key, { status: 'error', error: 'Upload failed. Please try again.' })
      }
    }

    setUploading(false)
    if (inputRef.current) inputRef.current.value = ''
    if (uploadedAny) router.refresh()
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= media.length) return
    const next = [...media]
    ;[next[index], next[target]] = [next[target], next[index]]
    const ordered = next.map((item, position) => ({ ...item, position }))
    commit(ordered)
    void reorderExperienceMediaAction(
      experienceId,
      ordered.map((item) => item.id),
    )
      .then((result) => {
        if (!result.ok) {
          toast.error(result.error)
          commit(media)
        }
      })
      .catch(() => {
        toast.error('The new order could not be saved.')
        commit(media)
      })
  }

  async function setCover(item: AdminMediaItem) {
    const previous = media
    commit(media.map((entry) => ({ ...entry, isCover: entry.id === item.id })))
    try {
      const result = await setExperienceCoverAction(experienceId, item.id)
      if (!result.ok) {
        commit(previous)
        toast.error(result.error)
        return
      }
      toast.success('Cover photo updated.')
      router.refresh()
    } catch {
      commit(previous)
      toast.error('The cover photo could not be updated.')
    }
  }

  async function saveCaption(item: AdminMediaItem) {
    try {
      const result = await updateExperienceMediaAction(experienceId, item.id, draft)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      const next = media.map((entry) => (entry.id === item.id ? { ...entry, caption: draft.caption.trim(), description: draft.description.trim() } : entry))
      commit(next)
      setEditingId(null)
      toast.success(result.message ?? 'Caption saved.')
      router.refresh()
    } catch {
      toast.error('The caption could not be saved.')
    }
  }

  async function removeItem(item: AdminMediaItem) {
    try {
      const result = await deleteExperienceMediaAction(experienceId, item.id)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      let next = media.filter((entry) => entry.id !== item.id)
      if (item.isCover) {
        const promoted = next.find((entry) => entry.kind === 'image')
        next = next.map((entry) => ({ ...entry, isCover: entry.id === promoted?.id }))
      }
      commit(next)
      toast.success(result.message ?? 'File deleted.')
      router.refresh()
    } catch {
      toast.error('The file could not be deleted.')
    }
  }

  const counts = {
    all: media.length,
    image: media.filter((item) => item.kind === 'image').length,
    video: media.filter((item) => item.kind === 'video').length,
    audio: media.filter((item) => item.kind === 'audio').length,
  }
  const shown = filter === 'all' ? media : media.filter((item) => item.kind === filter)
  const photoCount = counts.image

  return (
    <div className="space-y-5">
      <label
        htmlFor={inputId}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          void handleFiles(event.dataTransfer.files)
        }}
        className={cn(
          'flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-border bg-muted/35 px-5 py-7 text-center transition-colors hover:border-ring/70 hover:bg-muted/55',
          dragging && 'border-ring bg-muted',
          uploading && 'pointer-events-none opacity-70',
        )}
        aria-busy={uploading}
      >
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={ACCEPT}
          className="sr-only"
          disabled={uploading}
          onChange={(event) => void handleFiles(event.target.files)}
        />
        <span className="grid size-11 place-items-center rounded-full border border-border bg-card text-primary">
          {uploading ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Upload className="size-5" aria-hidden />}
        </span>
        <span className="text-sm font-semibold text-ink">{uploading ? 'Uploading your files…' : dragging ? 'Drop to upload' : 'Add photos, videos or music for this gift'}</span>
        <span className="max-w-lg text-xs leading-relaxed text-muted-foreground">
          Up to 10 photos (12 MB each) · 1 video up to 30 seconds (30 MB) · Music up to 40 MB. Files uploaded here belong only to this experience.
        </span>
      </label>

      {queue.length > 0 ? (
        <div className="rounded-xl border border-border bg-muted/30 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[0.62rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">Upload progress</p>
            {!uploading ? (
              <button type="button" onClick={() => setQueue((previous) => previous.filter((entry) => entry.status === 'uploading'))} className="text-[0.68rem] font-semibold text-primary hover:underline">
                Clear finished
              </button>
            ) : null}
          </div>
          <ul className="mt-2 space-y-1.5">
            {queue.map((entry) => (
              <li key={entry.key} className="flex items-center gap-2.5 text-xs">
                {entry.status === 'uploading' ? (
                  <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" aria-hidden />
                ) : entry.status === 'done' ? (
                  <Check className="size-3.5 shrink-0 text-primary" strokeWidth={2.4} aria-hidden />
                ) : (
                  <AlertCircle className="size-3.5 shrink-0 text-destructive" aria-hidden />
                )}
                <span className="min-w-0 flex-1 truncate text-ink">{entry.name}</span>
                <span className={cn('shrink-0 text-[0.68rem] font-medium', entry.status === 'error' ? 'text-destructive' : 'text-muted-foreground')}>
                  {entry.status === 'uploading'
                    ? 'Uploading…'
                    : entry.status === 'done'
                      ? `Uploaded · ${mediaKindLabel(entry.kind)}`
                      : (entry.error ?? 'Failed')}
                </span>
                {entry.status !== 'uploading' ? (
                  <button
                    type="button"
                    aria-label={`Dismiss ${entry.name}`}
                    onClick={() => setQueue((previous) => previous.filter((item) => item.key !== entry.key))}
                    className="shrink-0 text-muted-foreground hover:text-ink"
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Filter media" className="flex flex-wrap gap-1.5">
          {FILTERS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={filter === tab.value}
              onClick={() => setFilter(tab.value)}
              className={cn(
                'rounded-full border px-3 py-1.5 text-[0.7rem] font-semibold transition-colors',
                filter === tab.value ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:text-ink',
              )}
            >
              {tab.label} <span className="opacity-60">{tab.value === 'image' ? `${counts.image}/10` : tab.value === 'video' ? `${counts.video}/1` : counts[tab.value]}</span>
            </button>
          ))}
        </div>
        {photoCount > 0 ? (
          <p className="flex items-center gap-1.5 text-[0.7rem] text-muted-foreground">
            <Star className="size-3.5 text-primary" aria-hidden />
            The starred photo is this gift’s cover.
          </p>
        ) : null}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
          <p className="font-serif text-xl font-medium text-ink">{media.length === 0 ? 'No media yet' : 'Nothing in this filter'}</p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {media.length === 0
              ? 'Upload photographs, videos or music above. They will be available to this experience’s galleries, film and music settings — and nowhere else.'
              : 'Try another filter, or upload a file of this type above.'}
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {shown.map((item) => {
            const index = media.findIndex((entry) => entry.id === item.id)
            const editing = editingId === item.id
            const cover = item.kind === 'image' && item.isCover
            return (
              <li key={item.id} className={cn('overflow-hidden rounded-xl border bg-card', cover ? 'border-primary/60 shadow-[0_0_0_1px_rgba(16,48,39,0.08)]' : 'border-border')}>
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
                  {item.kind === 'image' ? (
                    <img src={item.url} alt={item.caption || item.originalName} className="h-full w-full object-cover" loading="lazy" />
                  ) : item.kind === 'video' ? (
                    <video src={item.url} controls playsInline preload="metadata" className="h-full w-full bg-black object-contain" />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-4 text-muted-foreground">
                      <Music2 className="size-8" aria-hidden />
                      <audio src={item.url} controls preload="none" className="w-full" />
                    </div>
                  )}
                  <span className="absolute top-2 left-2 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2 py-1 text-[0.56rem] font-bold tracking-[0.1em] text-white uppercase backdrop-blur-sm">
                    {item.kind === 'image' ? <ImageIcon className="size-3" aria-hidden /> : item.kind === 'video' ? <Video className="size-3" aria-hidden /> : <Music2 className="size-3" aria-hidden />}
                    {mediaKindLabel(item.kind)}
                  </span>
                  {cover ? (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-1 text-[0.56rem] font-bold tracking-[0.1em] text-primary-foreground uppercase">
                      <Star className="size-3" aria-hidden />
                      Cover
                    </span>
                  ) : null}
                </div>

                <div className="space-y-2.5 p-3.5">
                  {editing ? (
                    <div className="space-y-3">
                      <TextField
                        label={item.kind === 'audio' ? 'Track title' : 'Caption'}
                        value={draft.caption}
                        onChange={(event) => setDraft((current) => ({ ...current, caption: event.target.value }))}
                        maxLength={240}
                        placeholder={item.kind === 'image' ? 'A few words about this photo' : item.kind === 'video' ? 'A title for this video' : 'Song title'}
                      />
                      {item.kind !== 'audio' ? (
                        <TextAreaField
                          label="Description"
                          value={draft.description}
                          onChange={(event) => setDraft((current) => ({ ...current, description: event.target.value }))}
                          maxLength={800}
                          rows={2}
                          placeholder="Optional — shown in the gallery, film or video card."
                        />
                      ) : null}
                      <div className="flex items-center gap-2">
                        <button type="button" className="btn-ink min-h-8 px-3 py-1.5 text-xs" onClick={() => void saveCaption(item)}>
                          Save caption
                        </button>
                        <button type="button" className="btn-line min-h-8 px-3 py-1.5 text-xs" onClick={() => setEditingId(null)}>
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="truncate text-sm font-semibold text-ink">{item.caption || item.originalName}</p>
                      {item.description ? <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.description}</p> : null}
                      <p className="text-[0.68rem] text-muted-foreground">
                        {formatBytes(item.size)} · {item.originalName}
                      </p>
                    </>
                  )}

                  {!editing ? (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-2.5">
                      <button
                        type="button"
                        className="btn-line min-h-8 px-2.5 py-1.5 text-[0.72rem]"
                        onClick={() => {
                          setEditingId(item.id)
                          setDraft({ caption: item.caption, description: item.description })
                        }}
                      >
                        <Pencil className="size-3.5" aria-hidden />
                        Caption
                      </button>
                      {item.kind === 'image' && !item.isCover ? (
                        <button type="button" className="btn-line min-h-8 px-2.5 py-1.5 text-[0.72rem]" onClick={() => void setCover(item)}>
                          <Star className="size-3.5" aria-hidden />
                          Set cover
                        </button>
                      ) : null}
                      <button type="button" className="icon-btn size-8" aria-label="Move earlier" disabled={index <= 0} onClick={() => move(index, -1)}>
                        <ArrowUp className="size-3.5" aria-hidden />
                      </button>
                      <button type="button" className="icon-btn size-8" aria-label="Move later" disabled={index >= media.length - 1} onClick={() => move(index, 1)}>
                        <ArrowDown className="size-3.5" aria-hidden />
                      </button>
                      <ConfirmButton
                        className="ml-auto min-h-8 px-2.5 py-1.5 text-[0.72rem]"
                        label="Delete"
                        confirmLabel="Tap again"
                        onConfirm={() => removeItem(item)}
                      />
                    </div>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
