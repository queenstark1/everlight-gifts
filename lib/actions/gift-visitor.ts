'use server'

import { headers } from 'next/headers'
import { z } from 'zod'

import type { ActionResult } from '@/lib/action-result'
import { createAdminClient } from '@/lib/supabase/admin'
import { grantGiftAccess, verifyGiftPin } from '@/lib/gift-access'
import {
  beginGiftVisit,
  checkGiftAnswer,
  getGiftExperienceBySlug,
  getGiftQuestion,
  getGiftVisitor,
  recordGiftMilestone,
  recordGiftQuiz,
  recordGiftResponse,
  type GiftExperienceRecord,
  type GiftQuestionRecord,
} from '@/lib/gift-store'
import { checkRateLimit } from '@/lib/rate-limit'
import { visitorNameSchema } from '@/lib/validation'

async function clientIp(): Promise<string> {
  const store = await headers()
  const forwarded = store.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || store.get('x-real-ip') || 'local'
}

function tooMany(retryAfterSeconds: number): ActionResult {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60))
  return {
    ok: false,
    error: `That was a lot at once. Please try again in about ${minutes} minute${minutes === 1 ? '' : 's'}.`,
  }
}

const tokenSchema = z.string().trim().min(4).max(64).regex(/^[a-z0-9-]+$/)
const visitorIdSchema = z.string().uuid()
const NOT_FOUND = 'This gift link is no longer active.'

async function liveGift(token: string): Promise<GiftExperienceRecord | null> {
  const experience = await getGiftExperienceBySlug(token)
  if (!experience || experience.status !== 'published') return null
  return experience
}

/* ------------------------------- Begin visit ------------------------------ */

const beginSchema = z.object({
  token: tokenSchema,
  visitorId: visitorIdSchema,
  name: visitorNameSchema,
})

export async function beginGiftVisitAction(input: unknown): Promise<ActionResult> {
  const parsed = beginSchema.safeParse(input)

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Please enter your name.',
    }
  }

  const limit = checkRateLimit(`gift-begin:${await clientIp()}`, 120, 10 * 60 * 1000)
  if (!limit.allowed) return tooMany(limit.retryAfterSeconds)

  const experience = await liveGift(parsed.data.token)
  if (!experience) return { ok: false, error: NOT_FOUND }

  try {
    await beginGiftVisit(experience.id, parsed.data.visitorId, parsed.data.name)
    return { ok: true }
  } catch {
    return {
      ok: false,
      error: 'We couldn’t save your visit just now. Please try again.',
    }
  }
}

/* ------------------------------- Quiz result ------------------------------ */

const quizSchema = z
  .object({
    token: tokenSchema,
    visitorId: visitorIdSchema,
    score: z.number().int().min(0).max(50),
    total: z.number().int().min(1).max(50),
  })
  .refine((value) => value.score <= value.total, {
    message: 'That score does not add up.',
  })

export async function recordGiftQuizAction(input: unknown): Promise<ActionResult> {
  const parsed = quizSchema.safeParse(input)

  if (!parsed.success) {
    return { ok: false, error: 'That score could not be saved.' }
  }

  const limit = checkRateLimit(`gift-quiz:${await clientIp()}`, 90, 10 * 60 * 1000)
  if (!limit.allowed) return tooMany(limit.retryAfterSeconds)

  const experience = await liveGift(parsed.data.token)
  if (!experience) return { ok: false, error: NOT_FOUND }

  try {
    const visitor = await getGiftVisitor(experience.id, parsed.data.visitorId)

    if (!visitor) {
      return { ok: false, error: 'Please open the gift again.' }
    }

    await recordGiftQuiz(
      experience.id,
      parsed.data.visitorId,
      parsed.data.score,
      parsed.data.total,
    )

    return { ok: true }
  } catch {
    return { ok: false, error: 'Your score could not be saved.' }
  }
}

/* -------------------------------- Milestone ------------------------------- */

const milestoneSchema = z.object({
  token: tokenSchema,
  visitorId: visitorIdSchema,
  milestone: z.enum(['film', 'completed']),
})

export async function recordGiftMilestoneAction(input: unknown): Promise<ActionResult> {
  const parsed = milestoneSchema.safeParse(input)

  if (!parsed.success) {
    return { ok: false, error: 'That moment could not be saved.' }
  }

  const limit = checkRateLimit(`gift-milestone:${await clientIp()}`, 120, 10 * 60 * 1000)
  if (!limit.allowed) return tooMany(limit.retryAfterSeconds)

  const experience = await liveGift(parsed.data.token)
  if (!experience) return { ok: false, error: NOT_FOUND }

  try {
    const visitor = await getGiftVisitor(experience.id, parsed.data.visitorId)

    if (!visitor) {
      return { ok: false, error: 'Please open the gift again.' }
    }

    const saved = await recordGiftMilestone(
      experience.id,
      parsed.data.visitorId,
      parsed.data.milestone,
    )

    if (!saved) {
      return { ok: false, error: 'That moment could not be saved.' }
    }

    return { ok: true }
  } catch {
    return { ok: false, error: 'That moment could not be saved.' }
  }
}

