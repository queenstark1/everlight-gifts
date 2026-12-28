'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'

import type { ActionResult } from '@/lib/action-result'
import {
  adminCount,
  clearAdminCookie,
  createFirstAdmin,
  createSessionRecord,
  getAdminByEmail,
  hashPassword,
  normalizeEmail,
  revokeCurrentSession,
  setAdminCookie,
  validatePasswordStrength,
  verifyPassword,
} from '@/lib/auth'
import { checkRateLimit } from '@/lib/rate-limit'
import { setupAdminSchema, signInSchema } from '@/lib/validation'

const DUMMY_HASH = hashPassword('everlight-timing-dummy-1')

async function clientIp(): Promise<string> {
  const store = await headers()
  const forwarded = store.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || store.get('x-real-ip') || 'local'
}

export async function setupAdminAction(input: unknown): Promise<ActionResult> {
  const ip = await clientIp()
  const limit = checkRateLimit(`setup:${ip}`, 5, 15 * 60 * 1000)
  if (!limit.allowed) {
    return { ok: false, error: 'Too many attempts. Please wait a few minutes and try again.' }
  }

  const parsed = setupAdminSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please check your details and try again.' }
  }

  const strength = validatePasswordStrength(parsed.data.password)
  if (strength) return { ok: false, error: strength }

  if (adminCount() > 0) {
    return { ok: false, error: 'Studio setup is already complete. Please sign in instead.' }
  }

  let admin
  try {
    admin = createFirstAdmin(normalizeEmail(parsed.data.email), parsed.data.password)
  } catch (error) {
    if (error instanceof Error && error.message === 'ADMIN_ALREADY_EXISTS') {
      return { ok: false, error: 'Studio setup is already complete. Please sign in instead.' }
    }
    return { ok: false, error: 'We couldn’t create your studio account. Please try again.' }
  }

  try {
    const session = createSessionRecord(admin.id)
    await setAdminCookie(session.token)
  } catch {
    return { ok: false, error: 'Your account was created, but signing in failed. Please sign in with your new details.' }
  }

  return { ok: true, message: 'Your studio is ready.' }
}

export async function signInAction(input: unknown): Promise<ActionResult> {
  const ip = await clientIp()
  const ipLimit = checkRateLimit(`signin-ip:${ip}`, 40, 15 * 60 * 1000)
  if (!ipLimit.allowed) {
    return { ok: false, error: 'Too many attempts. Please wait a few minutes and try again.' }
  }

  const parsed = signInSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: 'Enter your email address and password to continue.' }
  }

  const email = normalizeEmail(parsed.data.email)
  const accountLimit = checkRateLimit(`signin-account:${ip}:${email}`, 8, 15 * 60 * 1000)
  if (!accountLimit.allowed) {
    const minutes = Math.ceil(accountLimit.retryAfterSeconds / 60)
    return { ok: false, error: `Too many sign-in attempts. Please try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.` }
  }

  const admin = getAdminByEmail(email)
  const valid = admin
    ? verifyPassword(parsed.data.password, admin.passwordHash)
    : verifyPassword(parsed.data.password, DUMMY_HASH)

  if (!admin || !valid) {
    return { ok: false, error: 'That email and password don’t match our records.' }
  }

  try {
    const session = createSessionRecord(admin.id)
    await setAdminCookie(session.token)
  } catch {
    return { ok: false, error: 'We couldn’t start your session. Please try again.' }
  }

  return { ok: true, message: 'Welcome back.' }
}

export async function signOutAction(): Promise<never> {
  await revokeCurrentSession()
  await clearAdminCookie()
  redirect('/studio/login')
}
