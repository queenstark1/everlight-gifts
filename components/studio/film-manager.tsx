'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowUp, Clock3, Loader2, Pencil, Plus, Save, X } from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmButton } from '@/components/studio/confirm-button'
import { TextAreaField, TextField, ToggleField } from '@/components/studio/form-fields'
import { ImagePicker } from '@/components/studio/image-picker'
import { EmptyState, FormError, FormSuccess, PageHeader, SectionCard } from '@/components/studio/ui'
import {
  createSceneAction,
  deleteSceneAction,
  moveSceneAction,
  saveFilmCopyAction,
  updateSceneAction,
} from '@/lib/actions/studio'
import type { MediaItem, MemoryScene, SiteSettings } from '@/lib/content'
import { cn } from '@/lib/utils'

type EditingState = { mode: 'new' } | { mode: 'edit'; id: string } | null

export function FilmManager({
  filmCopy,
  initialScenes,
  initialMedia,
}: {
  filmCopy: SiteSettings['filmCopy']
  initialScenes: MemoryScene[]
  initialMedia: MediaItem[]
}) {
  const router = useRouter()
  const [copy, setCopy] = useState(filmCopy)
  const [savingCopy, setSavingCopy] = useState(false)
  const [copyError, setCopyError] = useState<string | null>(null)
  const [copySaved, setCopySaved] = useState<string | null>(null)
  const [editing, setEditing] = useState<EditingState>(null)
  const [mediaList, setMediaList] = useState<MediaItem[]>(initialMedia)

  const scenes = initialScenes
  const activeScenes = scenes.filter((scene) => scene.active).length
  const editingScene = editing?.mode === 'edit' ? scenes.find((scene) => scene.id === editing.id) ?? null : null
  const runtime = scenes
    .filter((scene) => scene.active)
    .reduce((sum) => sum + Math.max(3, Number(copy.sceneDuration) || 7), 0)

  function updateCopy<K extends keyof SiteSettings['filmCopy']>(key: K, value: SiteSettings['filmCopy'][K]) {
    setCopy((previous) => ({ ...previous, [key]: value }))
    setCopyError(null)
    setCopySaved(null)
  }

  async function saveCopy(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingCopy) return
    setSavingCopy(true)
    setCopyError(null)
    setCopySaved(null)
    try {
      const result = await saveFilmCopyAction(copy)
      if (!result.ok) {
        setCopyError(result.error)
        toast.error(result.error)
        return
      }
      setCopySaved(result.message ?? 'Film settings saved.')
      toast.success(result.message ?? 'Film settings saved.')
      router.refresh()
    } catch {
      setCopyError('We couldn’t save the film wording. Please try again.')
    } finally {
      setSavingCopy(false)
    }
  }

  function openEditor(next: EditingState) {
    setEditing(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleUploaded(item: MediaItem) {
    setMediaList((previous) => [item, ...previous.filter((existing) => existing.id !== item.id)])
    router.refresh()
  }

  async function moveScene(id: string, direction: 'up' | 'down') {
    const result = await moveSceneAction({ id, direction })
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    router.refresh()
  }

  async function removeScene(id: string) {
    const result = await deleteSceneAction(id)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(result.message ?? 'Scene removed.')
    if (editing?.mode === 'edit' && editing.id === id) setEditing(null)
    router.refresh()
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Memory film"
        title="The year in us"
        description="A cinematic, self-playing memory film. Add scenes, choose photographs, write the captions that appear over them, and set how long each moment lingers."
      >
        <button type="button" className="btn-ink" onClick={() => openEditor({ mode: 'new' })}>
          <Plus className="size-4" aria-hidden />
          Add scene
        </button>
      </PageHeader>

      {editing ? (
        <SceneEditor
          key={editing.mode === 'edit' ? editing.id : 'new'}
          scene={editingScene}
          media={mediaList}
          onUploaded={handleUploaded}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            router.refresh()
          }}
        />
      ) : null}

      <SectionCard
        title="Film wording & pacing"
        description="The poster, closing card and timing for the whole film."
      >
        <form onSubmit={saveCopy} className="space-y-4" noValidate>
          <FormError message={copyError} />
          <FormSuccess message={copySaved} />

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Eyebrow"
              value={copy.eyebrow}
              onChange={(event) => updateCopy('eyebrow', event.target.value)}
              maxLength={80}
            />
            <TextField
              label="Film title"
              value={copy.title}
              onChange={(event) => updateCopy('title', event.target.value)}
              maxLength={90}
              hint="The final words take on the large italic gold treatment."
            />
          </div>
          <TextAreaField
            label="Poster subtitle"
            value={copy.subtitle}
            onChange={(event) => updateCopy('subtitle', event.target.value)}
            rows={2}
            maxLength={300}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Credit line"
              value={copy.meta}
              onChange={(event) => updateCopy('meta', event.target.value)}
              maxLength={140}
              hint="Try “Starring {family} & everyone we love”. Leave blank to hide."
            />
            <TextField
              label="Play button label"
              value={copy.playLabel}
              onChange={(event) => updateCopy('playLabel', event.target.value)}
              maxLength={40}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-[minmax(0,220px)_1fr] sm:items-start">
            <TextField
              label="Seconds per scene"
              type="number"
              inputMode="numeric"
              min={3}
              max={20}
              value={Number.isFinite(copy.sceneDuration) ? copy.sceneDuration : 7}
              onChange={(event) => updateCopy('sceneDuration', Number(event.target.value))}
              hint="Whole seconds, from 3 to 20."
            />
            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/35 px-4 py-3 text-xs leading-relaxed text-muted-foreground sm:mt-6">
              <Clock3 className="size-4 shrink-0 text-primary" aria-hidden />
              <span>
                Current film: <span className="font-semibold text-ink">{activeScenes} live scene{activeScenes === 1 ? '' : 's'}</span>, about{' '}
                <span className="font-semibold text-ink">{Math.max(1, Math.round(runtime))} seconds</span> in total.
              </span>
            </div>
          </div>

          <div className="border-t border-border pt-5">
            <p className="text-sm font-semibold text-ink">Closing card</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              What guests see when the last scene fades. Use {'{name}'} to add their name.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <TextField
                label="Closing eyebrow"
                value={copy.closingEyebrow}
                onChange={(event) => updateCopy('closingEyebrow', event.target.value)}
                maxLength={80}
              />
              <TextField
                label="Closing title"
                value={copy.closingTitle}
                onChange={(event) => updateCopy('closingTitle', event.target.value)}
                maxLength={90}
              />
            </div>
            <TextAreaField
              className="mt-4"
              label="Closing message"
              value={copy.closingBody}
              onChange={(event) => updateCopy('closingBody', event.target.value)}
              rows={3}
              maxLength={400}
            />
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <TextField
                label="Replay label"
                value={copy.replayLabel}
                onChange={(event) => updateCopy('replayLabel', event.target.value)}
                maxLength={40}
              />
              <TextField
                label="Card button label"
                value={copy.cardCta}
                onChange={(event) => updateCopy('cardCta', event.target.value)}
                maxLength={40}
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-border pt-4">
            <button type="submit" className="btn-ink" disabled={savingCopy}>
              {savingCopy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
              {savingCopy ? 'Saving…' : 'Save film wording'}
            </button>
          </div>
        </form>
      </SectionCard>

      <div>
        <div className="mb-4">
          <h2 className="font-serif text-[1.85rem] leading-tight font-medium text-ink">Scenes</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {scenes.length} scene{scenes.length === 1 ? '' : 's'} · {activeScenes} shown in the film. Drag is not required — use the arrows to reorder.
          </p>
        </div>

        {scenes.length === 0 ? (
          <EmptyState
            title="No scenes yet"
            description="Add a photograph and a few lines to begin the memory film."
          >
            <button type="button" className="btn-ink" onClick={() => openEditor({ mode: 'new' })}>
              <Plus className="size-4" aria-hidden />
              Add the first scene
            </button>
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {scenes.map((scene, index) => (
              <li key={scene.id} className="studio-card overflow-hidden p-4 sm:p-5">
                <div className="flex flex-wrap items-start gap-4">
                  <div className="relative h-[5.2rem] w-[8.2rem] shrink-0 overflow-hidden rounded-xl border border-border bg-muted">
                    <Image src={scene.imageUrl} alt="" fill sizes="132px" className="object-cover" />
                    <span className="absolute top-1.5 left-1.5 grid size-6 place-items-center rounded-full bg-forest-950/75 font-serif text-xs text-ivory backdrop-blur-sm">
                      {index + 1}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1 basis-[240px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="eyebrow text-[0.56rem] text-primary">{scene.eyebrow}</span>
                      {!scene.active ? (
                        <span className="rounded-full bg-berry/10 px-2 py-0.5 text-[0.55rem] font-bold tracking-[0.1em] text-berry uppercase">
                          Hidden
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-1 font-serif text-[1.35rem] leading-tight font-medium text-ink">{scene.title}</p>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{scene.caption}</p>
                    <p className="mt-1.5 text-[0.68rem] font-medium text-muted-foreground/80">
                      {[scene.dateLabel, scene.location].filter(Boolean).join(' · ') || 'No date or place'}
                    </p>
                  </div>
                  <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:justify-end">
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => void moveScene(scene.id, 'up')}
                      disabled={index === 0}
                      aria-label={`Move scene ${index + 1} up`}
                      title="Move up"
                    >
                      <ArrowUp className="size-3.5" aria-hidden />
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => void moveScene(scene.id, 'down')}
                      disabled={index === scenes.length - 1}
                      aria-label={`Move scene ${index + 1} down`}
                      title="Move down"
                    >
                      <ArrowDown className="size-3.5" aria-hidden />
                    </button>
                    <button type="button" className="btn-line" onClick={() => openEditor({ mode: 'edit', id: scene.id })}>
                      <Pencil className="size-3.5" aria-hidden />
                      Edit
                    </button>
                    <ConfirmButton onConfirm={() => removeScene(scene.id)} label="Delete" confirmLabel="Confirm delete" />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function SceneEditor({
  scene,
  media,
  onUploaded,
  onCancel,
  onSaved,
}: {
  scene: MemoryScene | null
  media: MediaItem[]
  onUploaded: (item: MediaItem) => void
  onCancel: () => void
  onSaved: () => void
}) {
  const isEditing = Boolean(scene)
  const [eyebrow, setEyebrow] = useState(scene?.eyebrow ?? '')
  const [title, setTitle] = useState(scene?.title ?? '')
  const [caption, setCaption] = useState(scene?.caption ?? '')
  const [dateLabel, setDateLabel] = useState(scene?.dateLabel ?? '')
  const [location, setLocation] = useState(scene?.location ?? '')
  const [imageUrl, setImageUrl] = useState(scene?.imageUrl ?? '/media/film/01-table.webp')
  const [active, setActive] = useState(scene?.active ?? true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    const input = { eyebrow, title, caption, dateLabel, location, imageUrl, active }
    try {
      const result = scene ? await updateSceneAction(scene.id, input) : await createSceneAction(input)
      if (!result.ok) {
        setError(result.error)
        return
      }
      toast.success(result.message ?? 'Scene saved.')
      onSaved()
    } catch {
      setError('We couldn’t save the scene. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={cn('scroll-mt-24')}>
      <SectionCard
        title={isEditing ? 'Edit scene' : 'New scene'}
        description="The photograph fills the screen with a slow cinematic push-in. Keep titles short and captions to a sentence or two."
        actions={
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Close scene editor">
            <X className="size-4" aria-hidden />
          </button>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormError message={error} />

          <ImagePicker value={imageUrl} onChange={setImageUrl} uploads={media} onUploaded={onUploaded} label="Scene photograph" />

          <div className="grid gap-4 sm:grid-cols-[minmax(0,220px)_1fr]">
            <TextField
              label="Scene label"
              value={eyebrow}
              onChange={(event) => setEyebrow(event.target.value)}
              maxLength={60}
              placeholder="The table"
              autoFocus
            />
            <TextField
              label="Title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={120}
              placeholder="Every seat had a story"
            />
          </div>

          <TextAreaField
            label="Caption"
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            rows={3}
            maxLength={700}
            placeholder="A sentence or two that appears over the photograph…"
          />

          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Date label"
              value={dateLabel}
              onChange={(event) => setDateLabel(event.target.value)}
              maxLength={40}
              placeholder="December"
              hint="Optional. Appears beside the scene label."
            />
            <TextField
              label="Place"
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              maxLength={60}
              placeholder="At home"
              hint="Optional. Appears beside the date."
            />
          </div>

          <ToggleField
            checked={active}
            onChange={setActive}
            label="Include in the film"
            description="Turn off to keep this scene saved but out of the running order."
          />

          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <button type="button" className="btn-line" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn-ink" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
              {busy ? 'Saving…' : isEditing ? 'Save scene' : 'Add scene'}
            </button>
          </div>
        </form>
      </SectionCard>
    </div>
  )
}
