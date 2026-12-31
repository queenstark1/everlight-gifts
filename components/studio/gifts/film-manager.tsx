'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Clapperboard, Loader2, Plus, Save } from 'lucide-react'
import { toast } from 'sonner'

import { SectionFields, SectionSettingsFields } from '@/components/studio/gifts/section-fields'
import { FilmScenesEditor } from '@/components/studio/gifts/sections-editor'
import type { AdminMediaItem, AdminSectionItem } from '@/components/studio/gifts/types'
import { EmptyState, SectionCard } from '@/components/studio/ui'
import { createExperienceSectionAction, updateExperienceSectionAction, uploadExperienceMediaAction } from '@/lib/actions/gifts'
import { filmScenesOf, type SectionConfig, type SectionContent } from '@/lib/gift-content'

export function FilmManager({
  experienceId,
  sections,
  media,
}: {
  experienceId: string
  sections: AdminSectionItem[]
  media: AdminMediaItem[]
}) {
  const router = useRouter()
  const existing = sections.find((section) => section.type === 'film') ?? null
  const [filmSection, setFilmSection] = useState<AdminSectionItem | null>(existing)
  const [title, setTitle] = useState(existing?.title ?? 'Memory film')
  const [content, setContent] = useState<SectionContent>(() =>
    existing ? (JSON.parse(JSON.stringify(existing.content)) as SectionContent) : {},
  )
  const [config, setConfig] = useState<SectionConfig>(() =>
    existing ? (JSON.parse(JSON.stringify(existing.config)) as SectionConfig) : {},
  )
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [creating, setCreating] = useState(false)
  const [filmMedia, setFilmMedia] = useState<AdminMediaItem[]>(media)

  async function uploadFilmMedia(file: File): Promise<AdminMediaItem | null> {
    const kind = file.type.startsWith('video/') ? 'video' : 'image'
    if (kind === 'image') {
      const photoScenes = filmScenesOf(content).filter((scene) => scene.mediaKind === 'image' && Boolean(scene.mediaUrl)).length
      if (photoScenes >= 8) {
        toast.error('The film is limited to 8 photo scenes.')
        return null
      }
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('kind', kind)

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
      setFilmMedia((previous) => [...previous, item])
      toast.success(`${item.originalName} uploaded.`)
      router.refresh()
      return item
    } catch {
      toast.error('The upload failed. Please try again.')
      return null
    }
  }

  async function addFilmSection() {
    if (creating) return
    setCreating(true)
    try {
      const result = await createExperienceSectionAction(experienceId, 'film')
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
        setFilmSection(section)
        setTitle(section.title)
        setContent(JSON.parse(JSON.stringify(section.content)) as SectionContent)
        setConfig(JSON.parse(JSON.stringify(section.config)) as SectionConfig)
        setDirty(false)
        toast.success('Memory film section added.')
        router.refresh()
      }
    } catch {
      toast.error('The film section could not be added.')
    } finally {
      setCreating(false)
    }
  }

  async function save() {
    if (!filmSection || saving) return
    setSaving(true)
    try {
      const result = await updateExperienceSectionAction(experienceId, filmSection.id, { title, content, config })
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setDirty(false)
      toast.success('Film saved.')
      router.refresh()
    } catch {
      toast.error('The film could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  if (!filmSection) {
    return (
      <EmptyState
        icon={<Clapperboard className="size-5" aria-hidden />}
        title="This gift has no memory film yet"
        description="Add a cinematic film section to choose scenes, layouts, transitions and the closing card. Once added, you can move it anywhere in the gift from the Sections tab."
      >
        <button type="button" className="btn-ink" onClick={() => void addFilmSection()} disabled={creating}>
          {creating ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Plus className="size-4" aria-hidden />}
          {creating ? 'Adding…' : 'Add memory film section'}
        </button>
      </EmptyState>
    )
  }

  const scenes = filmScenesOf(content)
  const images = filmMedia.filter((item) => item.kind === 'image')

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-2xl">
          <p className="text-xs leading-relaxed text-muted-foreground">
            This recipient’s film is built only from their own photographs, videos and quotations. Choose scenes below, or leave them empty and the film will play automatically from the {images.length} photo{images.length === 1 ? '' : 's'} in this gift.
            {filmSection.active ? '' : ' The film section is currently hidden — show it from the Sections tab.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span role="status" className="text-xs text-muted-foreground">
            {dirty ? 'Unsaved changes' : 'All changes saved'}
          </span>
          <button type="button" className="btn-ink" onClick={() => void save()} disabled={!dirty || saving}>
            {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
            {saving ? 'Saving…' : 'Save film'}
          </button>
        </div>
      </div>

      <SectionCard title="Film wording" description="The poster screen, play button and closing card that frame the film.">
        <SectionFields
          type="film"
          content={content}
          onChange={(next) => {
            setContent(next)
            setDirty(true)
          }}
        />
      </SectionCard>

      <SectionCard
        title="Scenes & layouts"
        description="Full-screen photographs, polaroids, film strips, collages, split screens, videos or full-screen quotations — in your order."
        bodyClassName="p-4 sm:p-5"
      >
        <FilmScenesEditor
          scenes={scenes}
          media={filmMedia}
          onUploadMedia={uploadFilmMedia}
          onChange={(next) => {
            setContent({ ...content, scenes: next })
            setDirty(true)
          }}
        />
      </SectionCard>

      <SectionCard title="Playback & transitions" description="How long each scene stays on screen, how scenes change, and the soundtrack that plays over them.">
        <SectionSettingsFields
          type="film"
          config={config}
          onChange={(next) => {
            setConfig(next)
            setDirty(true)
          }}
          media={filmMedia}
        />
        <p className="mt-4 rounded-xl border border-border bg-muted/35 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
          The film’s soundtrack is <strong className="text-ink">Memory film music</strong>, chosen in the Music tab. If no track is assigned there, the film stays silent while the rest of the gift keeps its welcome or background music.
        </p>
      </SectionCard>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
        <span role="status" className="text-xs text-muted-foreground">
          {scenes.length > 0 ? `${scenes.length} scene${scenes.length === 1 ? '' : 's'} arranged` : 'Automatic film from photos'}
        </span>
        <button type="button" className="btn-ink" onClick={() => void save()} disabled={!dirty || saving}>
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
          {saving ? 'Saving…' : 'Save film'}
        </button>
      </div>
    </div>
  )
}
