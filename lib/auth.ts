import 'server-only'

import { scryptSync, timingSafeEqual, randomBytes } from 'node:crypto'
import { cache } from 'react'

import { createClient } from '@/lib/supabase/server'

const SCRYPT_N = 32768
const SCRYPT_R = 8
const SCRYPT_P = 1
const KEY_LENGTH = 64
const SCRYPT_MAXMEM = 96 * 1024 * 1024

export type AdminAccount = {
  id: string
  email: string
  createdAt: string
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM,
  })

  return [
    'scrypt',
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString('hex'),
    derived.toString('hex'),
  ].join('$')
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    const [scheme, n, r, p, saltHex, hashHex] = stored.split('$')
    if (scheme !== 'scrypt' || !saltHex || !hashHex) return false

    const expected = Buffer.from(hashHex, 'hex')
    const derived = scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length, {
      N: Number(n),
      r: Number(r),
      p: Number(p),
      maxmem: SCRYPT_MAXMEM,
    })

    return expected.length === derived.length && timingSafeEqual(expected, derived)
  } catch {
    return false
  }
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 10) return 'Use at least 10 characters for your password.'
  if (password.length > 200) return 'That password is too long.'
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Include at least one letter and one number.'
  }
  return null
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export const getAdminSession = cache(async (): Promise<AdminAccount | null> => {
  try {
    const supabase = await createClient()
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error || !user || !user.email) return null

    const { data: admin, error: adminError } = await supabase
      .from('admin_users')
      .select('id, email')
      .eq('id', user.id)
      .maybeSingle()

    if (adminError || !admin) return null

    return {
      id: admin.id,
      email: admin.email || user.email,
      createdAt: user.created_at,
    }
  } catch {
    return null
  }
})
