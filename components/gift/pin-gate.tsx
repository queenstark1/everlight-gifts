'use client'

import { useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Loader2, Lock } from 'lucide-react'

import { GiftAmbience } from '@/components/gift/gift-sections'
import { unlockGiftAction } from '@/lib/actions/gift-visitor'
import { themeCssVars, type GiftTheme } from '@/lib/gift-content'

export function PinGate({
  token,
  recipientName,
  giftTitle,
  senderName,
  theme,
}: {
  token: string
  recipientName: string
  giftTitle: string
  senderName: string
  theme: GiftTheme
}) {
  const router = useRouter()
  const style = useMemo(() => themeCssVars(theme) as React.CSSProperties, [theme])
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError(null)
    if (pin.length < 4) {
      setError('Enter the 4 to 8 digit PIN.')
      inputRef.current?.focus()
      return
    }
    setSubmitting(true)
    try {
      const result = await unlockGiftAction({ token, pin })
      if (!result.ok) {
        setError(result.error)
        setPin('')
        setSubmitting(false)
        inputRef.current?.focus()
        return
      }
      router.refresh()
    } catch {
      setError('We couldn’t unlock the gift just now. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <div className="gift-root flex min-h-[100svh] flex-col" style={style} data-animation={theme.animation}>
      <GiftAmbience decoration={theme.decoration} />
      <main className="relative z-10 flex flex-1 items-center justify-center px-5 py-16 sm:px-8">
        <div className="gift-card w-full max-w-lg px-6 py-10 text-center shadow-2xl sm:px-10 sm:py-12">
          <span className="mx-auto grid size-12 place-items-center rounded-full border border-[var(--g-accent)] bg-[var(--g-accent-soft)] text-[var(--g-accent)]">
            <Lock className="size-5" aria-hidden />
          </span>
          <p className="gift-eyebrow mt-6 text-[0.56rem] opacity-70">A private gift for {recipientName}</p>
          <h1 className="gift-display mt-4 text-[clamp(2.2rem,5vw,3.2rem)] leading-[1.02] font-medium text-balance">{giftTitle}</h1>
          <p className="mx-auto mt-4 max-w-sm text-[0.95rem] leading-relaxed opacity-75">
            This gift is protected. Enter the PIN you were given to open it.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-8">
            <label htmlFor="gift-pin" className="gift-eyebrow mb-2 block text-[0.56rem] opacity-65">
              Access PIN
            </label>
            <input
              ref={inputRef}
              id="gift-pin"
              name="pin"
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={8}
              value={pin}
              onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="••••"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'gift-pin-error' : undefined}
              className="gift-input gift-display text-center text-[1.8rem] tracking-[0.5em]"
            />
            {error ? (
              <p id="gift-pin-error" role="alert" className="mt-3 text-sm leading-relaxed" style={{ color: 'var(--g-accent-2)' }}>
                {error}
              </p>
            ) : null}
            <button type="submit" className="gift-btn mt-6 w-full" disabled={submitting}>
              {submitting ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {submitting ? 'Unlocking…' : 'Unlock the gift'}
              {!submitting ? <ArrowRight className="size-4" aria-hidden /> : null}
            </button>
          </form>

          <p className="gift-display mt-8 text-[1.05rem] italic opacity-60">With love, {senderName}</p>
        </div>
      </main>
    </div>
  )
}
