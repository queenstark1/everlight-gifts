'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Image as ImageIcon, Loader2, Palette, Save, Star } from 'lucide-react'
import { toast } from 'sonner'

import type { AdminMediaItem } from '@/components/studio/gifts/types'
import { saveExperienceThemeAction, setExperienceCoverAction } from '@/lib/actions/gifts'
import {
  ANIMATION_OPTIONS,
  DECORATION_OPTIONS,
  LAYOUT_OPTIONS,
  THEME_PRESETS,
  TRANSITION_OPTIONS,
  TYPOGRAPHY_OPTIONS,
  presetTheme,
  sanitizeTheme,
  themeCssVars,
  type GiftTheme,
} from '@/lib/gift-content'
import { cn } from '@/lib/utils'

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (next: string) => void
}) {
  return (
    <div>
      <p className="field-label">{label}</p>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000'}
          onChange={(event) => onChange(event.target.value)}
          aria-label={`${label} colour picker`}
          className="size-10 shrink-0 cursor-pointer rounded-lg border border-border bg-card p-1"
        />
        <label htmlFor={`color-${label.replace(/\s+/g, '-').toLowerCase()}`} className="sr-only">
          {label} hex value
        </label>
        <input
          id={`color-${label.replace(/\s+/g, '-').toLowerCase()}`}
          type="text"
          value={value}
          maxLength={7}
          spellCheck={false}
          onChange={(event) => {
            const next = event.target.value.startsWith('#') ? event.target.value : `#${event.target.value}`
            onChange(next)
          }}
          className="field font-mono text-xs"
        />
      </div>
    </div>
  )
}

