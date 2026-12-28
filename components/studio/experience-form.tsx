'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'

import { TextAreaField, TextField } from '@/components/studio/form-fields'
import { FormError, FormSuccess, PageHeader, SectionCard } from '@/components/studio/ui'
import { saveExperienceAction } from '@/lib/actions/studio'
import type { ExperienceInput } from '@/lib/validation'

export function ExperienceForm({ initial }: { initial: ExperienceInput }) {
  const router = useRouter()
  const [form, setForm] = useState<ExperienceInput>(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  function setSection<K extends keyof ExperienceInput>(key: K, value: ExperienceInput[K]) {
    setForm((previous) => ({ ...previous, [key]: value }))
    setError(null)
    setSaved(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    setSaved(null)
    try {
      const result = await saveExperienceAction(form)
      if (!result.ok) {
        setError(result.error)
        toast.error(result.error)
        return
      }
      setSaved(result.message ?? 'Welcome experience saved.')
      toast.success(result.message ?? 'Welcome experience saved.')
      router.refresh()
    } catch {
      setError('We couldn’t save your changes. Please try again.')
      toast.error('We couldn’t save your changes. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const saveButton = (
    <button type="submit" form="experience-form" className="btn-ink" disabled={busy}>
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
      {busy ? 'Saving…' : 'Save changes'}
    </button>
  )

  return (
    <form id="experience-form" onSubmit={handleSubmit} className="space-y-7" noValidate={false}>
      <PageHeader
        eyebrow="Experience"
        title="Words & welcome"
        description="The voice of the celebration — from the first invitation to the final score. Changes go live as soon as you save."
      >
        {saveButton}
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <span className="font-semibold text-ink">Personal tokens:</span>
        {['{name}', '{family}', '{year}'].map((token) => (
          <code key={token} className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[0.7rem] text-ink">
            {token}
          </code>
        ))}
        <span>
          <code className="font-mono text-[0.7rem]">&#123;name&#125;</code> becomes each visitor’s name; the other two fill in your family name and year.
        </span>
      </div>

      <FormError message={error} />
      <FormSuccess message={saved} />

      <SectionCard
        title="Brand & occasion"
        description="The small details that frame the whole evening."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField
            label="Brand name"
            value={form.brand.name}
            onChange={(event) => setSection('brand', { ...form.brand, name: event.target.value })}
            maxLength={40}
            hint="Shown in the header, studio sidebar and music credits."
          />
          <TextField
            label="Family name"
            value={form.brand.familyName}
            onChange={(event) => setSection('brand', { ...form.brand, familyName: event.target.value })}
            maxLength={80}
            hint="Use {family} in other fields to insert this automatically."
          />
          <TextField
            label="Occasion"
            value={form.brand.occasion}
            onChange={(event) => setSection('brand', { ...form.brand, occasion: event.target.value })}
            maxLength={60}
            hint="For example: New Year’s Eve, Christmas Day, A Golden Anniversary."
          />
          <TextField
            label="Year"
            value={form.brand.year}
            onChange={(event) => setSection('brand', { ...form.brand, year: event.target.value })}
            maxLength={12}
            hint="A short marker beside the welcome badge and card."
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Welcome screen"
        description="The first thing family and friends see before they step inside."
      >
        <div className="space-y-4">
          <TextField
            label="Eyebrow"
            value={form.welcome.eyebrow}
            onChange={(event) => setSection('welcome', { ...form.welcome, eyebrow: event.target.value })}
            maxLength={80}
            hint="The small line above the headline."
          />
          <TextField
            label="Headline"
            value={form.welcome.heading}
            onChange={(event) => setSection('welcome', { ...form.welcome, heading: event.target.value })}
            maxLength={90}
            hint="The final words are styled in champagne-gold italic. Four words work beautifully."
          />
          <TextAreaField
            label="Subtitle"
            value={form.welcome.subtitle}
            onChange={(event) => setSection('welcome', { ...form.welcome, subtitle: event.target.value })}
            rows={2}
            maxLength={240}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Name prompt"
              value={form.welcome.namePrompt}
              onChange={(event) => setSection('welcome', { ...form.welcome, namePrompt: event.target.value })}
              maxLength={90}
            />
            <TextField
              label="Name placeholder"
              value={form.welcome.namePlaceholder}
              onChange={(event) => setSection('welcome', { ...form.welcome, namePlaceholder: event.target.value })}
              maxLength={60}
            />
            <TextField
              label="Continue button"
              value={form.welcome.continueLabel}
              onChange={(event) => setSection('welcome', { ...form.welcome, continueLabel: event.target.value })}
              maxLength={40}
            />
            <TextField
              label="Sound note"
              value={form.welcome.soundNote}
              onChange={(event) => setSection('welcome', { ...form.welcome, soundNote: event.target.value })}
              maxLength={90}
              hint="Appears beside the button. Leave blank to hide."
            />
          </div>
          <TextField
            label="Footnote"
            value={form.welcome.footnote}
            onChange={(event) => setSection('welcome', { ...form.welcome, footnote: event.target.value })}
            maxLength={120}
            hint="Bottom-right of the welcome screen. Leave blank to hide."
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Personal welcome note"
        description="A short letter shown beside the quiz introduction, after your visitor’s name has been woven in."
      >
        <div className="space-y-4">
          <TextField
            label="Note title"
            value={form.narrative.title}
            onChange={(event) => setSection('narrative', { ...form.narrative, title: event.target.value })}
            maxLength={90}
            hint="Try “Welcome, {name}.” — the name is picked out in gold."
          />
          <TextAreaField
            label="Note body"
            value={form.narrative.body}
            onChange={(event) => setSection('narrative', { ...form.narrative, body: event.target.value })}
            rows={4}
            maxLength={600}
          />
          <TextAreaField
            label="Pull quote"
            value={form.narrative.pullQuote}
            onChange={(event) => setSection('narrative', { ...form.narrative, pullQuote: event.target.value })}
            rows={2}
            maxLength={260}
            hint="Optional. Appears in italic beside a gold rule. Leave blank to hide."
          />
          <TextField
            label="Signature"
            value={form.narrative.signature}
            onChange={(event) => setSection('narrative', { ...form.narrative, signature: event.target.value })}
            maxLength={90}
            hint="Try “— {family}”."
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Quiz landing copy"
        description="The invitation into the quiz and the three messages that celebrate different scores."
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Eyebrow"
              value={form.quizCopy.eyebrow}
              onChange={(event) => setSection('quizCopy', { ...form.quizCopy, eyebrow: event.target.value })}
              maxLength={80}
            />
            <TextField
              label="Start button label"
              value={form.quizCopy.startLabel}
              onChange={(event) => setSection('quizCopy', { ...form.quizCopy, startLabel: event.target.value })}
              maxLength={40}
            />
          </div>
          <TextField
            label="Introduction title"
            value={form.quizCopy.introTitle}
            onChange={(event) => setSection('quizCopy', { ...form.quizCopy, introTitle: event.target.value })}
            maxLength={90}
            hint="Use {name} to greet them by name."
          />
          <TextAreaField
            label="Introduction paragraph"
            value={form.quizCopy.introBody}
            onChange={(event) => setSection('quizCopy', { ...form.quizCopy, introBody: event.target.value })}
            rows={3}
            maxLength={500}
          />

          <div className="border-t border-border pt-5">
            <p className="text-sm font-semibold text-ink">Score messages</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              High is shown for 80% and above, middle for 50–79%, and low for below 50%. Use {'{name}'} to add their name.
            </p>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
                <p className="text-[0.62rem] font-bold tracking-[0.14em] text-primary uppercase">High · 80%+</p>
                <TextField
                  label="Title"
                  value={form.quizCopy.highTitle}
                  onChange={(event) => setSection('quizCopy', { ...form.quizCopy, highTitle: event.target.value })}
                  maxLength={60}
                />
                <TextAreaField
                  label="Message"
                  value={form.quizCopy.highBody}
                  onChange={(event) => setSection('quizCopy', { ...form.quizCopy, highBody: event.target.value })}
                  rows={3}
                  maxLength={300}
                />
              </div>
              <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
                <p className="text-[0.62rem] font-bold tracking-[0.14em] text-primary uppercase">Middle · 50–79%</p>
                <TextField
                  label="Title"
                  value={form.quizCopy.midTitle}
                  onChange={(event) => setSection('quizCopy', { ...form.quizCopy, midTitle: event.target.value })}
                  maxLength={60}
                />
                <TextAreaField
                  label="Message"
                  value={form.quizCopy.midBody}
                  onChange={(event) => setSection('quizCopy', { ...form.quizCopy, midBody: event.target.value })}
                  rows={3}
                  maxLength={300}
                />
              </div>
              <div className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
                <p className="text-[0.62rem] font-bold tracking-[0.14em] text-primary uppercase">Low · below 50%</p>
                <TextField
                  label="Title"
                  value={form.quizCopy.lowTitle}
                  onChange={(event) => setSection('quizCopy', { ...form.quizCopy, lowTitle: event.target.value })}
                  maxLength={60}
                />
                <TextAreaField
                  label="Message"
                  value={form.quizCopy.lowBody}
                  onChange={(event) => setSection('quizCopy', { ...form.quizCopy, lowBody: event.target.value })}
                  rows={3}
                  maxLength={300}
                />
              </div>
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Browser & sharing"
        description="What search engines and link previews show when the celebration is shared."
      >
        <div className="space-y-4">
          <TextField
            label="Page title"
            value={form.seo.title}
            onChange={(event) => setSection('seo', { ...form.seo, title: event.target.value })}
            maxLength={70}
            hint={`${form.seo.title.length} of 70 characters.`}
          />
          <TextAreaField
            label="Page description"
            value={form.seo.description}
            onChange={(event) => setSection('seo', { ...form.seo, description: event.target.value })}
            rows={2}
            maxLength={200}
            hint={`${form.seo.description.length} of 200 characters.`}
          />
        </div>
      </SectionCard>

      <div className="sticky bottom-4 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/95 px-4 py-3 shadow-[0_18px_40px_-22px_rgba(19,39,31,0.5)] backdrop-blur-md">
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          {saved ? (
            <>
              <Check className="size-3.5 text-primary" aria-hidden />
              {saved}
            </>
          ) : (
            'Save to publish your changes to the celebration.'
          )}
        </p>
        {saveButton}
      </div>
    </form>
  )
}
