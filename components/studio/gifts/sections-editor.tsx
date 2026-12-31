
'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Copy,
  Eye,
  EyeOff,
  GripVertical,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  X,
} from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmButton } from '@/components/studio/confirm-button'
import { SectionFields, SectionSettingsFields } from '@/components/studio/gifts/section-fields'
import type { AdminMediaItem, AdminSectionItem } from '@/components/studio/gifts/types'
import { EmptyState } from '@/components/studio/ui'
import { TextAreaField, TextField } from '@/components/studio/form-fields'
import {
  createExperienceSectionAction,
  deleteExperienceSectionAction,
  duplicateExperienceSectionAction,
  reorderExperienceSectionsAction,
  updateExperienceSectionAction,
  uploadExperienceMediaAction,
} from '@/lib/actions/gifts'
import {
  FILM_LAYOUT_OPTIONS,
  SECTION_DEFS,
  SECTION_TYPES,
  asString,
  filmScenesOf,
  memoryItemsOf,
  type FilmLayout,
  type FilmScene,
  type MemoryItem,
  type SectionConfig,
  type SectionContent,
  type SectionType,
} from '@/lib/gift-content'
import { cn } from '@/lib/utils'

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function cloneContent(content: SectionContent): SectionContent {
  return JSON.parse(JSON.stringify(content)) as SectionContent
}

function cloneConfig(config: SectionConfig): SectionConfig {
  return JSON.parse(JSON.stringify(config)) as SectionConfig
}

/* -------------------------------------------------------------------------- */
/* Memories items                                                              */
/* -------------------------------------------------------------------------- */

