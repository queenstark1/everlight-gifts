'use client'

import { useId } from 'react'

import type { AdminMediaItem } from '@/components/studio/gifts/types'
import { TextAreaField, TextField } from '@/components/studio/form-fields'
import {
  BACKGROUND_OPTIONS,
  FILM_LAYOUT_OPTIONS,
  SECTION_ANIMATION_OPTIONS,
  SECTION_DEFS,
  TRANSITION_OPTIONS,
  asString,
  type SectionConfig,
  type SectionContent,
  type SectionType,
} from '@/lib/gift-content'
import { cn } from '@/lib/utils'

function SelectField({
  label,
  hint,
  value,
  options,
  onChange,
  className,
}: {
  label: string
  hint?: string
  value: string
  options: { value: string; label: string }[]
  onChange: (next: string) => void
  className?: string
}) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <select id={id} className="field" value={value} onChange={(event) => onChange(event.target.value)}>
        {!options.some((option) => option.value === value) ? <option value={value}>{value || '—'}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  )
}

/** Generic field renderer driven by SECTION_DEFS[type].fields. */
export function SectionFields({
  type,
  content,
  onChange,
}: {
  type: SectionType
  content: SectionContent
  onChange: (next: SectionContent) => void
}) {
  const def = SECTION_DEFS[type]
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {def.fields.map((field) => {
        const value = asString(content[field.key])
        const set = (next: string) => onChange({ ...content, [field.key]: next })
        if (field.kind === 'textarea') {
          return (
            <TextAreaField
              key={field.key}
              label={field.label}
              hint={field.hint}
              value={value}
              onChange={(event) => set(event.target.value)}
              maxLength={field.max}
              rows={field.max && field.max > 1000 ? 8 : 4}
              className="sm:col-span-2"
            />
          )
        }
        if (field.kind === 'select' && field.options) {
          return <SelectField key={field.key} label={field.label} hint={field.hint} value={value} options={field.options} onChange={set} />
        }
        if (field.kind === 'datetime') {
          return (
            <TextField
              key={field.key}
              label={field.label}
              hint={field.hint ?? 'Visitors see a live countdown to this moment.'}
              type="datetime-local"
              value={value}
              onChange={(event) => set(event.target.value)}
            />
          )
        }
        return (
          <TextField
            key={field.key}
            label={field.label}
            hint={field.hint}
            placeholder={field.placeholder}
            value={value}
            maxLength={field.max}
            onChange={(event) => set(event.target.value)}
          />
        )
      })}
    </div>
  )
}

function MediaPicker({
  label,
  hint,
  media,
  selected,
  onChange,
  maxSelected,
}: {
  label: string
  hint: string
  media: AdminMediaItem[]
  selected: string[] | null | undefined
  onChange: (next: string[] | null) => void
  maxSelected?: number
}) {
  const useAll = !maxSelected && !Array.isArray(selected)
  const chosen = Array.isArray(selected)
    ? selected.slice(0, maxSelected ?? undefined)
    : media.slice(0, maxSelected ?? media.length).map((item) => item.id)

  return (
    <div>
      <p className="field-label">{label}</p>
      <p className="field-hint mt-0 mb-2.5">{hint}</p>
      {maxSelected ? (
        <p className="mb-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          Choose up to {maxSelected} photos for this gallery. {chosen.length} selected.
        </p>
      ) : (
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-muted/40 px-3.5 py-3">
          <input
            type="checkbox"
            checked={useAll}
            onChange={(event) => onChange(event.target.checked ? null : media.map((item) => item.id))}
            className="mt-0.5 size-4 accent-[var(--primary)]"
          />
          <span>
            <span className="block text-sm font-semibold text-ink">Use every {media.length === 0 ? 'file' : 'one'} added to this experience</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">New uploads appear here automatically.</span>
          </span>
        </label>
      )}
      {!useAll ? (
        media.length === 0 ? (
          <p className="mt-2.5 rounded-xl border border-dashed border-border px-4 py-4 text-xs text-muted-foreground">Nothing uploaded yet — add media in the Media tab first.</p>
        ) : (
          <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
            {media.map((item) => {
              const checked = chosen.includes(item.id)
              return (
                <li key={item.id}>
                  <label className={cn('flex cursor-pointer items-center gap-3 rounded-xl border px-2.5 py-2 transition-colors', checked ? 'border-primary/50 bg-primary/5' : 'border-border bg-card')}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => {
                        if (event.target.checked) {
                          if (maxSelected && chosen.length >= maxSelected) return
                          onChange([...chosen, item.id])
                        } else {
                          onChange(chosen.filter((id) => id !== item.id))
                        }
                      }}
                      className="size-4 shrink-0 accent-[var(--primary)]"
                    />
                    <img src={item.url} alt="" className="size-10 shrink-0 rounded-lg object-cover" loading="lazy" />
                    <span className="min-w-0 flex-1 truncate text-xs font-medium text-ink">{item.caption || item.originalName}</span>
                  </label>
                </li>
              )
            })}
          </ul>
        )
      ) : null}
    </div>
  )
}

