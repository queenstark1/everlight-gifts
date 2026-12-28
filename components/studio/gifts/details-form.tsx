'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2, Lock, Save, ShieldCheck, Unlock } from 'lucide-react'
import { toast } from 'sonner'

import type { AdminExperienceView } from '@/components/studio/gifts/types'
import { FormError, SectionCard } from '@/components/studio/ui'
import { TextAreaField, TextField } from '@/components/studio/form-fields'
import { setExperiencePinAction, updateExperienceAction } from '@/lib/actions/gifts'
import { GIFT_VARIABLE_HELP, OCCASIONS } from '@/lib/gift-content'

export function DetailsForm({ experience }: { experience: AdminExperienceView }) {
  const router = useRouter()
  const knownOccasion = (OCCASIONS as readonly string[]).includes(experience.occasion)
  const [recipientName, setRecipientName] = useState(experience.recipientName)
  const [preferredName, setPreferredName] = useState(experience.preferredName)
  const [occasion, setOccasion] = useState(knownOccasion ? experience.occasion : 'Custom occasion')
  const [customOccasion, setCustomOccasion] = useState(knownOccasion ? '' : experience.occasion)
  const [relationship, setRelationship] = useState(experience.relationship)
  const [giftTitle, setGiftTitle] = useState(experience.giftTitle)
  const [description, setDescription] = useState(experience.description)
  const [recipientEmail, setRecipientEmail] = useState(experience.recipientEmail)
  const [senderName, setSenderName] = useState(experience.senderName)
  const [newYearGoal, setNewYearGoal] = useState(experience.newYearGoal)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [pin, setPin] = useState('')
  const [hasPin, setHasPin] = useState(experience.hasPin)
  const [pinSaving, setPinSaving] = useState(false)
  const [pinError, setPinError] = useState<string | null>(null)

  async function saveDetails(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setError(null)
    setSaving(true)
    try {
      const result = await updateExperienceAction(experience.id, {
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
      })
      if (!result.ok) {
        setError(result.error)
        return
      }
      if (occasion === 'Custom occasion' && customOccasion.trim()) setOccasion('Custom occasion')
      toast.success(result.message ?? 'Experience details saved.')
      router.refresh()
    } catch {
      setError('The details could not be saved. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  async function savePin(nextPin: string | null) {
    if (pinSaving) return
    setPinError(null)
    if (nextPin !== null && !/^\d{4,8}$/.test(nextPin)) {
      setPinError('Use a PIN of 4 to 8 digits.')
      return
    }
    setPinSaving(true)
    try {
      const result = await setExperiencePinAction(experience.id, nextPin)
      if (!result.ok) {
        setPinError(result.error)
        return
      }
      setHasPin(Boolean(result.data?.protected))
      setPin('')
      toast.success(result.message ?? 'PIN settings saved.')
      router.refresh()
    } catch {
      setPinError('The PIN could not be updated. Please try again.')
    } finally {
      setPinSaving(false)
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-12">
      <form onSubmit={saveDetails} className="space-y-6 xl:col-span-8" noValidate>
        <SectionCard
          title="Recipient information"
          description="Who this gift is for and how it should introduce itself. These details feed the variables used across every section."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Recipient’s full name" value={recipientName} onChange={(event) => setRecipientName(event.target.value)} maxLength={80} required />
            <TextField
              label="Preferred name"
              hint="How the gift addresses them, e.g. “Mum” or “Sarah”."
              value={preferredName}
              onChange={(event) => setPreferredName(event.target.value)}
              maxLength={60}
            />
            <div>
              <label htmlFor="details-occasion" className="field-label">
                Occasion
              </label>
              <select id="details-occasion" className="field" value={occasion} onChange={(event) => setOccasion(event.target.value)}>
                {!knownOccasion && occasion !== 'Custom occasion' ? <option value={occasion}>{occasion}</option> : null}
                {OCCASIONS.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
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
                label="Relationship to you"
                value={relationship}
                onChange={(event) => setRelationship(event.target.value)}
                maxLength={80}
                placeholder="My mother, my best friend, my partner…"
              />
            )}
            {occasion === 'Custom occasion' ? (
              <TextField
                label="Relationship to you"
                value={relationship}
                onChange={(event) => setRelationship(event.target.value)}
                maxLength={80}
                placeholder="My mother, my best friend, my partner…"
                className="sm:col-span-2"
              />
            ) : null}
            <TextField
              label="Gift title"
              hint="Shown on the cover and in the browser tab."
              value={giftTitle}
              onChange={(event) => setGiftTitle(event.target.value)}
              maxLength={100}
              required
              className="sm:col-span-2"
            />
            <TextAreaField
              label="Short description"
              hint="A line or two shown on the cover under the title."
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={600}
              rows={3}
              className="sm:col-span-2"
            />
            <TextField label="Sender name" hint="Signs letters and closing messages through {{sender}}." value={senderName} onChange={(event) => setSenderName(event.target.value)} maxLength={80} placeholder="Your name, or “Mum & Dad”" />
            <TextField
              label="Recipient email (optional)"
              hint="Only stored for your reference — gifts are shared by private link."
              type="email"
              value={recipientEmail}
              onChange={(event) => setRecipientEmail(event.target.value)}
              maxLength={200}
              placeholder="name@example.com"
            />
            <TextField
              label="New Year goal (optional)"
              hint="Used wherever {{new_year_goal}} appears — handy for New Year and resolution gifts."
              value={newYearGoal}
              onChange={(event) => setNewYearGoal(event.target.value)}
              maxLength={300}
              className="sm:col-span-2"
              placeholder="To make this year gentler and brighter than the last"
            />
          </div>
          <FormError message={error} />
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="submit" className="btn-ink" disabled={saving}>
              {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
              {saving ? 'Saving…' : 'Save details'}
            </button>
            <p className="text-xs text-muted-foreground">Changes only affect this recipient’s gift.</p>
          </div>
        </SectionCard>

        <SectionCard
          title="Private access PIN"
          description="Optional. When switched on, visitors must enter a 4–8 digit PIN before the gift opens — ideal for private letters or family-only media."
          actions={
            hasPin ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-[0.6rem] font-bold tracking-[0.1em] text-primary uppercase">
                <ShieldCheck className="size-3.5" aria-hidden />
                Protection on
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[0.6rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
                <Unlock className="size-3.5" aria-hidden />
                Not protected
              </span>
            )
          }
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <TextField
              label={hasPin ? 'Change PIN' : 'Choose a PIN'}
              hint="4 to 8 digits. Share it with the recipient separately from the link."
              type="password"
              inputMode="numeric"
              autoComplete="new-password"
              value={pin}
              onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 8))}
              maxLength={8}
              placeholder="••••"
              className="sm:max-w-xs"
            />
            <div className="flex flex-wrap gap-2 pb-0.5">
              <button type="button" className="btn-ink" onClick={() => void savePin(pin)} disabled={pinSaving || pin.length < 4}>
                {pinSaving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Lock className="size-4" aria-hidden />}
                {hasPin ? 'Update PIN' : 'Turn on PIN'}
              </button>
              {hasPin ? (
                <button type="button" className="btn-line" onClick={() => void savePin(null)} disabled={pinSaving}>
                  Remove PIN
                </button>
              ) : null}
            </div>
          </div>
          <FormError message={pinError} />
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            PINs are stored only as a one-way hash. The PIN gate appears before any photo, message or question is sent to the browser.
          </p>
        </SectionCard>
      </form>

      <aside className="space-y-6 xl:col-span-4">
        <SectionCard title="Personalization variables" description="Type these tokens into any text field in the Sections, Music or Film tabs — they resolve to this recipient’s details when the gift is shown.">
          <ul className="space-y-2">
            {GIFT_VARIABLE_HELP.map((variable) => (
              <li key={variable.token} className="flex flex-wrap items-baseline justify-between gap-2 rounded-lg bg-muted/50 px-3 py-2">
                <code className="text-[0.74rem] font-semibold text-primary">{variable.token}</code>
                <span className="text-[0.72rem] text-muted-foreground">{variable.label}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[0.72rem] leading-relaxed text-muted-foreground">
            Older single-brace tokens from the original celebration still work too. Unrecognised tokens are left exactly as typed so nothing is silently lost.
          </p>
        </SectionCard>

        <SectionCard title="This gift at a glance">
          <dl className="grid gap-2.5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Template</dt>
              <dd className="font-semibold text-ink">{experience.template.replace(/-/g, ' ')}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Status</dt>
              <dd className="font-semibold text-ink capitalize">{experience.status}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Private link</dt>
              <dd className="max-w-[60%] truncate font-mono text-xs text-ink">/gift/{experience.slug}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">Created</dt>
              <dd className="font-semibold text-ink">{experience.createdAt.slice(0, 10)}</dd>
            </div>
          </dl>
        </SectionCard>
      </aside>
    </div>
  )
}