export function MemoriesItemsEditor({
  items,
  images,
  onChange,
}: {
  items: MemoryItem[]
  images: AdminMediaItem[]
  onChange: (next: MemoryItem[]) => void
}) {
  function update(index: number, patch: Partial<MemoryItem>) {
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)))
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= items.length) return
    const next = [...items]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  return (
    <div className="rounded-xl border border-border bg-muted/25 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-ink">Memory items</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Each item becomes one entry in the timeline. You can attach any photo uploaded to this gift. Variables like {'{{preferred_name}}'} work here too.
          </p>
        </div>
        <button
          type="button"
          className="btn-line min-h-8 px-3 py-1.5 text-xs"
          onClick={() => onChange([...items, { id: makeId(), title: '', dateLabel: '', text: '', imageUrl: '' }])}
        >
          <Plus className="size-3.5" aria-hidden />
          Add memory
        </button>
      </div>

      {items.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-border px-4 py-5 text-center text-xs text-muted-foreground">
          No memories yet. Add the first one — a place, a date, a few lines about why it matters.
        </p>
      ) : (
        <ol className="mt-4 space-y-4">
          {items.map((item, index) => (
            <li key={item.id} className="rounded-xl border border-border bg-card p-3.5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <p className="text-[0.62rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">Memory {index + 1}</p>
                <div className="flex items-center gap-1">
                  <button type="button" className="icon-btn size-8" aria-label="Move memory up" disabled={index === 0} onClick={() => move(index, -1)}>
                    <ArrowUp className="size-3.5" aria-hidden />
                  </button>
                  <button type="button" className="icon-btn size-8" aria-label="Move memory down" disabled={index === items.length - 1} onClick={() => move(index, 1)}>
                    <ArrowDown className="size-3.5" aria-hidden />
                  </button>
                  <button
                    type="button"
                    className="icon-btn size-8"
                    aria-label="Remove memory"
                    onClick={() => onChange(items.filter((_, i) => i !== index))}
                  >
                    <X className="size-3.5" aria-hidden />
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <TextField label="Title" value={item.title} maxLength={120} onChange={(event) => update(index, { title: event.target.value })} placeholder="The day we met" />
                <TextField label="Date or label" value={item.dateLabel} maxLength={40} onChange={(event) => update(index, { dateLabel: event.target.value })} placeholder="Summer 2019" />
                <TextAreaField
                  label="Story"
                  value={item.text}
                  maxLength={1200}
                  rows={3}
                  onChange={(event) => update(index, { text: event.target.value })}
                  placeholder="What happened, and why do you still think about it?"
                  className="sm:col-span-2"
                />

                <div className="sm:col-span-2">
                  <label htmlFor={`memory-image-${item.id}`} className="field-label">
                    Attached photo (optional)
                  </label>
                  <select
                    id={`memory-image-${item.id}`}
                    className="field"
                    value={item.imageUrl}
                    onChange={(event) => update(index, { imageUrl: event.target.value })}
                  >
                    <option value="">No photo — words only</option>
                    {item.imageUrl && !images.some((image) => image.url === item.imageUrl) ? (
                      <option value={item.imageUrl}>Current photo</option>
                    ) : null}
                    {images.map((image) => (
                      <option key={image.id} value={image.url}>
                        {image.caption || image.originalName}
                      </option>
                    ))}
                  </select>
                  {images.length === 0 ? <p className="field-hint">Upload photos in the Media tab to attach one here.</p> : null}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Film scenes                                                                 */
/* -------------------------------------------------------------------------- */

function sceneForMedia(media: AdminMediaItem, layout?: FilmLayout): FilmScene {
  return {
    id: makeId(),
    mediaUrl: media.url,
    mediaKind: media.kind === 'video' ? 'video' : 'image',
    layout: layout ?? (media.kind === 'video' ? 'video' : 'full'),
    eyebrow: '',
    title: '',
    caption: media.caption || '',
    verse: '',
    reference: '',
    duration: null,
  }
}

export function FilmScenesEditor({
  scenes,
  media,
  onChange,
  onUploadMedia,
}: {
  scenes: FilmScene[]
  media: AdminMediaItem[]
  onChange: (next: FilmScene[]) => void
  onUploadMedia?: (file: File) => Promise<AdminMediaItem | null>
}) {
  const images = media.filter((item) => item.kind === 'image')
  const videos = media.filter((item) => item.kind === 'video')
  const visualMedia = [...images, ...videos]

  function update(index: number, patch: Partial<FilmScene>) {
    onChange(scenes.map((scene, i) => (i === index ? { ...scene, ...patch } : scene)))
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= scenes.length) return
    const next = [...scenes]
    ;[next[index], next[target]] = [next[target], next[index]]
    onChange(next)
  }

  function changeLayout(index: number, layout: FilmLayout) {
    const scene = scenes[index]

    if (layout === 'quote') {
      update(index, { layout, mediaKind: 'quote' })
      return
    }

    if (layout === 'video') {
      const video = videos[0]
      update(index, {
        layout,
        mediaUrl: video ? video.url : scene.mediaUrl,
        mediaKind: 'video',
      })
      return
    }

    const current = visualMedia.find((item) => item.url === scene.mediaUrl)
    const fallback = current ?? images[0] ?? videos[0]

    update(index, {
      layout,
      mediaUrl: fallback?.url ?? '',
      mediaKind: fallback?.kind === 'video' ? 'video' : 'image',
    })
  }

  function changeMedia(index: number, url: string) {
    const scene = scenes[index]

    if (!url) {
      update(index, {
        mediaUrl: '',
        mediaKind: scene.layout === 'quote' ? 'quote' : scene.mediaKind === 'video' ? 'image' : scene.mediaKind,
      })
      return
    }

    const item = visualMedia.find((entry) => entry.url === url)
    if (!item) return

    const nextKind = item.kind === 'video' ? 'video' : 'image'

    update(index, {
      mediaUrl: url,
      mediaKind: nextKind,
      layout: nextKind === 'video' && scene.layout !== 'quote'
        ? 'video'
        : scene.layout === 'video' && nextKind === 'image'
          ? 'full'
          : scene.layout,
    })
  }

  const usedUrls = new Set(scenes.map((scene) => scene.mediaUrl).filter(Boolean))
  const unusedImages = images.filter((image) => !usedUrls.has(image.url))
  const photoSceneCount = scenes.filter((scene) => scene.mediaKind === 'image' && Boolean(scene.mediaUrl)).length
  const photoSlotsRemaining = Math.max(0, 8 - photoSceneCount)

  return (
    <div className="rounded-xl border border-border bg-muted/25 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">Film scenes</p>
          <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-muted-foreground">
            Arrange this recipient’s film. Upload a photo specifically for the film or choose existing media for each scene. Each scene can use a photo, video or full-screen quotation.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {onUploadMedia ? (
            <label className="btn-line min-h-8 cursor-pointer px-3 py-1.5 text-xs">
              <Plus className="size-3.5" aria-hidden />
              Upload Film photo or video
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm"
                className="sr-only"
                onChange={async (event) => {
                  const input = event.currentTarget
                  const file = input.files?.[0]
                  if (!file) return

                  const isImage = file.type.startsWith('image/')
                  if (isImage && photoSlotsRemaining <= 0) {
                    toast.error('The film is limited to 8 photo scenes.')
                    input.value = ''
                    return
                  }

                  const item = await onUploadMedia(file)

                  if (item) {
                    onChange([...scenes, sceneForMedia(item)])
                  }

                  input.value = ''
                }}
              />
            </label>
          ) : null}

          <button
            type="button"
            className="btn-line min-h-8 px-3 py-1.5 text-xs"
            disabled={visualMedia.length === 0 || (images.length > 0 && photoSlotsRemaining <= 0 && videos.length === 0)}
            onClick={() => onChange([...scenes, sceneForMedia(images[0] ?? videos[0])])}
          >
            <Plus className="size-3.5" aria-hidden />
            Add scene
          </button>

          <button
            type="button"
            className="btn-line min-h-8 px-3 py-1.5 text-xs"
            onClick={() =>
              onChange([
                ...scenes,
                {
                  id: makeId(),
                  mediaUrl: '',
                  mediaKind: 'quote',
                  layout: 'quote',
                  eyebrow: '',
                  title: '',
                  caption: '',
                  verse: '',
                  reference: '',
                  duration: null,
                },
              ])
            }
          >
            <Sparkles className="size-3.5" aria-hidden />
            Add quotation scene
          </button>

          {unusedImages.length > 0 ? (
            <button
              type="button"
              className="btn-line min-h-8 px-3 py-1.5 text-xs"
              onClick={() => onChange([...scenes, ...unusedImages.slice(0, photoSlotsRemaining).map((image) => sceneForMedia(image))])}
            >
              <Layers className="size-3.5" aria-hidden />
              Add {Math.min(unusedImages.length, photoSlotsRemaining)} unused photo{Math.min(unusedImages.length, photoSlotsRemaining) === 1 ? '' : 's'}
            </button>
          ) : null}
        </div>
      </div>

      {scenes.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-border bg-card px-4 py-5 text-center text-xs leading-relaxed text-muted-foreground">
          {images.length === 0
            ? 'Upload a Film photo above or choose existing media, then add the first scene.'
            : `You have ${images.length} available photo${images.length === 1 ? '' : 's'}. Add a Film scene and choose which photo or video should appear in it.`}
        </p>
      ) : (
        <ol className="mt-4 space-y-4">
          {scenes.map((scene, index) => {
            const isQuote = scene.layout === 'quote'
            const isVideo = scene.layout === 'video'
            const mediaOptions = isQuote ? images : isVideo ? videos : visualMedia

            return (
              <li key={scene.id} className="rounded-xl border border-border bg-card p-3.5">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-[0.62rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">Scene {index + 1}</p>
                  <div className="flex items-center gap-1">
                    <button type="button" className="icon-btn size-8" aria-label="Move scene up" disabled={index === 0} onClick={() => move(index, -1)}>
                      <ArrowUp className="size-3.5" aria-hidden />
                    </button>
                    <button type="button" className="icon-btn size-8" aria-label="Move scene down" disabled={index === scenes.length - 1} onClick={() => move(index, 1)}>
                      <ArrowDown className="size-3.5" aria-hidden />
                    </button>
                    <button type="button" className="icon-btn size-8" aria-label="Remove scene" onClick={() => onChange(scenes.filter((_, i) => i !== index))}>
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`scene-layout-${scene.id}`} className="field-label">
                      Layout
                    </label>
                    <select
                      id={`scene-layout-${scene.id}`}
                      className="field"
                      value={scene.layout}
                      onChange={(event) => changeLayout(index, event.target.value as FilmLayout)}
                    >
                      {FILM_LAYOUT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor={`scene-media-${scene.id}`} className="field-label">
                      {isQuote ? 'Background photo (optional)' : isVideo ? 'Video' : 'Photo or video'}
                    </label>
                    <select
                      id={`scene-media-${scene.id}`}
                      className="field"
                      value={scene.mediaUrl}
                      onChange={(event) => changeMedia(index, event.target.value)}
                    >
                      <option value="">{isQuote ? 'Theme colours only' : '— Choose a file —'}</option>
                      {mediaOptions.map((item) => (
                        <option key={item.id} value={item.url}>
                          {item.kind === 'video' ? 'Video · ' : 'Photo · '}
                          {item.caption || item.originalName}
                        </option>
                      ))}
                    </select>
                    {!isQuote && mediaOptions.length === 0 ? (
                      <p className="field-hint">
                        {isVideo ? 'Upload a video in the Media tab (or pick another layout).' : 'Upload a photo above or choose existing media.'}
                      </p>
                    ) : null}
                  </div>

                  <TextField label="Eyebrow (small label)" value={scene.eyebrow} maxLength={60} onChange={(event) => update(index, { eyebrow: event.target.value })} placeholder="December · At home" />
                  <TextField label="Title" value={scene.title} maxLength={140} onChange={(event) => update(index, { title: event.target.value })} placeholder="Every seat had a story" />

                  <TextAreaField
                    label={isQuote ? 'Caption (optional)' : 'Caption'}
                    value={scene.caption}
                    maxLength={700}
                    rows={2}
                    onChange={(event) => update(index, { caption: event.target.value })}
                    placeholder="A line or two about this moment."
                    className="sm:col-span-2"
                  />

                  <TextAreaField
                    label={isQuote ? 'Quotation or verse' : 'Verse overlay (optional)'}
                    value={scene.verse}
                    maxLength={500}
                    rows={2}
                    onChange={(event) => update(index, { verse: event.target.value })}
                    placeholder={isQuote ? 'The words that fill the screen.' : 'A verse or quotation shown over the photo.'}
                  />

                  <div className="space-y-3">
                    <TextField label="Reference" value={scene.reference} maxLength={100} onChange={(event) => update(index, { reference: event.target.value })} placeholder="1 Corinthians 13:13" />
                    <TextField
                      label="Seconds for this scene (optional)"
                      type="number"
                      min={3}
                      max={30}
                      placeholder="Use film default"
                      value={scene.duration ?? ''}
                      onChange={(event) =>
                        update(index, {
                          duration: event.target.value === '' ? null : Number(event.target.value),
                        })
                      }
                    />
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Gallery media                                                               */
/* -------------------------------------------------------------------------- */

export function GalleryMediaEditor({
  media,
  mediaIds,
  onChange,
  onUploadImage,
}: {
  media: AdminMediaItem[]
  mediaIds: string[]
  onChange: (next: string[]) => void
  onUploadImage: (file: File) => Promise<AdminMediaItem | null>
}) {
  const images = media.filter((item) => item.kind === 'image')
  const selected = new Set(mediaIds)

  function toggle(id: string) {
    onChange(selected.has(id) ? mediaIds.filter((value) => value !== id) : [...mediaIds, id])
  }

  return (
    <div className="rounded-xl border border-border bg-muted/25 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">Gallery photos</p>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
            Select the photos that belong in this Gallery. Film scenes use their own selections and will not be added here automatically.
          </p>
        </div>

        <label className="btn-line min-h-8 cursor-pointer px-3 py-1.5 text-xs">
          <Plus className="size-3.5" aria-hidden />
          Upload Gallery photo
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
            className="sr-only"
            onChange={async (event) => {
              const input = event.currentTarget
              const file = input.files?.[0]
              if (!file) return

              const item = await onUploadImage(file)

              if (item) {
                onChange([...mediaIds, item.id])
              }

              input.value = ''
            }}
          />
        </label>
      </div>

      {images.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-border bg-card px-4 py-5 text-center text-xs text-muted-foreground">
          No photos uploaded yet. Upload a Gallery photo above to begin.
        </p>
      ) : (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {images.map((image) => (
            <label key={image.id} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-card p-3 text-xs">
              <input
                type="checkbox"
                checked={selected.has(image.id)}
                onChange={() => toggle(image.id)}
                className="size-4 shrink-0 accent-current"
              />
              <span className="min-w-0 flex-1 truncate">{image.caption || image.originalName}</span>
              <span className="text-muted-foreground">{selected.has(image.id) ? 'Included' : 'Not included'}</span>
            </label>
          ))}
        </div>
      )}

      <p className="mt-3 text-[0.68rem] text-muted-foreground">
        {mediaIds.length} photo{mediaIds.length === 1 ? '' : 's'} selected for this Gallery.
      </p>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Sections editor                                                             */
/* -------------------------------------------------------------------------- */

type Draft = { title: string; content: SectionContent; config: SectionConfig }

export function SectionsEditor({
  experienceId,
  initialSections,
  media,
}: {
  experienceId: string
  initialSections: AdminSectionItem[]
  media: AdminMediaItem[]
}) {
  const router = useRouter()
  const [sections, setSections] = useState<AdminSectionItem[]>(initialSections)
  const [addOpen, setAddOpen] = useState(false)
  const [adding, setAdding] = useState<SectionType | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const [dragOverId, setDragOverId] = useState<string | null>(null)
  const [mediaItems, setMediaItems] = useState<AdminMediaItem[]>(media)

  const images = useMemo(() => mediaItems.filter((item) => item.kind === 'image'), [mediaItems])

  async function uploadImage(file: File): Promise<AdminMediaItem | null> {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('kind', 'image')

    try {
      const result = await uploadExperienceMediaAction(experienceId, formData)

      if (!result.ok) {
        toast.error(result.error)
        return null
      }

      if (!result.data?.item) {
        toast.error('The upload completed without returning a media item.')
        return null
      }

      const item = result.data.item as AdminMediaItem
      setMediaItems((previous) => [...previous, item])
      router.refresh()
      toast.success(`${item.originalName} uploaded.`)
      return item
    } catch {
      toast.error('Upload failed. Please try again.')
      return null
    }
  }

  function patchDraft(patch: Partial<Draft>) {
    setDraft((current) => (current ? { ...current, ...patch } : current))
    setDirty(true)
  }

  function openSection(section: AdminSectionItem) {
    if (openId === section.id) {
      setOpenId(null)
      setDraft(null)
      setDirty(false)
      return
    }

    setOpenId(section.id)

    const config = cloneConfig(section.config)
    const needsGallerySelection = section.type === 'gallery' && !Array.isArray(config.mediaIds)

    if (needsGallerySelection) {
      config.mediaIds = mediaItems.filter((item) => item.kind === 'image').map((item) => item.id)
    }

    setDraft({
      title: section.title,
      content: cloneContent(section.content),
      config,
    })

    setDirty(needsGallerySelection)
  }

  function persistOrder(next: AdminSectionItem[], previous: AdminSectionItem[]) {
    void reorderExperienceSectionsAction(
      experienceId,
      next.map((section) => section.id),
    )
      .then((result) => {
        if (!result.ok) {
          setSections(previous)
          toast.error(result.error)
        } else {
          router.refresh()
        }
      })
      .catch(() => {
        setSections(previous)
        toast.error('The new order could not be saved.')
      })
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= sections.length) return

    const previous = sections
    const next = [...sections]
    ;[next[index], next[target]] = [next[target], next[index]]

    setSections(next)
    persistOrder(next, previous)
  }

  function dropOn(targetId: string) {
    if (!dragId || dragId === targetId) {
      setDragId(null)
      setDragOverId(null)
      return
    }

    const from = sections.findIndex((section) => section.id === dragId)
    const to = sections.findIndex((section) => section.id === targetId)

    setDragId(null)
    setDragOverId(null)

    if (from < 0 || to < 0) return

    const previous = sections
    const next = [...sections]
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)

    setSections(next)
    persistOrder(next, previous)
  }

  async function addSection(type: SectionType) {
    setAdding(type)

    try {
      const result = await createExperienceSectionAction(experienceId, type)

      if (!result.ok) {
        toast.error(result.error)
        return
      }

      const created = result.data?.section

      if (created) {
        const section: AdminSectionItem = {
          id: created.id,
          type: created.type,
          title: created.title,
          content: created.content,
          config: created.config,
          position: created.position,
          active: created.active,
        }

        setSections((previous) => [...previous, section])
        setAddOpen(false)
        setOpenId(section.id)
        setDraft({
          title: section.title,
          content: cloneContent(section.content),
          config: cloneConfig(section.config),
        })
        setDirty(false)

        toast.success(result.message ?? 'Section added.')
        router.refresh()
      }
    } catch {
      toast.error('The section could not be added.')
    } finally {
      setAdding(null)
    }
  }

  async function save() {
    if (!openId || !draft || saving) return

    setSaving(true)

    try {
      const result = await updateExperienceSectionAction(experienceId, openId, {
        title: draft.title,
        content: draft.content,
        config: draft.config,
      })

      if (!result.ok) {
        toast.error(result.error)
        return
      }

      setSections((previous) =>
        previous.map((section) =>
          section.id === openId
            ? { ...section, title: draft.title.trim(), content: draft.content, config: draft.config }
            : section,
        ),
      )

      setDirty(false)
      toast.success('Section saved.')
      router.refresh()
    } catch {
      toast.error('The section could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(section: AdminSectionItem) {
    const previous = sections
    const nextActive = !section.active

    setSections((current) =>
      current.map((entry) => (entry.id === section.id ? { ...entry, active: nextActive } : entry)),
    )

    try {
      const result = await updateExperienceSectionAction(experienceId, section.id, { active: nextActive })

      if (!result.ok) {
        setSections(previous)
        toast.error(result.error)
        return
      }

      toast.success(nextActive ? 'Section shown in the gift.' : 'Section hidden from the gift.')
      router.refresh()
    } catch {
      setSections(previous)
      toast.error('The section could not be updated.')
    }
  }

  async function duplicate(section: AdminSectionItem) {
    try {
      const result = await duplicateExperienceSectionAction(experienceId, section.id)

      if (!result.ok) {
        toast.error(result.error)
        return
      }

      const created = result.data?.section
      if (!created) return

      const copy: AdminSectionItem = {
        id: created.id,
        type: created.type,
        title: created.title,
        content: created.content,
        config: created.config,
        position: created.position,
        active: created.active,
      }

      const previous = sections
      const index = sections.findIndex((entry) => entry.id === section.id)
      const next = [...sections]
      next.splice(index + 1, 0, copy)

      setSections(next)
      persistOrder(next, previous)
      toast.success('Section duplicated.')
    } catch {
      toast.error('The section could not be duplicated.')
    }
  }

  async function remove(section: AdminSectionItem) {
    try {
      const result = await deleteExperienceSectionAction(experienceId, section.id)

      if (!result.ok) {
        toast.error(result.error)
        return
      }

      setSections((previous) => previous.filter((entry) => entry.id !== section.id))

      if (openId === section.id) {
        setOpenId(null)
        setDraft(null)
        setDirty(false)
      }

      toast.success('Section removed.')
      router.refresh()
    } catch {
      toast.error('The section could not be removed.')
    }
  }

  const openSectionRecord = sections.find((section) => section.id === openId) ?? null

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
          These are the chapters of this recipient’s gift, in order. Drag the handle (or use the arrows) to rearrange, hide a chapter, duplicate it, or open it to edit every word and layout.
        </p>
        <button type="button" className="btn-ink" onClick={() => setAddOpen((open) => !open)} aria-expanded={addOpen}>
          <Plus className="size-4" aria-hidden />
          Add section
        </button>
      </div>

      {addOpen ? (
        <div className="studio-card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-ink">Choose a section type</p>
              <p className="mt-0.5 text-xs text-muted-foreground">It is added at the end of the gift — then you can move it anywhere.</p>
            </div>
            <button type="button" onClick={() => setAddOpen(false)} className="icon-btn" aria-label="Close add section panel">
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {SECTION_TYPES.map((type) => {
              const def = SECTION_DEFS[type]
              const busy = adding === type

              return (
                <li key={type}>
                  <button
                    type="button"
                    disabled={Boolean(adding)}
                    onClick={() => void addSection(type)}
                    className="flex h-full w-full items-start gap-3 rounded-xl border border-border bg-card px-3.5 py-3 text-left transition-colors hover:border-primary/50 hover:bg-muted/50 disabled:opacity-60"
                  >
                    <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-primary/8 text-primary">
                      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-ink">{def.label}</span>
                      <span className="mt-0.5 block text-[0.72rem] leading-relaxed text-muted-foreground">{def.description}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {sections.length === 0 ? (
        <EmptyState
          icon={<Layers className="size-5" aria-hidden />}
          title="No sections yet"
          description="Add a welcome screen, a letter, a gallery, a film — in whatever order tells this recipient’s story best."
        >
          <button type="button" className="btn-ink" onClick={() => setAddOpen(true)}>
            <Plus className="size-4" aria-hidden />
            Add the first section
          </button>
        </EmptyState>
      ) : (
        <ol className="space-y-3">
          {sections.map((section, index) => {
            const def = SECTION_DEFS[section.type]
            const open = openId === section.id

            return (
              <li
                key={section.id}
                onDragOver={(event) => {
                  if (!dragId) return
                  event.preventDefault()
                  setDragOverId(section.id)
                }}
                onDrop={(event) => {
                  event.preventDefault()
                  dropOn(section.id)
                }}
                className={cn(
                  'rounded-xl border bg-card transition-all',
                  open ? 'border-primary/50 shadow-[0_18px_40px_-30px_rgba(19,39,31,0.45)]' : 'border-border',
                  dragId === section.id && 'opacity-50',
                  dragOverId === section.id && dragId !== section.id && 'border-primary ring-2 ring-primary/20',
                  !section.active && 'bg-muted/40',
                )}
              >
                <div
                  draggable
                  onDragStart={(event) => {
                    setDragId(section.id)
                    event.dataTransfer.effectAllowed = 'move'
                    event.dataTransfer.setData('text/plain', section.id)
                  }}
                  onDragEnd={() => {
                    setDragId(null)
                    setDragOverId(null)
                  }}
                  className="flex items-center gap-2 p-2.5 sm:gap-3 sm:p-3"
                >
                  <span className="grid cursor-grab place-items-center px-0.5 text-muted-foreground active:cursor-grabbing" title="Drag to reorder" aria-hidden>
                    <GripVertical className="size-4" />
                  </span>

                  <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-muted text-[0.66rem] font-bold text-muted-foreground tabular-nums">{index + 1}</span>

                  <button
                    type="button"
                    onClick={() => openSection(section)}
                    aria-expanded={open}
                    className="min-w-0 flex-1 text-left"
                  >
                    <span className={cn('block truncate text-sm font-semibold', section.active ? 'text-ink' : 'text-muted-foreground line-through decoration-1')}>
                      {section.title || def.label}
                    </span>
                    <span className="mt-0.5 block truncate text-[0.68rem] text-muted-foreground">
                      {def.label} · {section.active ? 'Visible to visitors' : 'Hidden'}
                      {section.type === 'film' ? ' · scenes in the Film tab' : ''}
                    </span>
                  </button>

                  <div className="flex shrink-0 items-center gap-1">
                    <button type="button" className="icon-btn size-8" aria-label="Move section up" disabled={index === 0} onClick={() => move(index, -1)}>
                      <ArrowUp className="size-3.5" aria-hidden />
                    </button>
                    <button type="button" className="icon-btn size-8" aria-label="Move section down" disabled={index === sections.length - 1} onClick={() => move(index, 1)}>
                      <ArrowDown className="size-3.5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className="icon-btn size-8"
                      aria-label={section.active ? `Hide ${def.label}` : `Show ${def.label}`}
                      aria-pressed={section.active}
                      title={section.active ? 'Visible — click to hide' : 'Hidden — click to show'}
                      onClick={() => void toggleActive(section)}
                    >
                      {section.active ? <Eye className="size-3.5" aria-hidden /> : <EyeOff className="size-3.5" aria-hidden />}
                    </button>
                    <button type="button" className="icon-btn size-8" aria-label={`Duplicate ${def.label}`} title="Duplicate" onClick={() => void duplicate(section)}>
                      <Copy className="size-3.5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className="icon-btn size-8"
                      aria-label={open ? `Close ${def.label} editor` : `Edit ${def.label}`}
                      aria-expanded={open}
                      onClick={() => openSection(section)}
                    >
                      <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden />
                    </button>
                  </div>
                </div>

                {open && draft && openSectionRecord ? (
                  <div className="space-y-5 border-t border-border p-4 sm:p-5">
                    <TextField
                      label="Section title"
                      hint="Used in the chapter menu and as a small label above the section."
                      value={draft.title}
                      maxLength={80}
                      onChange={(event) => patchDraft({ title: event.target.value })}
                    />

                    <SectionFields
                      type={section.type}
                      content={draft.content}
                      onChange={(content) => patchDraft({ content })}
                    />

                    {section.type === 'memories' ? (
                      <MemoriesItemsEditor
                        items={memoryItemsOf(draft.content)}
                        images={images}
                        onChange={(items) => patchDraft({ content: { ...draft.content, items } })}
                      />
                    ) : null}

                    {section.type === 'gallery' ? (
                      <GalleryMediaEditor
                        media={mediaItems}
                        mediaIds={Array.isArray(draft.config.mediaIds) ? draft.config.mediaIds : []}
                        onChange={(mediaIds) => patchDraft({ config: { ...draft.config, mediaIds } })}
                        onUploadImage={uploadImage}
                      />
                    ) : null}

                    {section.type === 'film' ? (
                      <FilmScenesEditor
                        scenes={filmScenesOf(draft.content)}
                        media={mediaItems}
                        onChange={(scenes) => patchDraft({ content: { ...draft.content, scenes } })}
                        onUploadMedia={uploadImage}
                      />
                    ) : null}

                    <div className="border-t border-border pt-4">
                      <p className="eyebrow mb-3 text-[0.58rem] text-muted-foreground">Presentation</p>
                      <SectionSettingsFields
                        type={section.type}
                        config={draft.config}
                        onChange={(config) => patchDraft({ config })}
                        media={mediaItems}
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="button" className="btn-ink" onClick={() => void save()} disabled={!dirty || saving}>
                          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                          {saving ? 'Saving…' : 'Save changes'}
                        </button>

                        <button
                          type="button"
                          className="btn-line"
                          onClick={() => {
                            setOpenId(null)
                            setDraft(null)
                            setDirty(false)
                          }}
                        >
                          Close
                        </button>

                        <span className="text-xs text-muted-foreground" role="status">
                          {dirty ? 'Unsaved changes' : 'Everything here is saved'}
                        </span>
                      </div>

                      <ConfirmButton label="Delete section" confirmLabel="Tap again to delete" onConfirm={() => remove(section)} />
                    </div>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