/* ------------------------------- Quiz answers ----------------------------- */

const answerSchema = z.object({
  token: tokenSchema,
  visitorId: visitorIdSchema,
  questionId: z.string().min(1).max(80),
  response: z.string().trim().min(1, 'Choose or write an answer first.').max(300),
})

export async function answerGiftQuestionAction(
  input: unknown,
): Promise<ActionResult<{ correct: boolean }>> {
  const parsed = answerSchema.safeParse(input)

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'That answer could not be saved.',
    }
  }

  const limit = checkRateLimit(`gift-answer:${await clientIp()}`, 240, 10 * 60 * 1000)
  if (!limit.allowed) return tooMany(limit.retryAfterSeconds)

  const experience = await liveGift(parsed.data.token)
  if (!experience) return { ok: false, error: NOT_FOUND }

  try {
    const question: GiftQuestionRecord | null = await getGiftQuestion(
      experience.id,
      parsed.data.questionId,
    )

    if (!question || !question.active) {
      return {
        ok: false,
        error: 'That question is no longer part of this gift.',
      }
    }

    const visitor = await getGiftVisitor(experience.id, parsed.data.visitorId)

    if (!visitor) {
      return { ok: false, error: 'Please open the gift again.' }
    }

    const result = checkGiftAnswer(question, parsed.data.response)

    const saved = await recordGiftResponse(
      experience.id,
      parsed.data.visitorId,
      question.id,
      result.stored,
      result.correct,
    )

    if (!saved) {
      return { ok: false, error: 'That answer could not be saved.' }
    }

    return {
      ok: true,
      data: { correct: result.correct },
    }
  } catch {
    return { ok: false, error: 'That answer could not be saved.' }
  }
}

/* --------------------------------- Wishes --------------------------------- */

const wishInputSchema = z.object({
  token: tokenSchema,
  visitorId: visitorIdSchema,
  name: visitorNameSchema,
  message: z
    .string()
    .trim()
    .min(5, 'A message needs at least a few words.')
    .max(320, 'Please keep messages to 320 characters or fewer.'),
})

export async function submitGiftWishAction(
  input: unknown,
): Promise<ActionResult<{ id: string }>> {
  const parsed = wishInputSchema.safeParse(input)

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Please review your message.',
    }
  }

  const ip = await clientIp()

  const ipLimit = checkRateLimit(`gift-wish-ip:${ip}`, 20, 60 * 60 * 1000)
  if (!ipLimit.allowed) return tooMany(ipLimit.retryAfterSeconds)

  const visitorLimit = checkRateLimit(
    `gift-wish-visitor:${parsed.data.visitorId}`,
    6,
    60 * 60 * 1000,
  )

  if (!visitorLimit.allowed) return tooMany(visitorLimit.retryAfterSeconds)

  const experience = await liveGift(parsed.data.token)
  if (!experience) return { ok: false, error: NOT_FOUND }

  try {
    const visitor = await getGiftVisitor(experience.id, parsed.data.visitorId)

    if (!visitor) {
      return { ok: false, error: 'Please open the gift again.' }
    }

    const supabase = createAdminClient()

    const { data: wish, error } = await supabase
      .from('wishes')
      .insert({
        name: parsed.data.name,
        message: parsed.data.message,
        approved: false,
        experience_id: experience.id,
      })
      .select('id')
      .single()

    if (error || !wish) {
      throw error ?? new Error('Wish was not saved.')
    }

    return {
      ok: true,
      message: 'Thank you — your message is waiting for a nod from the host.',
      data: { id: wish.id },
    }
  } catch {
    return {
      ok: false,
      error: 'We couldn’t send your message just now. Please try again.',
    }
  }
}

/* ------------------------------- PIN unlock ------------------------------- */

const unlockSchema = z.object({
  token: tokenSchema,
  pin: z.string().trim().regex(/^\d{4,8}$/, 'Enter the 4 to 8 digit PIN.'),
})

export async function unlockGiftAction(input: unknown): Promise<ActionResult> {
  const parsed = unlockSchema.safeParse(input)

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Enter the PIN.',
    }
  }

  const limit = checkRateLimit(`gift-unlock:${await clientIp()}`, 8, 10 * 60 * 1000)
  if (!limit.allowed) return tooMany(limit.retryAfterSeconds)

  const experience = await getGiftExperienceBySlug(parsed.data.token)

  if (!experience || experience.status !== 'published') {
    return { ok: false, error: NOT_FOUND }
  }

  if (!experience.accessPinHash) {
    await grantGiftAccess(experience)
    return { ok: true }
  }

  if (!verifyGiftPin(parsed.data.pin, experience.accessPinHash)) {
    return {
      ok: false,
      error: 'That PIN doesn’t seem right. Please try again.',
    }
  }

  await grantGiftAccess(experience)
  return { ok: true, message: 'Unlocked.' }
}