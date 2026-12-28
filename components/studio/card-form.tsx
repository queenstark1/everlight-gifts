'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'

import { TextAreaField, TextField } from '@/components/studio/form-fields'
import { FormError, FormSuccess, PageHeader, SectionCard } from '@/components/studio/ui'
import { saveCardCopyAction } from '@/lib/actions/studio'
import type { SiteSettings } from '@/lib/content'
import type { CardCopyInput } from '@/lib/validation'

export function CardForm({ initial }: { initial: SiteSettings['cardCopy'] }) {
  const router = useRouter()
  const [copy, setCopy] = useState<CardCopyInput>(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  function update<K extends keyof CardCopyInput>(key: K, value: CardCopyInput[K]) {
    setCopy((previous) => ({ ...previous, [key]: value }))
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
      const result = await saveCardCopyAction(copy)
      if (!result.ok) {
        setError(result.error)
        toast.error(result.error)
        return
      }
      setSaved(result.message ?? 'Greeting card saved.')
      toast.success(result.message ?? 'Greeting card saved.')
      router.refresh()
    } catch {
      setError('We couldn’t save the greeting card. Please try again.')
      toast.error('We couldn’t save the greeting card. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const saveButton = (
    <button type="submit" form="card-form" className="btn-ink" disabled={busy}>
      {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
      {busy ? 'Saving…' : 'Save changes'}
    </button>
  )

  return (
    <form id="card-form" onSubmit={handleSubmit} className="space-y-7">
      <PageHeader
        eyebrow="Greeting card"
        title="The note they open last"
        description="A sealed envelope, a personal letter, and a wall of wishes for the year ahead. Write it like you would by hand."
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
        <span>Try “Dear {'{name}'},”, or sign it “With all our love, {'{family}'}”.</span>
      </div>

      <FormError message={error} />
      <FormSuccess message={saved} />

      <SectionCard title="The sealed envelope" description="The invitation to open the card, before the letter is revealed.">
        <div className="space-y-4">
          <TextField
            label="Eyebrow"
            value={copy.eyebrow}
            onChange={(event) => update('eyebrow', event.target.value)}
            maxLength={80}
            hint="Shown above “A card is waiting, {name}.” and again above the opened card."
          />
          <TextField
            label="Envelope prompt"
            value={copy.envelopePrompt}
            onChange={(event) => update('envelopePrompt', event.target.value)}
            maxLength={120}
            hint="Use {name} to add their name in gold."
          />
          <TextField
            label="Envelope hint"
            value={copy.envelopeHint}
            onChange={(event) => update('envelopeHint', event.target.value)}
            maxLength={120}
            hint="A short instruction beneath the prompt, such as “Press the seal to open it.”"
          />
        </div>
      </SectionCard>

      <SectionCard title="The letter" description="This is the heart of the card. Blank lines are kept, so write in paragraphs.">
        <div className="space-y-4">
          <TextField
            label="Card title"
            value={copy.title}
            onChange={(event) => update('title', event.target.value)}
            maxLength={90}
            hint="Use {name} to insert their name in berry-red italic."
          />
          <TextAreaField
            label="Message"
            value={copy.message}
            onChange={(event) => update('message', event.target.value)}
            rows={12}
            maxLength={3500}
            hint={`${copy.message.length} of 3,500 characters. The first letter becomes a decorative drop cap.`}
            inputClassName="leading-[1.8]"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextAreaField
              label="Signature"
              value={copy.signature}
              onChange={(event) => update('signature', event.target.value)}
              rows={2}
              maxLength={200}
              hint="Each new line is kept. Try “With all our love,” followed by “{family}”."
            />
            <TextAreaField
              label="Postscript"
              value={copy.ps}
              onChange={(event) => update('ps', event.target.value)}
              rows={2}
              maxLength={240}
              hint="Optional. Appears under the signature in italic. Leave blank to hide."
            />
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="The wish wall"
        description="Guests can leave a wish for the year ahead. New wishes wait for your approval in Family wishes before appearing here."
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Wish form heading"
              value={copy.wishesTitle}
              onChange={(event) => update('wishesTitle', event.target.value)}
              maxLength={90}
            />
            <TextField
              label="Wish wall heading"
              value={copy.wallTitle}
              onChange={(event) => update('wallTitle', event.target.value)}
              maxLength={90}
            />
          </div>
          <TextAreaField
            label="Wish form introduction"
            value={copy.wishesSubtitle}
            onChange={(event) => update('wishesSubtitle', event.target.value)}
            rows={2}
            maxLength={300}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Name label"
              value={copy.wishNameLabel}
              onChange={(event) => update('wishNameLabel', event.target.value)}
              maxLength={50}
            />
            <TextField
              label="Wish label"
              value={copy.wishMessageLabel}
              onChange={(event) => update('wishMessageLabel', event.target.value)}
              maxLength={50}
            />
            <TextField
              label="Wish placeholder"
              value={copy.wishPlaceholder}
              onChange={(event) => update('wishPlaceholder', event.target.value)}
              maxLength={120}
            />
            <TextField
              label="Wish button label"
              value={copy.wishSubmit}
              onChange={(event) => update('wishSubmit', event.target.value)}
              maxLength={40}
            />
          </div>
          <TextAreaField
            label="Thank-you message"
            value={copy.wishPending}
            onChange={(event) => update('wishPending', event.target.value)}
            rows={2}
            maxLength={220}
            hint="Shown right after someone sends a wish, before you approve it."
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Empty wish wall message"
              value={copy.emptyWishes}
              onChange={(event) => update('emptyWishes', event.target.value)}
              maxLength={160}
            />
            <TextField
              label="Share button label"
              value={copy.shareLabel}
              onChange={(event) => update('shareLabel', event.target.value)}
              maxLength={40}
            />
          </div>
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
            'Save to publish your changes to the greeting card.'
          )}
        </p>
        {saveButton}
      </div>
    </form>
  )
}