export function DesignEditor({
  experienceId,
  initialTheme,
  initialMedia,
  previewName,
  previewTitle,
  previewSender,
}: {
  experienceId: string
  initialTheme: GiftTheme
  initialMedia: AdminMediaItem[]
  previewName: string
  previewTitle: string
  previewSender: string
}) {
  const router = useRouter()
  const [theme, setTheme] = useState<GiftTheme>(() => sanitizeTheme(initialTheme))
  const [media, setMedia] = useState<AdminMediaItem[]>(initialMedia)
  const [saving, setSaving] = useState(false)
  const [coverSaving, setCoverSaving] = useState<string | null>(null)

  const images = media.filter((item) => item.kind === 'image')
  const cover = images.find((item) => item.isCover)
  const previewStyle = themeCssVars(theme) as React.CSSProperties

  function patch(update: Partial<GiftTheme>) {
    setTheme((current) => ({ ...current, ...update }))
  }

  function customize(update: Partial<GiftTheme>) {
    setTheme((current) => ({ ...current, ...update, preset: 'custom' }))
  }

  async function save() {
    if (saving) return
    setSaving(true)
    try {
      const result = await saveExperienceThemeAction(experienceId, theme)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      if (result.data?.theme) setTheme(sanitizeTheme(result.data.theme))
      toast.success(result.message ?? 'Design saved.')
      router.refresh()
    } catch {
      toast.error('The design could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  async function chooseCover(mediaId: string | null) {
    setCoverSaving(mediaId ?? 'none')
    const previous = media
    setMedia(media.map((item) => ({ ...item, isCover: mediaId !== null && item.id === mediaId })))
    try {
      const result = await setExperienceCoverAction(experienceId, mediaId)
      if (!result.ok) {
        setMedia(previous)
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? 'Cover photo updated.')
      router.refresh()
    } catch {
      setMedia(previous)
      toast.error('The cover photo could not be updated.')
    } finally {
      setCoverSaving(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
          Pick a starting theme, then fine-tune colours, typography, motion and decoration. The preview on the right updates instantly; nothing changes for visitors until you press <strong>Save design</strong>.
        </p>
        <button type="button" className="btn-ink" onClick={() => void save()} disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
          {saving ? 'Saving…' : 'Save design'}
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-12">
        <div className="space-y-6 xl:col-span-7">
          <section aria-labelledby="theme-presets-heading">
            <h3 id="theme-presets-heading" className="font-serif text-[1.4rem] leading-tight font-medium text-ink">
              Theme presets
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">Seven moods, each with its own palette, motion and decoration. Choose one and customise it below.</p>
            <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {THEME_PRESETS.map((preset) => {
                const active = theme.preset === preset.id
                return (
                  <li key={preset.id}>
                    <button
                      type="button"
                      onClick={() => setTheme(presetTheme(preset.id))}
                      aria-pressed={active}
                      className={cn(
                        'flex h-full w-full items-start gap-3 rounded-xl border p-3 text-left transition-all',
                        active ? 'border-primary bg-primary/5 shadow-[0_14px_30px_-24px_rgba(16,48,39,0.6)]' : 'border-border bg-card hover:border-primary/40',
                      )}
                    >
                      <span className="relative grid size-12 shrink-0 grid-cols-2 gap-0.5 overflow-hidden rounded-lg border border-black/10" style={{ background: preset.theme.background }} aria-hidden>
                        <span className="col-span-2 row-span-1" />
                        <span className="m-0.5 self-end rounded-sm" style={{ background: preset.theme.primary, height: 14 }} />
                        <span className="m-0.5 self-end rounded-sm" style={{ background: preset.theme.secondary, height: 14 }} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5 text-sm font-semibold text-ink">
                          {preset.name}
                          {active ? <Check className="size-3.5 text-primary" strokeWidth={2.4} aria-hidden /> : null}
                        </span>
                        <span className="mt-0.5 block text-[0.72rem] leading-relaxed text-muted-foreground">{preset.description}</span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="studio-card p-4 sm:p-5" aria-labelledby="theme-colours-heading">
            <h3 id="theme-colours-heading" className="flex items-center gap-2 font-serif text-[1.4rem] leading-tight font-medium text-ink">
              <Palette className="size-4 text-primary" aria-hidden />
              Colours
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Primary drives buttons and highlights, secondary is the supporting accent, background and text set the base contrast. Text colour should stay clearly readable on the background.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <ColorField label="Primary colour" value={theme.primary} onChange={(primary) => customize({ primary })} />
              <ColorField label="Secondary colour" value={theme.secondary} onChange={(secondary) => customize({ secondary })} />
              <ColorField label="Background" value={theme.background} onChange={(background) => customize({ background })} />
              <ColorField label="Text colour" value={theme.ink} onChange={(ink) => customize({ ink })} />
            </div>
            <p className="mt-3 rounded-lg bg-muted/50 px-3 py-2 text-[0.7rem] leading-relaxed text-muted-foreground">
              Changing a colour switches this gift to a custom palette built on the selected preset. Letter paper keeps its own warm stationery colours for readability.
            </p>
          </section>

          <section className="studio-card p-4 sm:p-5" aria-labelledby="theme-motion-heading">
            <h3 id="theme-motion-heading" className="font-serif text-[1.4rem] leading-tight font-medium text-ink">
              Typography &amp; motion
            </h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {(
                [
                  { id: 'design-typography', label: 'Typography', value: theme.typography, options: TYPOGRAPHY_OPTIONS, set: (value: string) => patch({ typography: value as GiftTheme['typography'] }) },
                  { id: 'design-animation', label: 'Animation style', value: theme.animation, options: ANIMATION_OPTIONS, set: (value: string) => patch({ animation: value as GiftTheme['animation'] }) },
                  { id: 'design-transition', label: 'Transition effect', value: theme.transition, options: TRANSITION_OPTIONS, set: (value: string) => patch({ transition: value as GiftTheme['transition'] }) },
                  { id: 'design-decoration', label: 'Decorative element', value: theme.decoration, options: DECORATION_OPTIONS, set: (value: string) => patch({ decoration: value as GiftTheme['decoration'] }) },
                  { id: 'design-layout', label: 'Page layout', value: theme.layout, options: LAYOUT_OPTIONS, set: (value: string) => patch({ layout: value as GiftTheme['layout'] }) },
                ] as const
              ).map((field) => (
                <div key={field.id}>
                  <label htmlFor={field.id} className="field-label">
                    {field.label}
                  </label>
                  <select id={field.id} className="field" value={field.value} onChange={(event) => field.set(event.target.value)}>
                    {field.options.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </section>

          <section className="studio-card p-4 sm:p-5" aria-labelledby="theme-cover-heading">
            <h3 id="theme-cover-heading" className="flex items-center gap-2 font-serif text-[1.4rem] leading-tight font-medium text-ink">
              <ImageIcon className="size-4 text-primary" aria-hidden />
              Cover photograph
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Shown behind the recipient’s name on the cover screen. Choose a photo uploaded to this gift, or use the theme’s own gradient.
            </p>
            {images.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-5 text-center text-xs text-muted-foreground">
                No photos uploaded to this gift yet. Add some in the Media tab, then pick a cover here.
              </p>
            ) : (
              <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                <li>
                  <button
                    type="button"
                    onClick={() => void chooseCover(null)}
                    disabled={coverSaving !== null}
                    aria-pressed={!cover}
                    className={cn(
                      'flex aspect-[4/3] w-full flex-col items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition-colors',
                      !cover ? 'border-primary bg-primary/5 text-primary' : 'border-dashed border-border bg-muted/30 text-muted-foreground hover:text-ink',
                    )}
                  >
                    <Palette className="size-4" aria-hidden />
                    Theme gradient
                    {!cover ? <span className="text-[0.58rem] tracking-[0.1em] uppercase">In use</span> : null}
                  </button>
                </li>
                {images.map((item) => {
                  const active = item.isCover
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => void chooseCover(item.id)}
                        disabled={coverSaving !== null}
                        aria-pressed={active}
                        className={cn(
                          'group relative block aspect-[4/3] w-full overflow-hidden rounded-xl border-2 transition-all',
                          active ? 'border-primary' : 'border-transparent hover:border-primary/40',
                        )}
                      >
                        <img src={item.url} alt={item.caption || item.originalName} className="h-full w-full object-cover" loading="lazy" />
                        {active ? (
                          <span className="absolute top-1.5 right-1.5 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[0.55rem] font-bold tracking-[0.1em] text-primary-foreground uppercase">
                            <Star className="size-2.5" aria-hidden />
                            Cover
                          </span>
                        ) : null}
                        {coverSaving === item.id ? (
                          <span className="absolute inset-0 grid place-items-center bg-black/40 text-white">
                            <Loader2 className="size-5 animate-spin" aria-hidden />
                          </span>
                        ) : null}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="xl:col-span-5">
          <div className="xl:sticky xl:top-6">
            <p className="eyebrow mb-2 text-[0.58rem] text-muted-foreground">Live preview</p>
            <div
              className="relative overflow-hidden rounded-[1.4rem] border border-border shadow-[0_30px_70px_-40px_rgba(19,39,31,0.55)]"
              style={{ ...previewStyle, background: 'var(--g-bg)', color: 'var(--g-ink)', fontFamily: 'var(--g-font-body)' }}
              data-animation={theme.animation}
            >
              {cover ? <img src={cover.url} alt="" className="absolute inset-0 h-full w-full object-cover" /> : null}
              {cover ? <div aria-hidden className="absolute inset-0" style={{ background: 'color-mix(in srgb, var(--g-bg) 82%, transparent)' }} /> : null}
              {!cover ? <div aria-hidden className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 25% 20%, var(--g-accent-soft), transparent 62%)' }} /> : null}
              <div className="relative p-5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <span className="gift-eyebrow flex items-center gap-2 text-[0.5rem] opacity-70">
                    <span className="grid size-5 place-items-center rounded-full" style={{ background: 'var(--g-accent)', color: 'var(--g-on-accent)' }}>
                      <span className="gift-display text-[0.68rem] leading-none font-semibold">{previewName.trim().charAt(0).toUpperCase() || 'G'}</span>
                    </span>
                    From {previewSender}
                  </span>
                  <span className="gift-eyebrow hidden items-center gap-2 rounded-full border px-2.5 py-1 text-[0.46rem] opacity-70 sm:inline-flex" style={{ borderColor: 'var(--g-line)' }}>
                    {theme.decoration === 'none' ? 'No decoration' : `${theme.decoration} ambience`}
                  </span>
                </div>
                <p className="gift-eyebrow mt-8 text-[0.5rem]" style={{ color: 'var(--g-accent)' }}>
                  A gift, made just for you
                </p>
                <p className="gift-display mt-2 text-[1.9rem] leading-[0.98] font-medium text-balance sm:text-[2.2rem]">{previewTitle}</p>
                <p className="mt-3 text-[0.78rem] leading-relaxed opacity-75">
                  {previewName}, I made this little corner of the internet just for you. Open it slowly and know how much you are loved.
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  <span className="gift-btn pointer-events-none min-h-9 px-4 py-2 text-[0.56rem]">Open your gift</span>
                  <span className="gift-btn-ghost pointer-events-none min-h-9 px-4 py-2 text-[0.56rem]">Play music</span>
                </div>
                <div className="gift-paper mt-6 rounded-2xl px-4 py-3.5 shadow-lg">
                  <p className="gift-eyebrow text-[0.46rem] opacity-70">A letter for you</p>
                  <p className="gift-display mt-1.5 text-[1.15rem] leading-snug font-medium">Dear {previewName},</p>
                  <p className="mt-1.5 text-[0.76rem] leading-relaxed opacity-85">
                    Thank you for the way you make ordinary days feel lighter. This is a small letter on warm stationery.
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between gap-2">
                  <span className="gift-eyebrow text-[0.46rem] opacity-55">
                    {theme.typography === 'classic' ? 'Classic' : theme.typography === 'editorial' ? 'Editorial' : 'Modern'} type · {theme.transition} · {theme.layout}
                  </span>
                  <span className="h-px flex-1" style={{ background: 'var(--g-line)' }} aria-hidden />
                </div>
              </div>
            </div>
            <p className="mt-3 text-[0.7rem] leading-relaxed text-muted-foreground">
              A quick impression of the cover, buttons, letter paper and type — open the full preview to see the whole journey, film and motion.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
