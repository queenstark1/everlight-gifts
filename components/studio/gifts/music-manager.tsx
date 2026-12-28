'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Music2, Upload } from 'lucide-react'
import { toast } from 'sonner'

import type { AdminMediaItem, AdminMusicItem } from '@/components/studio/gifts/types'
import { TextField } from '@/components/studio/form-fields'
import { saveExperienceMusicAction, uploadExperienceMediaAction } from '@/lib/actions/gifts'
import { BUILT_IN_AUDIO, MUSIC_TYPE_LABELS, type MusicTransition, type MusicType } from '@/lib/gift-content'
import { cn } from '@/lib/utils'

const TYPES: MusicType[] = ['welcome', 'memory', 'background']

function emptyTrack(type: MusicType): AdminMusicItem {
  return { type, url: '', title: '', volume: 0.8, startAt: 0, fadeIn: 1.2, fadeOut: 1, transition: 'crossfade' }
}

function initialTracks(initial: AdminMusicItem[]): Record<MusicType, AdminMusicItem> {
  const map: Record<MusicType, AdminMusicItem> = {
    welcome: emptyTrack('welcome'),
    memory: emptyTrack('memory'),
    background: emptyTrack('background'),
  }
  for (const track of initial) {
    if (track.url) map[track.type] = { ...map[track.type], ...track }
  }
  return map
}

