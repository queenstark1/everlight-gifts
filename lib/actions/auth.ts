'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import type { ActionResult } from '@/lib/action-result'
import { normalizeEmail } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { checkRateLimit } from '@/lib/rate-limit'
import { signInSchema } from '@/lib/validation'

async function clientIp(): Promise<string> {
  const store = await headers()
  const forwarded = store.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || store.get('x-real-ip') || 'local'
}

// Administrator registration is managed through Supabase Auth.
// Public first-time setup is intentionally disabled.
export async function setupAdminAction(_input: unknown): Promise<ActionResult> {
  return {
    ok: false,
    error: 'Administrator setup is disabled. Please use your existing administrator account.',
  }
}

export async function signInAction(input: unknown): Promise<ActionResult> {
  const ip = await clientIp()

  const ipLimit = checkRateLimit(`signin-ip:${ip}`, 40, 15 * 60 * 1000)
  if (!ipLimit.allowed) {
    return {
      ok: false,
      error: 'Too many attempts. Please wait a few minutes and try again.',
    }
  }

  const parsed = signInSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Enter your email address and password to continue.',
    }
  }

  const email = normalizeEmail(parsed.data.email)
  const accountLimit = checkRateLimit(`signin-account:${ip}:${email}`, 8, 15 * 60 * 1000)

  if (!accountLimit.allowed) {
    const minutes = Math.ceil(accountLimit.retryAfterSeconds / 60)
    return {
      ok: false,
      error: `Too many sign-in attempts. Please try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.`,
    }
  }

  let stage = 'creating Supabase client'
  try {
    const supabase = await createClient()
    stage = 'authenticating with Supabase'

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: parsed.data.password,
    })

    if (error || !data.user) {
      return {
        ok: false,
        error: 'That email and password don’t match our records.',
      }
    }

    stage = 'checking administrator authorization'

    // Authentication alone is not enough: the user must also be an
    // explicitly registered Everlight administrator.
    const { data: admin, error: adminError } = await supabase
      .from('admin_users')
      .select('id')
      .eq('id', data.user.id)
      .maybeSingle()

    if (adminError || !admin) {
      await supabase.auth.signOut()
      return {
        ok: false,
        error: 'This account is not authorized to access the host studio.',
      }
    }

    return { ok: true, message: 'Welcome back.' }
  } catch (error) {
    console.error('[Everlight sign-in diagnostic]', {
      stage,
      errorName: error instanceof Error ? error.name : 'Unknown',
      errorMessage: error instanceof Error ? error.message : String(error),
    })

    return {
      ok: false,
      error: 'We couldn’t start your session. Please check the server terminal for the diagnostic error.',
    }
  }
}

export async function signOutAction(): Promise<never> {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/studio/login')
}
