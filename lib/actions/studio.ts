'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { SESSION_EXPIRED, type ActionResult } from '@/lib/action-result'
import { getAdminSession } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import type { MediaItem } from '@/lib/content'
import {
  createMedia,
  createQuestion,
  createScene,
  deleteMediaRecord,
  deleteQuestion,
  deleteScene,
  deleteWish,
  getMedia,
  getMediaUsage,
  getQuestion,
  getScene,
  getSettings,
  moveQuestion,
  moveScene,
  setWishApproved,
  updateQuestion,
  updateScene,
  updateSettings,
} from '@/lib/supabase/site-store'
import { MediaError, storeUpload } from '@/lib/media'
import {
  cardCopySchema,
  experienceSchema,
  filmCopySchema,
  moveSchema,
  musicSchema,
  questionSchema,
  quizCategoriesSchema,
  sceneSchema,
  wishModerationSchema,
} from '@/lib/validation'

function refreshAll() {
  revalidatePath('/', 'layout')
}

function firstError(error: z.ZodError, fallback: string): string {
  return error.issues[0]?.message ?? fallback
}

async function signedIn(): Promise<boolean> {
  return Boolean(await getAdminSession())
}

/* -------------------------------------------------------------------------- */
/* Experience copy                                                             */
/* -------------------------------------------------------------------------- */

export async function saveExperienceAction(input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = experienceSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error, 'Please review the experience copy.') }

  const current = await getSettings()
  await updateSettings({
    brand: parsed.data.brand,
    welcome: parsed.data.welcome,
    narrative: parsed.data.narrative,
    quizCopy: { ...current.quizCopy, ...parsed.data.quizCopy },
    seo: parsed.data.seo,
  })
  refreshAll()
  return { ok: true, message: 'Welcome experience saved.' }
}

export async function saveQuizCategoriesAction(input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = quizCategoriesSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error, 'Please review the quiz chapters.') }

  const current = await getSettings()
  await updateSettings({ quizCopy: { ...current.quizCopy, categories: parsed.data } })
  refreshAll()
  return { ok: true, message: 'Quiz chapters updated.' }
}

export async function saveFilmCopyAction(input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = filmCopySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error, 'Please review the film wording.') }

  await updateSettings({ filmCopy: parsed.data })
  refreshAll()
  return { ok: true, message: 'Film settings saved.' }
}

export async function saveCardCopyAction(input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = cardCopySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error, 'Please review the card wording.') }

  await updateSettings({ cardCopy: parsed.data })
  refreshAll()
  return { ok: true, message: 'Greeting card saved.' }
}

export async function saveMusicAction(input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = musicSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error, 'Please review the music settings.') }

  await updateSettings({ audio: parsed.data })
  refreshAll()
  return { ok: true, message: 'Music saved.' }
}

/* -------------------------------------------------------------------------- */
/* Quiz questions                                                              */
/* -------------------------------------------------------------------------- */

export async function createQuestionAction(input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = questionSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error, 'Please review the question.') }
  await createQuestion(parsed.data)
  refreshAll()
  return { ok: true, message: 'Question added.' }
}

export async function updateQuestionAction(id: unknown, input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsedId = z.string().min(1).max(80).safeParse(id)
  const parsed = questionSchema.safeParse(input)
  if (!parsedId.success) return { ok: false, error: 'That question could not be found.' }
  if (!parsed.success) return { ok: false, error: firstError(parsed.error, 'Please review the question.') }
  const updated = await updateQuestion(parsedId.data, parsed.data)
  if (!updated) return { ok: false, error: 'That question no longer exists.' }
  refreshAll()
  return { ok: true, message: 'Question saved.' }
}

export async function deleteQuestionAction(id: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = z.string().min(1).max(80).safeParse(id)
  if (!parsed.success) return { ok: false, error: 'That question could not be found.' }
  if (!await deleteQuestion(parsed.data)) return { ok: false, error: 'That question no longer exists.' }
  refreshAll()
  return { ok: true, message: 'Question removed.' }
}

