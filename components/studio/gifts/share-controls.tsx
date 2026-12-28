'use client'

import { useEffect, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { Check, Copy, Mail, MessageCircle, QrCode, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'

import type { ExperienceStatus } from '@/lib/gift-content'
import { rotateExperienceLinkAction } from '@/lib/actions/gifts'
import { cn } from '@/lib/utils'

export function ShareControls({
  experienceId,
  slug,
  recipientName,
  preferredName,
  giftTitle,
  status,
  onSlugChange,
}: {
  experienceId: string
  slug: string
  recipientName: string
  preferredName: string
  giftTitle: string
  status: ExperienceStatus
  onSlugChange?: (slug: string) => void
}) {
  const [currentSlug, setCurrentSlug] = useState(slug)
  const [origin, setOrigin] = useState('')
  const [copied, setCopied] = useState(false)
  const [armingReset, setArmingReset] = useState(false)
  const [resetting, setResetting] = useState(false)

  useEffect(() => setOrigin(window.location.origin), [])
  useEffect(() => setCurrentSlug(slug), [slug])

  const link = origin ? `${origin}/gift/${currentSlug}` : ''
  const active = status === 'published'
  const name = preferredName || recipientName
  const message = `${name}, I made something special for you: ${link}`
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(message)}`
  const emailHref = `mailto:?subject=${encodeURIComponent(`${giftTitle} — for ${name}`)}&body=${encodeURIComponent(message)}`

  async function copyLink() {
    if (!link) return
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      toast.success('Private link copied.')
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.error('Could not copy automatically — select the link and copy it.')
    }
  }

  async function resetLink() {
    if (!armingReset) {
      setArmingReset(true)
      setTimeout(() => setArmingReset(false), 5000)
      return
    }
    setArmingReset(false)
    setResetting(true)
    try {
      const result = await rotateExperienceLinkAction(experienceId)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      if (result.data?.slug) {
        setCurrentSlug(result.data.slug)
        onSlugChange?.(result.data.slug)
      }
      toast.success(result.message ?? 'A new private link was generated.')
    } catch {
      toast.error('The link could not be reset.')
    } finally {
      setResetting(false)
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="field-label">Private sharing link</p>
        <div className="flex items-center gap-2 rounded-xl border border-border bg-muted/40 p-1.5 pl-3">
          <code className="min-w-0 flex-1 truncate text-[0.8rem] text-ink">{link || `/gift/${currentSlug}`}</code>
          <button type="button" onClick={() => void copyLink()} disabled={!link} className="btn-line min-h-8 shrink-0 px-2.5 py-1.5 text-xs">
            {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
        <p className="field-hint">
          {active
            ? 'Anyone with this link can open the gift — no account needed. Only this recipient’s content is shown.'
            : 'The link stays private until the gift is published. Use Preview to see it yourself in the meantime.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {active ? (
          <>
            <a href={whatsappHref} target="_blank" rel="noreferrer" className="btn-line">
              <MessageCircle className="size-4" aria-hidden />
              WhatsApp
            </a>
            <a href={emailHref} className="btn-line">
              <Mail className="size-4" aria-hidden />
              Email
            </a>
          </>
        ) : (
          <>
            <button type="button" className="btn-line" disabled>
              <MessageCircle className="size-4" aria-hidden />
              WhatsApp
            </button>
            <button type="button" className="btn-line" disabled>
              <Mail className="size-4" aria-hidden />
              Email
            </button>
          </>
        )}
        <button type="button" onClick={() => void resetLink()} disabled={resetting} className="btn-line">
          <RefreshCw className={cn('size-4', resetting && 'animate-spin')} aria-hidden />
          {resetting ? 'Resetting…' : armingReset ? 'Tap again to revoke old link' : 'Reset link'}
        </button>
      </div>

      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div className="rounded-2xl border border-border bg-card p-3">
          <QRCodeSVG value={link || 'https://example.com'} size={132} bgColor="#fcf9f3" fgColor="#103027" level="M" title="QR code for this gift link" />
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <QrCode className="size-4 text-primary" aria-hidden />
            Scan to open on a phone
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted-foreground">
            Print it on a card, tuck it in an envelope, or let them scan it from your screen.
            {!active ? ' It becomes scannable as soon as the gift is published.' : ''}
          </p>
        </div>
      </div>
    </div>
  )
}
