'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  ImagePlus,
  Loader2,
  Rocket,
  Save,
} from 'lucide-react'
import { toast } from 'sonner'

import { DesignEditor } from '@/components/studio/gifts/design-editor'
import { MediaManager } from '@/components/studio/gifts/media-manager'
import { GiftMusicManager } from '@/components/studio/gifts/music-manager'
import { SectionsEditor } from '@/components/studio/gifts/sections-editor'
import { ShareControls } from '@/components/studio/gifts/share-controls'
import type { AdminDetail } from '@/components/studio/gifts/types'
import { FormError, SectionCard } from '@/components/studio/ui'
import { TextAreaField, TextField } from '@/components/studio/form-fields'
import {
  createExperienceAction,
  loadExperienceEditorAction,
  setExperienceStatusAction,
} from '@/lib/actions/gifts'
import {
  GIFT_TEMPLATES,
  MUSIC_TYPE_LABELS,
  OCCASIONS,
  SECTION_DEFS,
  STATUS_LABELS,
  THEME_PRESETS,
  presetTheme,
  templateById,
  type GiftTemplateId,
} from '@/lib/gift-content'
import { cn } from '@/lib/utils'

const STEPS = [
  { id: 'recipient', label: 'Recipient' },
  { id: 'template', label: 'Template' },
  { id: 'media', label: 'Media' },
  { id: 'content', label: 'Content' },
  { id: 'music', label: 'Music' },
  { id: 'design', label: 'Design' },
  { id: 'review', label: 'Review & publish' },
] as const

const COVER_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/avif'

