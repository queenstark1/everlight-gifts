'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Headphones, Loader2, Music2, Save } from 'lucide-react'
import { toast } from 'sonner'

import { TextField } from '@/components/studio/form-fields'
import { MediaUpload } from '@/components/studio/media-upload'
import { FormError, PageHeader, SectionCard } from '@/components/studio/ui'
import { saveMusicAction } from '@/lib/actions/studio'
import { BUILT_IN_AUDIO, type MediaItem, type SiteSettings } from '@/lib/content'
import { formatFileSize } from '@/lib/format'
import { cn } from '@/lib/utils'

type MusicState = {
  welcomeUrl: string
  welcomeTitle: string
  memoryUrl: string
  memoryTitle: string
}

type TrackOption = { url: string; name: string; note: string }

function prettyName(filename: string) {
  return filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Untitled track'
}

export function MusicManager({
  initial,
  initialMedia,
}: {
  initial: SiteSettings['audio']
  initialMedia: MediaItem[]
}) {
  const router = useRouter()
  const [music, setMusic] = useState<MusicState>(initial)
  const [mediaList, setMediaList] = useState<MediaItem[]>(initialMedia)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const uploads = mediaList.filter((item) => item.kind === 'audio')
  const options: TrackOption[] = [
    ...BUILT_IN_AUDIO.map((track) => ({ url: track.url, name: track.name, note: `${track.note} · Included` })),
    ...uploads.map((item) => ({
      url: item.url,
      name: prettyName(item.originalName),
      note: `${formatFileSize(item.size)} · Your upload`,
    })),
  ]

  function update<K extends keyof MusicState>(key: K, value: MusicState[K]) {
    setMusic((previous) => ({ ...previous, [key]: value }))
    setError(null)
  }

  function handleUploaded(item: MediaItem) {
    setMediaList((previous) => [item, ...previous.filter((existing) => existing.id !== item.id)])
    router.refresh()
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const result = await saveMusicAction(music)
      if (!result.ok) {
        setError(result.error)
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? 'Music saved.')
      router.refresh()
    } catch {
      setError('We couldn’t save the music settings. Please try again.')
      toast.error('We couldn’t save the music settings. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const saveButton = (
    <button type="submit" form="music-form" className="btn-ink" disabled={busy}>
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
      {busy ? 'Saving…' : 'Save music'}
    </button>
  )

  return (
    <form id="music-form" onSubmit={handleSubmit} className="space-y-7">
      <PageHeader
        eyebrow="Music & sound"
        title="Two tracks, two moments"
        description="Track One welcomes guests in and carries them through the quiz. Track Two takes over when the memory film begins and stays softly under the greeting card."
      >
        {saveButton}
      </PageHeader>

      <FormError message={error} />

      <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <Headphones className="size-4 shrink-0 text-primary" aria-hidden />
        <span>
          Visitors always choose when to start the sound: Track One begins when they press the welcome button, and Track Two begins
          when they roll the film. MP3, M4A, WAV and OGG files are supported up to 40 MB.
        </span>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <TrackSlot
          kicker="Track One"
          heading="Welcome music"
          description="Plays after a guest enters their name and continues through the quiz introduction and questions."
          titleValue={music.welcomeTitle}
          urlValue={music.welcomeUrl}
          onTitleChange={(value) => update('welcomeTitle', value)}
          onSelect={(url, title) => {
            setMusic((previous) => ({ ...previous, welcomeUrl: url, welcomeTitle: title }))
            setError(null)
          }}
          options={options}
          onUploaded={(item) => {
            handleUploaded(item)
            setMusic((previous) => ({
              ...previous,
              welcomeUrl: item.url,
              welcomeTitle: prettyName(item.originalName),
            }))
            setError(null)
          }}
        />

        <TrackSlot
          kicker="Track Two"
          heading="Memory film music"
          description="Starts when the visitor presses “Roll the film” and continues under the closing card and greeting card."
          titleValue={music.memoryTitle}
          urlValue={music.memoryUrl}
          onTitleChange={(value) => update('memoryTitle', value)}
          onSelect={(url, title) => {
            setMusic((previous) => ({ ...previous, memoryUrl: url, memoryTitle: title }))
            setError(null)
          }}
          options={options}
          onUploaded={(item) => {
            handleUploaded(item)
            setMusic((previous) => ({
              ...previous,
              memoryUrl: item.url,
              memoryTitle: prettyName(item.originalName),
            }))
            setError(null)
          }}
        />
      </div>

      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/95 px-4 py-3 shadow-[0_18px_40px_-22px_rgba(19,39,31,0.5)] backdrop-blur-md">
        <p className="text-xs font-medium text-muted-foreground">
          Save to switch the music used by the live celebration.
        </p>
        {saveButton}
      </div>
    </form>
  )
}

function TrackSlot({
  kicker,
  heading,
  description,
  titleValue,
  urlValue,
  onTitleChange,
  onSelect,
  options,
  onUploaded,
}: {
  kicker: string
  heading: string
  description: string
  titleValue: string
  urlValue: string
  onTitleChange: (value: string) => void
  onSelect: (url: string, title: string) => void
  options: TrackOption[]
  onUploaded: (item: MediaItem) => void
}) {
  const selectedOption = options.find((option) => option.url === urlValue)

  return (
    <SectionCard
      title={heading}
      description={description}
      actions={
        <span className="rounded-full bg-primary/8 px-2.5 py-1 text-[0.56rem] font-bold tracking-[0.13em] text-primary uppercase">
          {kicker}
        </span>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl border border-border bg-muted/35 p-4">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-card text-primary">
              <Music2 className="size-4.5" strokeWidth={1.7} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-serif text-[1.45rem] leading-tight font-medium text-ink">
                {titleValue || 'Untitled track'}
              </p>
              <p className="mt-0.5 truncate text-[0.68rem] text-muted-foreground" title={urlValue}>
                {selectedOption?.note ?? urlValue}
              </p>
            </div>
          </div>
          <audio
            key={urlValue}
            controls
            preload="metadata"
            src={urlValue}
            className="mt-3 h-10 w-full rounded-lg"
            aria-label={`Preview ${titleValue || 'selected track'}`}
          />
        </div>

        <TextField
          label="Displayed track title"
          value={titleValue}
          onChange={(event) => onTitleChange(event.target.value)}
          maxLength={80}
          hint="Shown in the film controls, closing card and studio."
        />

        <fieldset>
          <legend className="field-label">Choose from the music library</legend>
          <div className="space-y-2">
            {options.map((option) => {
              const selected = option.url === urlValue
              return (
                <button
                  key={option.url}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onSelect(option.url, option.name)}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors',
                    selected ? 'border-primary/45 bg-primary/6' : 'border-border bg-card hover:bg-muted/50',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-7 shrink-0 place-items-center rounded-full border',
                      selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground',
                    )}
                  >
                    {selected ? <Check className="size-3.5" strokeWidth={2.4} aria-hidden /> : <Music2 className="size-3.5" aria-hidden />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-ink">{option.name}</span>
                    <span className="mt-0.5 block truncate text-[0.68rem] text-muted-foreground">{option.note}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>

        <div>
          <p className="field-label">Or upload a new track</p>
          <MediaUpload
            accept="audio"
            compact
            label="Upload an audio file"
            onUploaded={onUploaded}
          />
        </div>
      </div>
    </SectionCard>
  )
}
