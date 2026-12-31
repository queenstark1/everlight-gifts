'use client'

import { useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldCheck } from 'lucide-react'

import { BrandMark } from '@/components/brand-mark'
import { AmbientField } from '@/components/celebration/ambient-field'
import { FormError } from '@/components/studio/ui'
import { TextField } from '@/components/studio/form-fields'
import { setupAdminAction, signInAction } from '@/lib/actions/auth'

export function AdminAuth({
  setupRequired,
  brandName,
  familyName,
}: {
  setupRequired: boolean
  brandName: string
  familyName: string
}) {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      const result = setupRequired
        ? await setupAdminAction({ email, password, confirm })
        : await signInAction({ email, password })
      if (!result.ok) {
        setError(result.error)
        setBusy(false)
        return
      }
      router.replace('/studio')
      router.refresh()
    } catch {
      setError('Something went wrong while signing you in. Please try again.')
      setBusy(false)
    }
  }

  return (
    <div className="theme-studio min-h-screen bg-background text-foreground md:grid md:grid-cols-2 lg:grid-cols-[1.04fr_1fr]">
      <aside className="relative hidden min-h-screen overflow-hidden bg-forest-950 p-9 text-ivory md:flex md:flex-col md:justify-between xl:p-16">
        <Image src="/media/hero.webp" alt="" fill priority sizes="50vw" className="object-cover opacity-32" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-forest-950 via-forest-950/85 to-forest-950/65" />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_20%,rgba(215,179,108,0.18),transparent_50%)]" />
        <AmbientField stars={22} embers={9} seed={88} className="absolute inset-0" />

        <div className="relative z-10">
          <BrandMark name={brandName} href="/" />
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="eyebrow flex items-center gap-3 text-gold/85">
            <span aria-hidden className="h-px w-8 bg-gold/60" />
            The host’s studio
          </p>
          <h1 className="mt-6 font-serif text-[clamp(3.1rem,4.8vw,5rem)] leading-[0.9] font-light tracking-[-0.02em] text-ivory text-balance">
            The quiet room behind the celebration.
          </h1>
          <p className="mt-6 max-w-md text-[0.98rem] leading-relaxed text-ivory/62">
            Shape every word, photograph, question and song for {familyName} — then open the doors and watch your
            family step inside.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-ivory/58">
            {[
              'Personalize every welcome and closing line',
              'Build the quiz and edit the memory film',
              'Upload photos and music in a few clicks',
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-gold" />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative z-10 text-[0.6rem] font-semibold tracking-[0.22em] text-ivory/32 uppercase">
          Host entrance · Private to you
        </p>
      </aside>

      <main className="relative flex min-h-screen items-center justify-center px-5 py-10 sm:px-8 md:px-8 lg:px-12">
        <div className="w-full max-w-[420px]">
          <div className="mb-9 md:hidden">
            <BrandMark name={brandName} variant="ink" href="/" />
          </div>

          <p className="eyebrow flex items-center gap-2 text-[0.6rem] text-muted-foreground">
            <Lock className="size-3.5" aria-hidden />
            {setupRequired ? 'First-time setup' : 'Host entrance'}
          </p>
          <h2 className="mt-3 font-serif text-[2.6rem] leading-[0.96] font-medium tracking-[-0.015em] text-ink sm:text-[3rem]">
            {setupRequired ? 'Make this celebration yours.' : 'Welcome back to the studio.'}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {setupRequired
              ? 'Create the host account you’ll use to shape the welcome, quiz, film, card and wishes. You only need to do this once.'
              : 'Sign in with your host account to keep shaping the celebration.'}
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
            <FormError message={error} />

            <TextField
              label="Email address"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoFocus
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />

            <div>
              <label htmlFor="admin-password" className="field-label">
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={setupRequired ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  aria-describedby={setupRequired ? 'admin-password-hint' : undefined}
                  className="field pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-ink"
                >
                  {showPassword ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
                </button>
              </div>
              {setupRequired ? (
                <p id="admin-password-hint" className="field-hint">
                  At least 10 characters, including a letter and a number.
                </p>
              ) : null}
            </div>

            {setupRequired ? (
              <TextField
                label="Confirm password"
                name="confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(event) => setConfirm(event.target.value)}
              />
            ) : null}

            <button type="submit" className="btn-ink min-h-11 w-full" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                  {setupRequired ? 'Creating your studio…' : 'Signing in…'}
                </>
              ) : (
                <>
                  {setupRequired ? 'Create my studio' : 'Enter the studio'}
                  <ArrowRight className="size-4" aria-hidden />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 flex items-start gap-2.5 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <p>
              {setupRequired
                ? 'This first-run setup closes automatically as soon as your account exists. Sessions last seven days.'
                : 'Your session is protected with an httpOnly cookie and expires after seven days.'}
            </p>
          </div>

          <Link
            href="/"
            className="mt-8 inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground transition-colors hover:text-ink"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Back to the celebration
          </Link>
        </div>
      </main>
    </div>
  )
}
