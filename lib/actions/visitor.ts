'use server'

import { headers } from 'next/headers'
import { z } from 'zod'

import type { ActionResult } from '@/lib/action-result'
import {
  beginVisitor,
  createWish,
  recordVisitorCard,
  recordVisitorFilm,
  recordVisitorQuiz,
} from '@/lib/supabase/site-store'
import { checkRateLimit } from '@/lib/rate-limit'
import { visitorNameSchema, wishSchema } from '@/lib/validation'

async function clientIp(): Promise<string> {
  const store = await headers()
  const forwarded = store.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || store.get('x-real-ip') || 'local'
}

function tooMany(retryAfterSeconds: number): ActionResult {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60))
  return { ok: false, error: `That was a lot at once. Please try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.` }
}

const beginSchema = z.object({
  visitorId: z.string().uuid(),
  name: visitorNameSchema,
})

export async function beginVisitAction(input: unknown): Promise<ActionResult> {
  const parsed = beginSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please enter your name.' }

  const limit = checkRateLimit(`begin:${await clientIp()}`, 120, 10 * 60 * 1000)
  if (!limit.allowed) return tooMany(limit.retryAfterSeconds)

  try {
    await beginVisitor(parsed.data.visitorId, parsed.data.name)
    return { ok: true }
  } catch {
    return { ok: false, error: 'We couldn’t save your visit just now. Please try again.' }
  }
}

const quizResultSchema = z
  .object({
    visitorId: z.string().uuid(),
    score: z.number().int().min(0).max(50),
    total: z.number().int().min(1).max(50),
  })
  .refine((value) => value.score <= value.total, { message: 'That score does not add up.' })

export async function recordQuizResultAction(input: unknown): Promise<ActionResult> {
  const parsed = quizResultSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'That score could not be saved.' }
  const limit = checkRateLimit(`quiz-result:${await clientIp()}`, 60, 10 * 60 * 1000)
  if (!limit.allowed) return tooMany(limit.retryAfterSeconds)
  try {
    await recordVisitorQuiz(parsed.data.visitorId, parsed.data.score, parsed.data.total)
    return { ok: true }
  } catch {
    return { ok: false, error: 'Your score could not be saved.' }
  }
}

const milestoneSchema = z.object({
  visitorId: z.string().uuid(),
  milestone: z.enum(['film', 'card']),
})

export async function recordMilestoneAction(input: unknown): Promise<ActionResult> {
  const parsed = milestoneSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'That moment could not be saved.' }
  const limit = checkRateLimit(`milestone:${await clientIp()}`, 90, 10 * 60 * 1000)
  if (!limit.allowed) return tooMany(limit.retryAfterSeconds)
  try {
    if (parsed.data.milestone === 'film') await recordVisitorFilm(parsed.data.visitorId)
    else await recordVisitorCard(parsed.data.visitorId)
    return { ok: true }
  } catch {
    return { ok: false, error: 'That moment could not be saved.' }
  }
}

export async function submitWishAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = wishSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? 'Please review your wish.' }

  const ip = await clientIp()
  const ipLimit = checkRateLimit(`wish-ip:${ip}`, 10, 60 * 60 * 1000)
  if (!ipLimit.allowed) return tooMany(ipLimit.retryAfterSeconds)
  const visitorLimit = checkRateLimit(`wish-visitor:${parsed.data.visitorId}`, 4, 60 * 60 * 1000)
  if (!visitorLimit.allowed) return tooMany(visitorLimit.retryAfterSeconds)

  try {
    const wish = await createWish(parsed.data.name, parsed.data.message, false)
    return {
      ok: true,
      message: 'Thank you — your wish is waiting for a nod from the host.',
      data: { id: wish.id },
    }
  } catch {
    return { ok: false, error: 'We couldn’t send your wish just now. Please try again.' }
  }
}