export async function moveQuestionAction(input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = moveSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'That question could not be moved.' }
  if (!await getQuestion(parsed.data.id)) return { ok: false, error: 'That question no longer exists.' }
  await moveQuestion(parsed.data.id, parsed.data.direction)
  refreshAll()
  return { ok: true }
}

/* -------------------------------------------------------------------------- */
/* Film scenes                                                                 */
/* -------------------------------------------------------------------------- */

export async function createSceneAction(input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = sceneSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstError(parsed.error, 'Please review the scene.') }
  await createScene(parsed.data)
  refreshAll()
  return { ok: true, message: 'Scene added to the film.' }
}

export async function updateSceneAction(id: unknown, input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsedId = z.string().min(1).max(80).safeParse(id)
  const parsed = sceneSchema.safeParse(input)
  if (!parsedId.success) return { ok: false, error: 'That scene could not be found.' }
  if (!parsed.success) return { ok: false, error: firstError(parsed.error, 'Please review the scene.') }
  const updated = await updateScene(parsedId.data, parsed.data)
  if (!updated) return { ok: false, error: 'That scene no longer exists.' }
  refreshAll()
  return { ok: true, message: 'Scene saved.' }
}

export async function deleteSceneAction(id: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = z.string().min(1).max(80).safeParse(id)
  if (!parsed.success) return { ok: false, error: 'That scene could not be found.' }
  if (!await deleteScene(parsed.data)) return { ok: false, error: 'That scene no longer exists.' }
  refreshAll()
  return { ok: true, message: 'Scene removed from the film.' }
}

export async function moveSceneAction(input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = moveSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'That scene could not be moved.' }
  if (!await getScene(parsed.data.id)) return { ok: false, error: 'That scene no longer exists.' }
  await moveScene(parsed.data.id, parsed.data.direction)
  refreshAll()
  return { ok: true }
}

/* -------------------------------------------------------------------------- */
/* Media library                                                               */
/* -------------------------------------------------------------------------- */

export async function uploadMediaAction(formData: FormData): Promise<ActionResult<MediaItem>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const file = formData.get('file')
  if (!(file instanceof File)) return { ok: false, error: 'Choose a file to upload.' }

  try {
    const stored = await storeUpload(file)
    const item = await createMedia(stored)
    refreshAll()
    return { ok: true, message: `${item.originalName} uploaded.`, data: item }
  } catch (error) {
    if (error instanceof MediaError) return { ok: false, error: error.message }
    return { ok: false, error: 'The upload could not be saved. Please try again.' }
  }
}

export async function deleteMediaAction(id: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }

  const parsed = z.string().uuid().safeParse(id)
  if (!parsed.success) return { ok: false, error: 'That file could not be found.' }

  const item = await getMedia(parsed.data)
  if (!item) return { ok: false, error: 'That file is already gone.' }

  const usage = await getMediaUsage(item.url)
  if (usage.length > 0) {
    return {
      ok: false,
      error: `This file is still in use: ${usage.join(', ')}. Replace it there first.`,
    }
  }

  try {
    const supabase = createAdminClient()
    const { error: storageError } = await supabase.storage
      .from('everlight-media')
      .remove([`media/${item.filename}`])

    if (storageError) throw storageError

    await deleteMediaRecord(item.id)
    refreshAll()

    return { ok: true, message: 'File deleted.' }
  } catch {
    return {
      ok: false,
      error: 'The file could not be deleted from storage. Please try again.',
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Family wishes                                                               */
/* -------------------------------------------------------------------------- */

export async function moderateWishAction(input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = wishModerationSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'That wish could not be updated.' }
  if (!await setWishApproved(parsed.data.id, parsed.data.approved)) return { ok: false, error: 'That wish no longer exists.' }
  refreshAll()
  return { ok: true, message: parsed.data.approved ? 'Wish published to the wall.' : 'Wish hidden from the wall.' }
}

export async function deleteWishAction(id: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = z.string().uuid().safeParse(id)
  if (!parsed.success) return { ok: false, error: 'That wish could not be found.' }
  if (!await deleteWish(parsed.data)) return { ok: false, error: 'That wish no longer exists.' }
  refreshAll()
  return { ok: true, message: 'Wish deleted.' }
}