export function ExperienceWizard() {
  const router = useRouter()
  const [step, setStep] = useState(0)

  const [recipientName, setRecipientName] = useState('')
  const [preferredName, setPreferredName] = useState('')
  const [occasion, setOccasion] = useState('Birthday')
  const [customOccasion, setCustomOccasion] = useState('')
  const [relationship, setRelationship] = useState('')
  const [giftTitle, setGiftTitle] = useState('')
  const [description, setDescription] = useState('')
  const [recipientEmail, setRecipientEmail] = useState('')
  const [senderName, setSenderName] = useState('')
  const [newYearGoal, setNewYearGoal] = useState('')
  const [template, setTemplate] = useState<GiftTemplateId>('custom')
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [coverPreview, setCoverPreview] = useState('')

  const [error, setError] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [savingDraft, setSavingDraft] = useState(false)
  const [created, setCreated] = useState<AdminDetail | null>(null)

  useEffect(() => {
    if (!coverFile) {
      setCoverPreview('')
      return
    }
    const url = URL.createObjectURL(coverFile)
    setCoverPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [coverFile])

  const chosenTemplate = useMemo(() => templateById(template), [template])

  function validateRecipient(): string | null {
    if (!recipientName.trim()) return 'Recipient’s full name is required.'
    if (!giftTitle.trim()) return 'Give this gift a title.'
    if (occasion === 'Custom occasion' && !customOccasion.trim()) return 'Name the occasion for this gift.'
    if (recipientEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail.trim())) return 'Enter a valid email address or leave it blank.'
    return null
  }

  async function refreshCreated(id: string) {
    try {
      const result = await loadExperienceEditorAction(id)
      if (result.ok && result.data) setCreated(result.data)
    } catch {
      // Keeping the previous snapshot is safe; the editor will reload fresh data.
    }
  }

  function goTo(next: number) {
    if (next < 0 || next > STEPS.length - 1) return
    setError(null)
    setStep(next)
    if (created && next >= 2) void refreshCreated(created.experience.id)
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function nextFromRecipient() {
    const problem = validateRecipient()
    if (problem) {
      setError(problem)
      return
    }
    goTo(1)
  }

  async function createDraft() {
    if (creating) return
    const problem = validateRecipient()
    if (problem) {
      setError(problem)
      setStep(0)
      return
    }
    setCreating(true)
    setError(null)
    try {
      const formData = new FormData()
      formData.append(
        'payload',
        JSON.stringify({
          recipientName,
          preferredName,
          occasion,
          customOccasion,
          relationship,
          giftTitle,
          description,
          recipientEmail,
          senderName,
          newYearGoal,
          template,
        }),
      )
      if (coverFile) formData.append('cover', coverFile)

      const result = await createExperienceAction(formData)
      if (!result.ok) {
        setError(result.error)
        return
      }
      const id = result.data?.id
      if (!id) {
        setError('The draft could not be created. Please try again.')
        return
      }
      const loaded = await loadExperienceEditorAction(id)
      if (loaded.ok && loaded.data) setCreated(loaded.data)
      toast.success(result.message ?? 'Your draft is ready.')
      setStep(2)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch {
      setError('The experience could not be created. Please try again.')
    } finally {
      setCreating(false)
    }
  }

  async function publish() {
    if (!created || publishing) return
    setPublishing(true)
    try {
      const result = await setExperienceStatusAction(created.experience.id, 'published')
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? 'Published — the private link is live.')
      router.push(`/studio/experiences/${created.experience.id}/edit`)
      router.refresh()
    } catch {
      toast.error('The gift could not be published. Please try again.')
    } finally {
      setPublishing(false)
    }
  }

  function finishAsDraft() {
    if (!created || savingDraft) return
    setSavingDraft(true)
    const id = created.experience.id
    toast.success('Saved as a draft. You can publish it whenever you are ready.')
    router.push(`/studio/experiences/${id}/edit`)
    router.refresh()
  }

  const stepDisabled = (index: number): boolean => {
    if (index === step) return true
    if (!created) return index > step
    return index < 2 || index > step
  }

  const theme = created?.experience.theme

  return (
    <div className="space-y-5">
      <nav aria-label="Creation steps" className="studio-card p-2.5">
        <ol className="no-scrollbar flex items-center gap-1 overflow-x-auto">
          {STEPS.map((item, index) => {
            const done = index < step
            const current = index === step
            const locked = stepDisabled(index)
            return (
              <li key={item.id} className="flex shrink-0 items-center">
                <button
                  type="button"
                  onClick={() => goTo(index)}
                  disabled={locked}
                  aria-current={current ? 'step' : undefined}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-xl px-2.5 py-2 text-[0.76rem] font-semibold whitespace-nowrap transition-colors',
                    current ? 'bg-primary text-primary-foreground' : done ? 'text-ink hover:bg-muted' : 'text-muted-foreground',
                    locked && !current && 'cursor-default',
                  )}
                >
                  <span
                    className={cn(
                      'grid size-6 shrink-0 place-items-center rounded-full border text-[0.66rem] font-bold tabular-nums',
                      current ? 'border-primary-foreground/40 bg-primary-foreground/15 text-primary-foreground' : done ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground',
                    )}
                  >
                    {done ? <Check className="size-3.5" strokeWidth={2.6} aria-hidden /> : index + 1}
                  </span>
                  <span className={cn(!current && !done && 'hidden sm:inline')}>{item.label}</span>
                </button>
                {index < STEPS.length - 1 ? <span aria-hidden className="mx-0.5 h-px w-3 bg-border" /> : null}
              </li>
            )
          })}
        </ol>
      </nav>

      {error ? <FormError message={error} /> : null}

      {step === 0 ? (
        <SectionCard
          title="Step 1 · Who is this gift for?"
          description="Start with the recipient. These details fill the cover and power personalization variables like {{preferred_name}} and {{occasion}}."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Recipient’s full name"
              value={recipientName}
              onChange={(event) => setRecipientName(event.target.value)}
              maxLength={80}
              placeholder="Sarah Bennett"
              autoComplete="off"
              required
            />
            <TextField
              label="Recipient’s preferred name"
              hint="How the gift addresses them, e.g. “Sarah” or “Mum”."
              value={preferredName}
              onChange={(event) => setPreferredName(event.target.value)}
              maxLength={60}
              placeholder="Sarah"
            />
            <div>
              <label htmlFor="wizard-occasion" className="field-label">
                Occasion
              </label>
              <select id="wizard-occasion" className="field" value={occasion} onChange={(event) => setOccasion(event.target.value)}>
                {OCCASIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <p className="field-hint">Picks the suggested template, palette and wording.</p>
            </div>
            {occasion === 'Custom occasion' ? (
              <TextField
                label="Name the occasion"
                value={customOccasion}
                onChange={(event) => setCustomOccasion(event.target.value)}
                maxLength={60}
                placeholder="Diwali, Retirement, Housewarming…"
                required
              />
            ) : (
              <TextField
                label="Relationship to me"
                value={relationship}
                onChange={(event) => setRelationship(event.target.value)}
                maxLength={80}
                placeholder="My best friend, my mother, my partner…"
              />
            )}
            {occasion === 'Custom occasion' ? (
              <TextField
                label="Relationship to me"
                value={relationship}
                onChange={(event) => setRelationship(event.target.value)}
                maxLength={80}
                placeholder="My best friend, my mother, my partner…"
                className="sm:col-span-2"
              />
            ) : null}
            <TextField
              label="Gift title"
              value={giftTitle}
              onChange={(event) => setGiftTitle(event.target.value)}
              maxLength={100}
              placeholder="Happy Birthday, Sarah"
              required
              className="sm:col-span-2"
            />
            <TextAreaField
              label="Short description"
              hint="Shown on the cover under the title. Optional but it sets the mood."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={600}
              rows={3}
              placeholder="A little collection of memories, wishes and surprises — made only for you."
              className="sm:col-span-2"
            />
            <TextField
              label="Recipient email (optional)"
              hint="Stored on this gift for your reference only."
              type="email"
              value={recipientEmail}
              onChange={(event) => setRecipientEmail(event.target.value)}
              maxLength={200}
              placeholder="sarah@example.com"
            />
            <TextField
              label="From (signs letters and messages)"
              value={senderName}
              onChange={(event) => setSenderName(event.target.value)}
              maxLength={80}
              placeholder="Alex, or “Mum & Dad”"
            />
            <TextField
              label="New Year goal (optional)"
              hint="Fills {{new_year_goal}} anywhere in the gift — useful for New Year gifts."
              value={newYearGoal}
              onChange={(event) => setNewYearGoal(event.target.value)}
              maxLength={300}
              placeholder="To make this year gentler and brighter than the last"
              className="sm:col-span-2"
            />

            <div className="sm:col-span-2">
              <p className="field-label">Cover photograph (optional)</p>
              <div className="flex flex-wrap items-center gap-4">
                <div className="grid size-28 place-items-center overflow-hidden rounded-xl border border-dashed border-border bg-muted/40">
                  {coverPreview ? <img src={coverPreview} alt="Cover preview" className="h-full w-full object-cover" /> : <ImagePlus className="size-6 text-muted-foreground" aria-hidden />}
                </div>
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="btn-line cursor-pointer">
                      <ImagePlus className="size-4" aria-hidden />
                      {coverFile ? 'Choose a different photo' : 'Choose a cover photo'}
                      <input
                        type="file"
                        accept={COVER_ACCEPT}
                        className="sr-only"
                        onChange={(event) => {
                          const file = event.target.files?.[0] ?? null
                          event.target.value = ''
                          if (!file) return
                          if (file.size > 12 * 1024 * 1024) {
                            toast.error('That photo is over 12 MB. Try compressing it to around 2000 pixels wide first.')
                            return
                          }
                          setCoverFile(file)
                        }}
                      />
                    </label>
                    {coverFile ? (
                      <button type="button" className="btn-line" onClick={() => setCoverFile(null)}>
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <p className="field-hint">JPG, PNG, WebP, GIF or AVIF up to 12 MB. You can add more photos and change the cover at any time.</p>
                </div>
              </div>
            </div>
          </div>
        </SectionCard>
      ) : null}

      {step === 1 ? (
        <SectionCard
          title="Step 2 · Choose a starting template"
          description="Templates fill the gift with a suggested journey — sections, wording, questions, theme and decoration. Everything is fully editable afterwards, so you can start from whatever feels closest."
        >
          <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {GIFT_TEMPLATES.map((item) => {
              const preset = presetTheme(item.theme)
              const active = template === item.id
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setTemplate(item.id)}
                    aria-pressed={active}
                    className={cn(
                      'flex h-full w-full flex-col items-start gap-2.5 rounded-2xl border p-4 text-left transition-all',
                      active ? 'border-primary bg-primary/5 shadow-[0_18px_36px_-28px_rgba(16,48,39,0.6)]' : 'border-border bg-card hover:border-primary/45',
                    )}
                  >
                    <span className="relative flex h-16 w-full items-end gap-1 overflow-hidden rounded-xl border border-black/10 p-2.5" style={{ background: preset.background }} aria-hidden>
                      <span className="h-5 flex-1 rounded-md" style={{ background: preset.primary }} />
                      <span className="h-8 flex-1 rounded-md" style={{ background: preset.secondary, opacity: 0.85 }} />
                      <span className="h-3 flex-1 rounded-md" style={{ background: preset.ink, opacity: 0.65 }} />
                      {active ? (
                        <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                          <Check className="size-3.5" strokeWidth={2.8} aria-hidden />
                        </span>
                      ) : null}
                    </span>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-serif text-[1.35rem] leading-tight font-medium text-ink">{item.name}</span>
                    </span>
                    <span className="text-[0.6rem] font-bold tracking-[0.14em] text-primary uppercase">{item.tagline}</span>
                    <span className="text-[0.78rem] leading-relaxed text-muted-foreground">{item.description}</span>
                    <span className="mt-auto w-full border-t border-border pt-2.5 text-[0.7rem] leading-relaxed text-muted-foreground">
                      {item.sections.map((section) => SECTION_DEFS[section.type].label).join(' → ')}
                      {item.questions.length > 0 ? ` · ${item.questions.length} sample questions` : ''}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="mt-4 rounded-xl border border-border bg-muted/35 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
            Selected: <strong className="text-ink">{chosenTemplate.name}</strong> — {chosenTemplate.sections.length} sections
            {chosenTemplate.questions.length > 0 ? ` and ${chosenTemplate.questions.length} sample questions & riddles` : ''}. Press <strong className="text-ink">Create draft &amp; continue</strong> to save a private draft and start adding this recipient’s own media. Nothing is public until you publish.
          </p>
        </SectionCard>
      ) : null}

      {step >= 2 && step <= 5 && !created ? (
        <div className="studio-card flex items-center gap-3 p-6 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          Loading your draft…
        </div>
      ) : null}

      {step === 2 && created ? (
        <SectionCard
          title={`Step 3 · Add media for ${created.experience.preferredName}`}
          description="Upload photographs, videos and music for this recipient. Every file is stored under this experience’s own media library and can never appear in another gift."
        >
          <MediaManager experienceId={created.experience.id} initialMedia={created.media} />
        </SectionCard>
      ) : null}

      {step === 3 && created ? (
        <SectionCard
          title="Step 4 · Personalize the content"
          description="Your chosen template has already filled every section with suggested words. Open any section to rewrite it, change its background or animation, add memories or scenes — or add, hide, duplicate and reorder sections entirely."
        >
          <SectionsEditor experienceId={created.experience.id} initialSections={created.sections} media={created.media} />
        </SectionCard>
      ) : null}

      {step === 4 && created ? (
        <SectionCard
          title="Step 5 · Set the music"
          description="Choose welcome music, memory film music and optional background music — each with its own title, volume, starting point, fades and transition."
        >
          <GiftMusicManager
            experienceId={created.experience.id}
            initialMusic={created.music}
            initialAudio={created.media.filter((item) => item.kind === 'audio')}
          />
        </SectionCard>
      ) : null}

      {step === 5 && created ? (
        <SectionCard
          title="Step 6 · Design this gift"
          description="Pick a preset, then adjust colours, typography, animation style, transition effect, decorations, page layout and cover photograph."
        >
          <DesignEditor
            experienceId={created.experience.id}
            initialTheme={created.experience.theme}
            initialMedia={created.media}
            previewName={created.experience.preferredName}
            previewTitle={created.experience.giftTitle}
            previewSender={created.experience.senderName || 'you'}
          />
        </SectionCard>
      ) : null}

      {step === 6 && created ? (
        <div className="space-y-6">
          <SectionCard
            title="Step 7 · Review & publish"
            description="Here is a summary of this recipient’s gift. Preview it first if you like — then publish to activate the private link, or keep it as a draft."
          >
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <p className="eyebrow text-[0.58rem] text-muted-foreground">The recipient</p>
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Full name</dt><dd className="font-semibold text-ink">{created.experience.recipientName}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Preferred name</dt><dd className="font-semibold text-ink">{created.experience.preferredName}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Occasion</dt><dd className="font-semibold text-ink">{created.experience.occasion}</dd></div>
                  {created.experience.relationship ? <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Relationship</dt><dd className="font-semibold text-ink">{created.experience.relationship}</dd></div> : null}
                  {created.experience.recipientEmail ? <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Email</dt><dd className="max-w-[60%] truncate font-semibold text-ink">{created.experience.recipientEmail}</dd></div> : null}
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Signed by</dt><dd className="font-semibold text-ink">{created.experience.senderName || '—'}</dd></div>
                </dl>
              </div>
              <div className="rounded-xl border border-border bg-muted/30 p-4">
                <p className="eyebrow text-[0.58rem] text-muted-foreground">The gift</p>
                <p className="mt-3 font-serif text-[1.45rem] leading-tight font-medium text-ink">{created.experience.giftTitle}</p>
                {created.experience.description ? <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{created.experience.description}</p> : null}
                <dl className="mt-3 space-y-2 text-sm">
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Template</dt><dd className="font-semibold text-ink">{templateById(created.experience.template).name}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Theme</dt><dd className="font-semibold text-ink">{THEME_PRESETS.find((preset) => preset.id === created.experience.theme.preset)?.name ?? 'Custom palette'}</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Media</dt><dd className="font-semibold text-ink">{created.media.filter((item) => item.kind === 'image').length} photos · {created.media.filter((item) => item.kind === 'video').length} videos · {created.media.filter((item) => item.kind === 'audio').length} audio</dd></div>
                  <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Status</dt><dd className="font-semibold text-ink">{STATUS_LABELS[created.experience.status]}</dd></div>
                </dl>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-border bg-card p-4">
              <p className="eyebrow text-[0.58rem] text-muted-foreground">The journey</p>
              <ol className="mt-3 flex flex-wrap gap-2">
                {created.sections.map((section, index) => (
                  <li
                    key={section.id}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.7rem] font-semibold',
                      section.active ? 'border-primary/30 bg-primary/5 text-ink' : 'border-border bg-muted text-muted-foreground line-through',
                    )}
                  >
                    <span className="text-[0.6rem] font-bold text-primary tabular-nums">{String(index + 1).padStart(2, '0')}</span>
                    {section.title || SECTION_DEFS[section.type].label}
                  </li>
                ))}
              </ol>
              {created.music.length > 0 ? (
                <p className="mt-3 text-xs text-muted-foreground">
                  Music: {created.music.map((track) => `${MUSIC_TYPE_LABELS[track.type].label} — “${track.title || 'Untitled'}”`).join(' · ')}
                </p>
              ) : (
                <p className="mt-3 text-xs text-muted-foreground">No music assigned yet — you can add it any time from the editor.</p>
              )}
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-border pt-5">
              <button type="button" className="btn-ink" onClick={() => void publish()} disabled={publishing}>
                {publishing ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Rocket className="size-4" aria-hidden />}
                {publishing ? 'Publishing…' : 'Publish gift'}
              </button>
              <button type="button" className="btn-line" onClick={finishAsDraft} disabled={savingDraft}>
                <Save className="size-4" aria-hidden />
                Keep in drafts &amp; open editor
              </button>
              <a href={`/preview/${created.experience.id}`} target="_blank" rel="noreferrer" className="btn-line">
                Preview as {created.experience.preferredName}
                <ExternalLink className="size-4" aria-hidden />
              </a>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Publishing makes the private link live and switches this gift from Draft to Published. You can unpublish, archive, reset the link or add a PIN at any time from the <strong className="text-ink">Share &amp; publish</strong> tab.
            </p>
          </SectionCard>

          <SectionCard title="Private link & QR code" description="This link is unique to this recipient. Copy it now, or share it after publishing.">
            <ShareControls
              experienceId={created.experience.id}
              slug={created.experience.slug}
              recipientName={created.experience.recipientName}
              preferredName={created.experience.preferredName}
              giftTitle={created.experience.giftTitle}
              status={created.experience.status}
              onSlugChange={(next) => setCreated((current) => (current ? { ...current, experience: { ...current.experience, slug: next } } : current))}
            />
          </SectionCard>

          {theme ? (
            <p className="text-center text-[0.7rem] text-muted-foreground">
              Palette preview: <span className="font-mono">{theme.background}</span> · <span className="font-mono">{theme.primary}</span> · <span className="font-mono">{theme.secondary}</span> · <span className="font-mono">{theme.ink}</span>
            </p>
          ) : null}
        </div>
      ) : null}

      {step < 6 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <button
            type="button"
            className="btn-line"
            onClick={() => goTo(step - 1)}
            disabled={step === 0 || (Boolean(created) && step <= 2)}
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back
          </button>
          <p className="hidden text-xs text-muted-foreground sm:block" role="status">
            {step >= 2 && created ? 'Changes on this step save to the draft as you go.' : `Step ${step + 1} of ${STEPS.length}`}
          </p>
          {step === 0 ? (
            <button type="button" className="btn-ink" onClick={nextFromRecipient}>
              Choose a template
              <ArrowRight className="size-4" aria-hidden />
            </button>
          ) : step === 1 ? (
            <button type="button" className="btn-ink" onClick={() => void createDraft()} disabled={creating}>
              {creating ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {creating ? 'Creating draft…' : 'Create draft & continue'}
              {!creating ? <ArrowRight className="size-4" aria-hidden /> : null}
            </button>
          ) : (
            <button type="button" className="btn-ink" onClick={() => goTo(step + 1)} disabled={!created}>
              Continue
              <ArrowRight className="size-4" aria-hidden />
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 border-t border-border pt-5">
          <button type="button" className="btn-line" onClick={() => goTo(5)}>
            <ArrowLeft className="size-4" aria-hidden />
            Back to design
          </button>
          <p className="text-xs text-muted-foreground">Your draft is already saved — publishing just makes the link live.</p>
        </div>
      )}
    </div>
  )
}
