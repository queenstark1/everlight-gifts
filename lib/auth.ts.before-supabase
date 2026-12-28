import 'server-only'

import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'
import { cache } from 'react'
import { cookies } from 'next/headers'

import { getDb } from '@/lib/db'

const COOKIE_NAME = 'everlight_admin'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000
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

function cookieOptions(maxAge?: number) {
  const isDevelopment = process.env.NODE_ENV === 'development'
  return {
    httpOnly: true,
    // The v0 preview renders in a cross-site iframe. SameSite=None + Secure keeps
    // the session cookie usable there; production uses the first-party default.
    sameSite: isDevelopment ? ('none' as const) : ('lax' as const),
    secure: true,
    path: '/',
    ...(maxAge !== undefined ? { maxAge } : {}),
  }
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM,
  })
  return ['scrypt', SCRYPT_N, SCRYPT_R, SCRYPT_P, salt.toString('hex'), derived.toString('hex')].join('$')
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
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) return 'Include at least one letter and one number.'
  return null
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function adminCount(): number {
  const row = getDb().prepare('SELECT COUNT(*) AS count FROM admin_users').get() as { count: number }
  return Number(row.count)
}

export function getAdminByEmail(email: string): (AdminAccount & { passwordHash: string }) | null {
  const row = getDb()
    .prepare('SELECT id, email, password_hash, created_at FROM admin_users WHERE email = ?')
    .get(normalizeEmail(email)) as { id: string; email: string; password_hash: string; created_at: string } | undefined
  if (!row) return null
  return { id: row.id, email: row.email, passwordHash: row.password_hash, createdAt: row.created_at }
}

export function createFirstAdmin(email: string, password: string): AdminAccount {
  const db = getDb()
  const passwordHash = hashPassword(password)
  const id = randomUUID()
  const createdAt = new Date().toISOString()
  db.exec('BEGIN IMMEDIATE')
  try {
    const row = db.prepare('SELECT COUNT(*) AS count FROM admin_users').get() as { count: number }
    if (Number(row.count) > 0) {
      throw new Error('ADMIN_ALREADY_EXISTS')
    }
    db.prepare('INSERT INTO admin_users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
      id,
      normalizeEmail(email),
      passwordHash,
      createdAt,
    )
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  return { id, email: normalizeEmail(email), createdAt }
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function createSessionRecord(userId: string): { token: string; expiresAt: number } {
  const db = getDb()
  const token = randomBytes(32).toString('base64url')
  const now = Date.now()
  const expiresAt = now + SESSION_TTL_MS
  db.prepare('DELETE FROM admin_sessions WHERE expires_at < ?').run(now)
  db.prepare('INSERT INTO admin_sessions (id, token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)').run(
    randomUUID(),
    hashToken(token),
    userId,
    expiresAt,
    new Date(now).toISOString(),
  )
  return { token, expiresAt }
}

export async function setAdminCookie(token: string) {
  const store = await cookies()
  store.set(COOKIE_NAME, token, cookieOptions(Math.floor(SESSION_TTL_MS / 1000)))
}

export async function clearAdminCookie() {
  const store = await cookies()
  store.set(COOKIE_NAME, '', cookieOptions(0))
}

export const getAdminSession = cache(async (): Promise<AdminAccount | null> => {
  try {
    const store = await cookies()
    const token = store.get(COOKIE_NAME)?.value
    if (!token) return null
    const row = getDb()
      .prepare(
        `SELECT u.id, u.email, u.created_at
         FROM admin_sessions s
         JOIN admin_users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ?`,
      )
      .get(hashToken(token), Date.now()) as { id: string; email: string; created_at: string } | undefined
    if (!row) return null
    return { id: row.id, email: row.email, createdAt: row.created_at }
  } catch {
    return null
  }
})

export async function revokeCurrentSession(): Promise<void> {
  const store = await cookies()
  const token = store.get(COOKIE_NAME)?.value
  if (token) {
    getDb().prepare('DELETE FROM admin_sessions WHERE token_hash = ?').run(hashToken(token))
  }
  store.set(COOKIE_NAME, '', cookieOptions(0))
}