export function GiftMusicManager({
  experienceId,
  initialMusic,
  initialAudio,
}: {
  experienceId: string
  initialMusic: AdminMusicItem[]
  initialAudio: AdminMediaItem[]
}) {
  const router = useRouter()
  const [tracks, setTracks] = useState<Record<MusicType, AdminMusicItem>>(() => initialTracks(initialMusic))
  const [audio, setAudio] = useState<AdminMediaItem[]>(initialAudio)
  const [uploading, setUploading] = useState<MusicType | null>(null)
  const [saving, setSaving] = useState(false)
  const inputs = useRef<Partial<Record<MusicType, HTMLInputElement | null>>>({})

  function patch(type: MusicType, update: Partial<AdminMusicItem>) {
    setTracks((current) => ({ ...current, [type]: { ...current[type], ...update } }))
  }

  function chooseTrack(type: MusicType, url: string) {
    if (!url) {
      patch(type, { url: '', title: '' })
      return
    }
    const builtin = BUILT_IN_AUDIO.find((item) => item.url === url)
    if (builtin) {
      patch(type, { url, title: builtin.name })
      return
    }
    const uploaded = audio.find((item) => item.url === url)
    patch(type, { url, title: uploaded ? uploaded.caption || uploaded.originalName.replace(/\.[a-z0-9]+$/i, '') : '' })
  }

  async function handleUpload(type: MusicType, file: File | null | undefined) {
    if (!file || uploading) return
    if (file.size > 40 * 1024 * 1024) {
      toast.error('That track is over 40 MB. Try exporting it at a lower bitrate.')
      return
    }
    setUploading(type)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('kind', 'audio')
      const result = await uploadExperienceMediaAction(experienceId, formData)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      const item = result.data?.item as AdminMediaItem | undefined
      if (item) {
        setAudio((current) => [...current, item])
        patch(type, { url: item.url, title: item.caption || item.originalName.replace(/\.[a-z0-9]+$/i, '') })
        toast.success(result.message ?? 'Track uploaded and assigned.')
        router.refresh()
      }
    } catch {
      toast.error('The track could not be uploaded. Please try again.')
    } finally {
      setUploading(null)
      if (inputs.current[type]) inputs.current[type]!.value = ''
    }
  }

  async function save() {
    if (saving) return
    setSaving(true)
    try {
      const rows = TYPES.map((type) => tracks[type])
      const result = await saveExperienceMusicAction(experienceId, rows)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? 'Music settings saved.')
      router.refresh()
    } catch {
      toast.error('The music settings could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
          Every gift has its own soundtrack: welcome music plays when the gift is opened, memory film music plays during the film, and background music carries the rest of the journey. Tracks uploaded here live only in this gift’s media library and never affect another recipient.
        </p>
        <button type="button" className="btn-ink" onClick={() => void save()} disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Music2 className="size-4" aria-hidden />}
          {saving ? 'Saving…' : 'Save music settings'}
        </button>
      </div>

      <div className="grid gap-4">
        {TYPES.map((type) => {
          const track = tracks[type]
          const meta = MUSIC_TYPE_LABELS[type]
          const selectedAudio = audio.filter((item) => item.kind === 'audio')
          return (
            <section key={type} className="studio-card p-4 sm:p-5" aria-label={meta.label}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-border bg-muted/50 text-primary">
                    <Music2 className="size-4.5" aria-hidden />
                  </span>
                  <div>
                    <h3 className="font-serif text-[1.4rem] leading-tight font-medium text-ink">{meta.label}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{meta.description}</p>
                  </div>
                </div>
                {track.url ? (
                  <span className="rounded-full bg-primary/8 px-2.5 py-1 text-[0.58rem] font-bold tracking-[0.1em] text-primary uppercase">Assigned</span>
                ) : (
                  <span className="rounded-full bg-muted px-2.5 py-1 text-[0.58rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">Silent</span>
                )}
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto]">
                <div>
                  <label htmlFor={`music-track-${type}`} className="field-label">
                    Music track
                  </label>
                  <select id={`music-track-${type}`} className="field" value={track.url} onChange={(event) => chooseTrack(type, event.target.value)}>
                    <option value="">No music</option>
                    <optgroup label="Included songs">
                      {BUILT_IN_AUDIO.map((item) => (
                        <option key={item.url} value={item.url}>
                          {item.name} — {item.note}
                        </option>
                      ))}
                    </optgroup>
                    {selectedAudio.length > 0 ? (
                      <optgroup label="Uploaded to this gift">
                        {selectedAudio.map((item) => (
                          <option key={item.id} value={item.url}>
                            {item.caption || item.originalName}
                          </option>
                        ))}
                      </optgroup>
                    ) : null}
                  </select>
                </div>
                <div>
                  <span className="field-label">Upload a track</span>
                  <label
                    className={cn(
                      'inline-flex min-h-[2.6rem] cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border bg-muted/35 px-3.5 text-xs font-semibold text-ink transition-colors hover:border-ring/70 hover:bg-muted/60',
                      uploading === type && 'pointer-events-none opacity-70',
                    )}
                  >
                    <input
                      ref={(node) => {
                        inputs.current[type] = node
                      }}
                      type="file"
                      accept="audio/mpeg,audio/mp4,audio/wav,audio/ogg,.mp3,.m4a,.wav,.ogg"
                      className="sr-only"
                      disabled={uploading !== null}
                      onChange={(event) => void handleUpload(type, event.target.files?.[0])}
                    />
                    {uploading === type ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
                    {uploading === type ? 'Uploading…' : 'Choose audio'}
                  </label>
                </div>
              </div>

              {track.url ? (
                <>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    <TextField
                      label="Song title"
                      value={track.title}
                      maxLength={120}
                      onChange={(event) => patch(type, { title: event.target.value })}
                      placeholder="The name visitors will see"
                    />
                    <div>
                      <label htmlFor={`music-transition-${type}`} className="field-label">
                        Transition from other music
                      </label>
                      <select
                        id={`music-transition-${type}`}
                        className="field"
                        value={track.transition}
                        onChange={(event) => patch(type, { transition: event.target.value as MusicTransition })}
                      >
                        <option value="crossfade">Crossfade — gently fade the old track out</option>
                        <option value="cut">Cut — switch immediately</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label htmlFor={`music-volume-${type}`} className="field-label">
                        Playback volume · {Math.round(track.volume * 100)}%
                      </label>
                      <input
                        id={`music-volume-${type}`}
                        type="range"
                        min={0}
                        max={1}
                        step={0.05}
                        value={track.volume}
                        onChange={(event) => patch(type, { volume: Number(event.target.value) })}
                        className="mt-2.5 h-1.5 w-full cursor-pointer accent-[var(--primary)]"
                      />
                    </div>
                    <TextField
                      label="Start at (seconds)"
                      hint="Skip an intro — 0 starts at the beginning."
                      type="number"
                      min={0}
                      max={600}
                      step={1}
                      value={String(track.startAt)}
                      onChange={(event) => patch(type, { startAt: Math.max(0, Number(event.target.value) || 0) })}
                    />
                    <TextField
                      label="Fade in (seconds)"
                      hint="0 starts at full volume."
                      type="number"
                      min={0}
                      max={10}
                      step={0.2}
                      value={String(track.fadeIn)}
                      onChange={(event) => patch(type, { fadeIn: Math.max(0, Number(event.target.value) || 0) })}
                    />
                    <TextField
                      label="Fade out (seconds)"
                      hint="Used when switching away from this track."
                      type="number"
                      min={0}
                      max={10}
                      step={0.2}
                      value={String(track.fadeOut)}
                      onChange={(event) => patch(type, { fadeOut: Math.max(0, Number(event.target.value) || 0) })}
                    />
                  </div>

                  <div className="mt-4 rounded-xl border border-border bg-muted/30 p-3">
                    <p className="mb-2 text-[0.6rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">Preview</p>
                    <audio key={track.url} src={track.url} controls preload="none" className="w-full" />
                  </div>
                </>
              ) : (
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  Choose an included song, pick a track uploaded to this gift, or upload a new one. Volume, start point and fades can be set once a track is assigned.
                </p>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