/** Background, animation and the type-specific presentation options for a section. */
export function SectionSettingsFields({
  type,
  config,
  onChange,
  media,
}: {
  type: SectionType
  config: SectionConfig
  onChange: (next: SectionConfig) => void
  media: AdminMediaItem[]
}) {
  const background = config.background ?? 'base'
  const animation = config.animation ?? 'rise'

  return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Section background"
          value={background}
          options={BACKGROUND_OPTIONS}
          onChange={(value) => onChange({ ...config, background: value as SectionConfig['background'] })}
        />
        <SelectField
          label="Entrance animation"
          value={animation}
          options={SECTION_ANIMATION_OPTIONS}
          onChange={(value) => onChange({ ...config, animation: value as SectionConfig['animation'] })}
        />
      </div>

      {type === 'gallery' ? (
        <div className="space-y-4">
          <SelectField
            label="Gallery layout"
            value={config.layout ?? 'grid'}
            options={[
              { value: 'grid', label: 'Grid — tidy cards with captions' },
              { value: 'mosaic', label: 'Mosaic — mixed heights like a scrapbook' },
              { value: 'film', label: 'Film strip — swipeable gallery' },
            ]}
            onChange={(value) => onChange({ ...config, layout: value })}
          />
          <MediaPicker
            label="Photographs in this gallery"
            hint="Choose whether this gallery shows every photo in the experience or only a selection."
            media={media.filter((item) => item.kind === 'image')}
            selected={config.mediaIds}
            onChange={(mediaIds) => onChange({ ...config, mediaIds })}
            maxSelected={2}
          />
        </div>
      ) : null}

      {type === 'videos' ? (
        <div className="space-y-4">
          <SelectField
            label="Video layout"
            value={config.layout ?? 'feature'}
            options={[
              { value: 'feature', label: 'Feature — first video large, others below' },
              { value: 'grid', label: 'Grid — equal cards' },
            ]}
            onChange={(value) => onChange({ ...config, layout: value })}
          />
          <MediaPicker
            label="Videos in this gallery"
            hint="Choose whether this gallery shows every video in the experience or only a selection."
            media={media.filter((item) => item.kind === 'video')}
            selected={config.mediaIds}
            onChange={(mediaIds) => onChange({ ...config, mediaIds })}
          />
        </div>
      ) : null}

      {type === 'film' ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField
              label="Default scene layout"
              hint="Used for scenes without their own layout, and for the automatic film built from photos."
              value={config.layout ?? 'full'}
              options={FILM_LAYOUT_OPTIONS.filter((option) => ['full', 'polaroid', 'strip', 'collage', 'split'].includes(option.value))}
              onChange={(value) => onChange({ ...config, layout: value })}
            />
            <SelectField
              label="Scene transition"
              value={config.transition ?? 'fade'}
              options={TRANSITION_OPTIONS}
              onChange={(value) => onChange({ ...config, transition: value as SectionConfig['transition'] })}
            />
            <TextField
              label="Seconds per scene"
              type="number"
              min={3}
              max={20}
              value={String(config.sceneDuration ?? 6)}
              onChange={(event) => onChange({ ...config, sceneDuration: Number(event.target.value) })}
            />
          </div>
          <p className="field-hint">
            Film scenes are created and arranged in the <strong>Film</strong> tab, or right inside this section below.
          </p>
        </div>
      ) : null}

      {type === 'wishes' ? (
        <p className="field-hint">Messages left by visitors wait for your approval in the Analytics tab before appearing on the wall.</p>
      ) : null}
    </div>
  )
}
