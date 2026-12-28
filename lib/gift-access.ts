import 'server-only'

import { createHash, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'

import { hashPassword, verifyPassword } from '@/lib/auth'
import type { GiftExperienceRecord } from '@/lib/gift-store'

const PIN_PATTERN = /^\d{4,8}$/

export function validateGiftPin(pin: string): string | null {
  if (!PIN_PATTERN.test(pin)) return 'Use a PIN of 4 to 8 digits.'
  return null
}

export function hashGiftPin(pin: string): string {
  return hashPassword(pin)
}

export function verifyGiftPin(pin: string, storedHash: string): boolean {
  if (!PIN_PATTERN.test(pin)) return false
  return verifyPassword(pin, storedHash)
}

function cookieName(slug: string) {
  return `everlight_gift_${createHash('sha256').update(slug).digest('hex').slice(0, 16)}`
}

function grantValue(experience: Pick<GiftExperienceRecord, 'id' | 'slug' | 'accessPinHash'>) {
  return createHash('sha256').update(`${experience.id}:${experience.slug}:${experience.accessPinHash ?? ''}`).digest('hex')
}

export async function isGiftUnlocked(experience: GiftExperienceRecord): Promise<boolean> {
  if (!experience.accessPinHash) return true
  const store = await cookies()
  const value = store.get(cookieName(experience.slug))?.value
  if (!value) return false
  try {
    const expected = Buffer.from(grantValue(experience), 'hex')
    const given = Buffer.from(value, 'hex')
    return expected.length === given.length && timingSafeEqual(expected, given)
  } catch {
    return false
  }
}

export async function grantGiftAccess(experience: GiftExperienceRecord): Promise<void> {
  const store = await cookies()
  const isDevelopment = process.env.NODE_ENV === 'development'
  store.set(cookieName(experience.slug), grantValue(experience), {
    httpOnly: true,
    // The v0 preview renders in a cross-site iframe; SameSite=None + Secure keeps the
    // unlock cookie usable there. Production uses the first-party default.
    sameSite: isDevelopment ? 'none' : 'lax',
    secure: true,
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
}
