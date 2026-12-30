'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'

import { SESSION_EXPIRED, type ActionResult } from '@/lib/action-result'
import { getAdminSession } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  GIFT_TEMPLATES,
  SECTION_DEFS,
  SECTION_TYPES,
  sanitizeTheme,
  templateById,
  type FilmLayout,
  type FilmTransition,
  type GiftTheme,
  type MediaKind,
  type MemoryItem,
  type MusicTransition,
  type MusicType,
  type SectionBackground,
  type SectionAnimation,
  type SectionConfig,
  type SectionContent,
  type SectionType,
} from '@/lib/gift-content'
import { GiftMediaError, storeGiftUpload } from '@/lib/gift-media'
import { hashGiftPin, validateGiftPin } from '@/lib/gift-access'
import {
  addGiftMedia,
  createGiftExperience,
  createGiftQuestion,
  createGiftSection,
  deleteGiftExperience,
  deleteGiftMediaRecord,
  deleteGiftQuestion,
  deleteGiftSection,
  duplicateGiftExperience,
  duplicateGiftSection,
  getGiftExperience,
  getGiftMedia,
  getGiftQuestion,
  getGiftSection,
  giftMediaUsage,
  listGiftMedia,
  moveGiftQuestion,
  moveGiftSection,
  reorderGiftMedia,
  reorderGiftQuestions,
  reorderGiftSections,
  rotateGiftSlug,
  saveGiftMusic,
  setGiftCover,
  setGiftPinHash,
  setGiftStatus,
  updateGiftExperience,
  updateGiftMedia,
  updateGiftQuestion,
  updateGiftSection,
  updateGiftTheme,
  type GiftMediaRecord,
  type GiftMusicRecord,
  type GiftSectionRecord,
} from '@/lib/gift-store'
import { getAdminDetail } from '@/lib/gift-view'
import type { AdminDetail } from '@/components/studio/gifts/types'
import type { ExperienceStatus } from '@/lib/gift-content'

/* -------------------------------------------------------------------------- */
/* Guards & helpers                                                            */
/* -------------------------------------------------------------------------- */

class InputError extends Error {}

async function signedIn(): Promise<boolean> {
  return Boolean(await getAdminSession())
}

function fail(error: unknown, fallback: string): ActionResult {
  if (error instanceof InputError) return { ok: false, error: error.message }
  if (error instanceof GiftMediaError) return { ok: false, error: error.message }
  console.log('[v0] Gift action failed:', error instanceof Error ? error.message : error)
  return { ok: false, error: fallback }
}

function refresh() {
  revalidatePath('/studio', 'layout')
}

function firstIssue(error: z.ZodError, fallback: string): string {
  return error.issues[0]?.message ?? fallback
}

const idSchema = z.string().uuid('That record could not be found.')

function requireId(value: unknown, label = 'That record could not be found.'): string {
  const parsed = idSchema.safeParse(value)
  if (!parsed.success) throw new InputError(label)
  return parsed.data
}

async function requireExperience(value: unknown) {
  const id = requireId(value, 'That experience could not be found.')
  const experience = await getGiftExperience(id)
  if (!experience) throw new InputError('That experience no longer exists.')
  return experience
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback
}

function clampNumber(value: unknown, fallback: number, min: number, max: number): number {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.min(max, Math.max(min, number))
}

const MEDIA_EXT = '(?:jpg|jpeg|png|webp|gif|avif|mp4|webm|mp3|m4a|wav|ogg)'
const BUILTIN_AUDIO = [/^\/media\/music\/[A-Za-z0-9._/-]+\.mp3$/]

function assetPattern(experienceId: string): RegExp {
  return new RegExp(`^/api/gift-media/${experienceId}/[0-9a-f-]{36}\\.${MEDIA_EXT}$`, 'i')
}

function cleanAssetUrl(experienceId: string, value: unknown, allowedUrls: Set<string>, allowEmpty: boolean): string {
  const url = typeof value === 'string' ? value.trim() : ''
  if (!url) {
    if (allowEmpty) return ''
    throw new InputError('Choose a file from this experience’s media library.')
  }
  if (allowedUrls.has(url) && assetPattern(experienceId).test(url)) return url
  if (BUILTIN_AUDIO.some((pattern) => pattern.test(url)) && !url.includes('..')) return url
  throw new InputError('That media file does not belong to this experience.')
}

/* -------------------------------------------------------------------------- */
/* Experience details                                                          */
/* -------------------------------------------------------------------------- */

export async function loadExperienceEditorAction(id: unknown): Promise<ActionResult<AdminDetail>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  const parsed = idSchema.safeParse(id)
  if (!parsed.success) return { ok: false, error: 'That experience could not be found.' }
  const detail = await getAdminDetail(parsed.data)
  if (!detail) return { ok: false, error: 'That experience no longer exists.' }
  return { ok: true, data: detail }
}

const detailsSchema = z.object({
  recipientName: z.string().trim().min(1, 'Recipient’s full name is required.').max(80, 'That name is too long.'),
  preferredName: z.string().trim().max(60, 'That preferred name is too long.'),
  occasion: z.string().trim().min(1, 'Choose an occasion.').max(60),
  customOccasion: z.string().trim().max(60).optional().default(''),
  relationship: z.string().trim().max(80, 'That relationship is too long.'),
  giftTitle: z.string().trim().min(1, 'Give this gift a title.').max(100, 'That title is too long.'),
  description: z.string().trim().max(600, 'That description is too long.'),
  recipientEmail: z
    .string()
    .trim()
    .max(200)
    .refine((value) => value === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value), 'Enter a valid email address.'),
  senderName: z.string().trim().max(80, 'That sender name is too long.'),
  newYearGoal: z.string().trim().max(300, 'Keep the goal to 300 characters or fewer.'),
})

const createSchema = detailsSchema.extend({
  template: z.string().refine((value) => GIFT_TEMPLATES.some((template) => template.id === value), 'Choose a template.'),
})

function resolveDetails(data: z.infer<typeof detailsSchema>) {
  const occasion = data.occasion === 'Custom occasion' ? data.customOccasion.trim() : data.occasion
  if (!occasion) throw new InputError('Name the occasion for this gift.')
  return {
    recipientName: data.recipientName,
    preferredName: data.preferredName,
    occasion,
    relationship: data.relationship,
    giftTitle: data.giftTitle,
    description: data.description,
    recipientEmail: data.recipientEmail,
    senderName: data.senderName,
    newYearGoal: data.newYearGoal,
  }
}

export async function createExperienceAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const raw = formData.get('payload')
    if (typeof raw !== 'string') throw new InputError('Please fill in the recipient details.')
    let json: unknown
    try {
      json = JSON.parse(raw)
    } catch {
      throw new InputError('Please fill in the recipient details.')
    }
    const parsed = createSchema.safeParse(json)
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, 'Please review the recipient details.') }
    const details = resolveDetails(parsed.data)

    const experience = await createGiftExperience({ ...details, template: parsed.data.template })

    const cover = formData.get('cover')
    if (cover instanceof File && cover.size > 0) {
      const kind: MediaKind = 'image'
      const stored = await storeGiftUpload(cover, kind)
      await addGiftMedia({
        experienceId: experience.id,
        filename: stored.filename,
        kind: stored.kind,
        mime: stored.mime,
        size: stored.size,
        originalName: stored.originalName,
        caption: '',
        description: '',
      })
    }

    refresh()
    return { ok: true, message: `${templateById(parsed.data.template).name} draft created for ${experience.preferredName}.`, data: { id: experience.id } }
  } catch (error) {
    return fail(error, 'The experience could not be created. Please try again.')
  }
}

export async function updateExperienceAction(id: unknown, input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(id)
    const parsed = detailsSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, 'Please review the details.') }
    await updateGiftExperience(experience.id, resolveDetails(parsed.data))
    refresh()
    return { ok: true, message: 'Experience details saved.' }
  } catch (error) {
    return fail(error, 'The details could not be saved.')
  }
}

const statusSchema = z.enum(['draft', 'published', 'archived'])

export async function setExperienceStatusAction(id: unknown, status: unknown): Promise<ActionResult<{ status: ExperienceStatus }>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(id)
    const parsed = statusSchema.safeParse(status)
    if (!parsed.success) throw new InputError('That status is not valid.')
    const next = parsed.data
    const updated = await setGiftStatus(experience.id, next)
    if (!updated) throw new InputError('That experience no longer exists.')
    refresh()
    const message =
      next === 'published'
        ? 'Published — the private link is now live.'
        : next === 'archived'
          ? 'Archived. Its link no longer opens for visitors.'
          : 'Moved back to drafts. Its link is paused until you publish again.'
    return { ok: true, message, data: { status: next } }
  } catch (error) {
    return fail(error, 'The status could not be changed.')
  }
}

export async function duplicateExperienceAction(id: unknown): Promise<ActionResult<{ id: string }>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(id)
    const copy = await duplicateGiftExperience(experience.id)
    if (!copy) throw new InputError('That experience could not be duplicated.')
    refresh()
    return { ok: true, message: `A private copy for ${copy.preferredName} was created as a draft.`, data: { id: copy.id } }
  } catch (error) {
    return fail(error, 'The experience could not be duplicated.')
  }
}

export async function deleteExperienceAction(id: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(id)
    const removed = await deleteGiftExperience(experience.id)
    if (!removed) throw new InputError('That experience no longer exists.')
    refresh()
    return { ok: true, message: `${experience.preferredName}’s gift and its uploaded files were deleted.` }
  } catch (error) {
    return fail(error, 'The experience could not be deleted.')
  }
}

export async function rotateExperienceLinkAction(id: unknown): Promise<ActionResult<{ slug: string }>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(id)
    const updated = await rotateGiftSlug(experience.id)
    if (!updated) throw new InputError('That experience no longer exists.')
    refresh()
    return { ok: true, message: 'A new private link was generated. The previous link no longer works.', data: { slug: updated.slug } }
  } catch (error) {
    return fail(error, 'The link could not be reset.')
  }
}

export async function setExperiencePinAction(id: unknown, pin: unknown): Promise<ActionResult<{ protected: boolean }>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(id)
    if (pin === null || pin === '') {
      await setGiftPinHash(experience.id, null)
      refresh()
      return { ok: true, message: 'PIN protection removed.', data: { protected: false } }
    }
    if (typeof pin !== 'string') throw new InputError('Enter a 4 to 8 digit PIN.')
    const problem = validateGiftPin(pin.trim())
    if (problem) throw new InputError(problem)
    await setGiftPinHash(experience.id, hashGiftPin(pin.trim()))
    refresh()
    return { ok: true, message: 'PIN protection is on. Visitors will enter the PIN before the gift opens.', data: { protected: true } }
  } catch (error) {
    return fail(error, 'The PIN could not be updated.')
  }
}

export async function setExperienceCoverAction(id: unknown, mediaId: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(id)
    const next = mediaId === null || mediaId === '' ? null : requireId(mediaId, 'That photo could not be found.')
    if (!await setGiftCover(experience.id, next)) throw new InputError('Only a photo from this experience can be its cover.')
    refresh()
    return { ok: true, message: next ? 'Cover photo updated.' : 'Cover photo cleared.' }
  } catch (error) {
    return fail(error, 'The cover photo could not be updated.')
  }
}

/* -------------------------------------------------------------------------- */
/* Media                                                                       */
/* -------------------------------------------------------------------------- */

export async function uploadExperienceMediaAction(
  experienceId: unknown,
  formData: FormData,
): Promise<ActionResult<{ item: GiftMediaRecord }>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const file = formData.get('file')
    if (!(file instanceof File)) throw new InputError('Choose a file to upload.')
    const hintRaw = formData.get('kind')
    const hint: MediaKind = hintRaw === 'video' || hintRaw === 'audio' ? hintRaw : 'image'
    const existingMedia = await listGiftMedia(experience.id)
    if (hint === 'image' && existingMedia.filter((item) => item.kind === 'image').length >= 10) {
      throw new InputError('This gift is limited to 10 photos. Remove a photo before adding another.')
    }
    if (hint === 'video' && existingMedia.some((item) => item.kind === 'video')) {
      throw new InputError('This gift can have only one video. Remove the existing video before adding another.')
    }
    const stored = await storeGiftUpload(file, hint)
    const item = await addGiftMedia({
      experienceId: experience.id,
      filename: stored.filename,
      kind: stored.kind,
      mime: stored.mime,
      size: stored.size,
      originalName: stored.originalName,
      caption: '',
      description: '',
    })
    refresh()
    return { ok: true, message: `${item.originalName} uploaded.`, data: { item } }
  } catch (error) {
    return fail(error, 'The upload could not be saved. Please try again.')
  }
}

const mediaPatchSchema = z.object({
  caption: z.string().trim().max(240, 'Keep captions to 240 characters or fewer.'),
  description: z.string().trim().max(800, 'Keep descriptions to 800 characters or fewer.'),
})

export async function updateExperienceMediaAction(experienceId: unknown, mediaId: unknown, input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const id = requireId(mediaId, 'That file could not be found.')
    const parsed = mediaPatchSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, 'Please review the caption.') }
    const updated = updateGiftMedia(experience.id, id, parsed.data)
    if (!updated) throw new InputError('That file no longer exists.')
    refresh()
    return { ok: true, message: 'Caption saved.' }
  } catch (error) {
    return fail(error, 'The caption could not be saved.')
  }
}

export async function deleteExperienceMediaAction(experienceId: unknown, mediaId: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const id = requireId(mediaId, 'That file could not be found.')
    const item = await getGiftMedia(experience.id, id)
    if (!item) throw new InputError('That file is already gone.')
    const usage = await giftMediaUsage(experience.id, item.url)
    if (usage.length > 0) {
      throw new InputError(`This file is still in use (${usage.slice(0, 2).join(', ')}). Remove it from there first.`)
    }
    await deleteGiftMediaRecord(experience.id, id)
    refresh()
    return { ok: true, message: `${item.originalName} deleted.` }
  } catch (error) {
    return fail(error, 'The file could not be deleted.')
  }
}

const idListSchema = z.array(z.string().uuid()).max(300)

export async function reorderExperienceMediaAction(experienceId: unknown, ids: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const parsed = idListSchema.safeParse(ids)
    if (!parsed.success) throw new InputError('That new order could not be saved.')
    if (!await reorderGiftMedia(experience.id, parsed.data)) throw new InputError('Those files could not be found.')
    refresh()
    return { ok: true }
  } catch (error) {
    return fail(error, 'The new order could not be saved.')
  }
}

/* -------------------------------------------------------------------------- */
/* Sections                                                                    */
/* -------------------------------------------------------------------------- */

function sanitizeMemoryItems(raw: unknown, allowedUrls: Set<string>, experienceId: string): MemoryItem[] {
  if (!Array.isArray(raw)) return []
  if (raw.length > 80) throw new InputError('Please keep memories to 80 items or fewer.')
  return raw.filter(isPlainObject).map((item, index) => ({
    id: text(item.id, 64) || `memory-${index}-${Date.now()}`,
    title: text(item.title, 120),
    dateLabel: text(item.dateLabel, 40),
    text: text(item.text, 1200),
    imageUrl: item.imageUrl ? cleanAssetUrl(experienceId, item.imageUrl, allowedUrls, true) : '',
  }))
}

function sanitizeScenes(raw: unknown, allowedUrls: Set<string>, experienceId: string) {
  if (!Array.isArray(raw)) return []
  if (raw.length > 80) throw new InputError('Please keep the film to 80 scenes or fewer.')
  return raw.filter(isPlainObject).map((item, index) => {
    const mediaKind = pick(item.mediaKind, ['image', 'video', 'quote'] as const, 'image')
    const layout = pick(
      item.layout,
      ['full', 'polaroid', 'strip', 'collage', 'split', 'video', 'quote'] as const,
      mediaKind === 'quote' ? 'quote' : mediaKind === 'video' ? 'video' : 'full',
    )
    const mediaUrl = mediaKind === 'quote' ? cleanAssetUrl(experienceId, item.mediaUrl, allowedUrls, true) : cleanAssetUrl(experienceId, item.mediaUrl, allowedUrls, false)
    const duration = item.duration === null || item.duration === undefined || item.duration === '' ? null : Math.round(clampNumber(item.duration, 6, 3, 30))
    return {
      id: text(item.id, 64) || `scene-${index}-${Date.now()}`,
      mediaUrl,
      mediaKind,
      layout,
      eyebrow: text(item.eyebrow, 60),
      title: text(item.title, 140),
      caption: text(item.caption, 700),
      verse: text(item.verse, 500),
      reference: text(item.reference, 100),
      duration,
    }
  })
}

function sanitizeSectionContent(type: SectionType, raw: unknown, experienceId: string, allowedUrls: Set<string>): SectionContent {
  if (!isPlainObject(raw)) throw new InputError('That section content is not valid.')
  if (JSON.stringify(raw).length > 120_000) throw new InputError('That section is too large to save.')
  const output: SectionContent = {}
  for (const field of SECTION_DEFS[type].fields) {
    const value = raw[field.key]
    output[field.key] = typeof value === 'string' ? value.trim().slice(0, field.max ?? 2000) : ''
  }
  if (type === 'memories') output.items = sanitizeMemoryItems(raw.items, allowedUrls, experienceId)
  if (type === 'film') output.scenes = sanitizeScenes(raw.scenes, allowedUrls, experienceId)
  return output
}

function sanitizeSectionConfig(
  type: SectionType,
  raw: unknown,
  mediaIds: Set<string>,
): SectionConfig {
  const source = isPlainObject(raw) ? raw : {}
  const config: SectionConfig = {
    background: pick(source.background, ['base', 'alt', 'paper', 'accent'] as const, 'base') as SectionBackground,
    animation: pick(source.animation, ['rise', 'fade', 'zoom', 'slide'] as const, 'rise') as SectionAnimation,
  }
  if (type === 'gallery' || type === 'videos') {
    config.layout = type === 'gallery' ? pick(source.layout, ['grid', 'mosaic', 'film'] as const, 'grid') : pick(source.layout, ['feature', 'grid'] as const, 'feature')
    if (source.mediaIds === null || source.mediaIds === undefined) {
      config.mediaIds = null
    } else if (Array.isArray(source.mediaIds)) {
      config.mediaIds = Array.from(new Set(source.mediaIds.filter((id): id is string => typeof id === 'string' && mediaIds.has(id)))).slice(0, 300)
    } else {
      config.mediaIds = null
    }
  }
  if (type === 'film') {
    config.sceneDuration = Math.round(clampNumber(source.sceneDuration, 6, 3, 20))
    config.transition = pick(source.transition, ['fade', 'slide', 'zoom'] as const, 'fade') as FilmTransition
    config.layout = pick(
      source.layout,
      ['full', 'polaroid', 'strip', 'collage', 'split', 'video', 'quote'] as const,
      'full',
    ) as FilmLayout
  }
  return config
}

async function ownedUrls(experienceId: string): Promise<{ allowed: Set<string>; ids: Set<string> }> {
  const media = await listGiftMedia(experienceId)
  return { allowed: new Set(media.map((item) => item.url)), ids: new Set(media.map((item) => item.id)) }
}

export async function createExperienceSectionAction(
  experienceId: unknown,
  type: unknown,
): Promise<ActionResult<{ section: GiftSectionRecord }>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const parsedType = z.enum(SECTION_TYPES).safeParse(type)
    if (!parsedType.success) throw new InputError('That section type is not available.')
    const section = await createGiftSection(experience.id, parsedType.data)
    refresh()
    return { ok: true, message: `${SECTION_DEFS[parsedType.data].label} added.`, data: { section } }
  } catch (error) {
    return fail(error, 'The section could not be added.')
  }
}

export async function updateExperienceSectionAction(experienceId: unknown, sectionId: unknown, patch: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const id = requireId(sectionId, 'That section could not be found.')
    const current = await getGiftSection(experience.id, id)
    if (!current) throw new InputError('That section no longer exists.')
    if (!isPlainObject(patch)) throw new InputError('That section update is not valid.')

    const { allowed, ids } = await ownedUrls(experience.id)
    const next = {
      title: patch.title !== undefined ? text(patch.title, 80) : undefined,
      content: patch.content !== undefined ? sanitizeSectionContent(current.type, patch.content, experience.id, allowed) : undefined,
      config: patch.config !== undefined ? sanitizeSectionConfig(current.type, patch.config, ids) : undefined,
      active: typeof patch.active === 'boolean' ? patch.active : undefined,
    }
    const updated = await updateGiftSection(experience.id, id, next)
    if (!updated) throw new InputError('That section no longer exists.')
    refresh()
    return { ok: true, message: 'Section saved.' }
  } catch (error) {
    return fail(error, 'The section could not be saved.')
  }
}

export async function duplicateExperienceSectionAction(
  experienceId: unknown,
  sectionId: unknown,
): Promise<ActionResult<{ section: GiftSectionRecord }>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const id = requireId(sectionId, 'That section could not be found.')
    const copy = await duplicateGiftSection(experience.id, id)
    if (!copy) throw new InputError('That section no longer exists.')
    refresh()
    return { ok: true, message: 'Section duplicated.', data: { section: copy } }
  } catch (error) {
    return fail(error, 'The section could not be duplicated.')
  }
}

export async function deleteExperienceSectionAction(experienceId: unknown, sectionId: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const id = requireId(sectionId, 'That section could not be found.')
    if (!await deleteGiftSection(experience.id, id)) throw new InputError('That section no longer exists.')
    refresh()
    return { ok: true, message: 'Section removed.' }
  } catch (error) {
    return fail(error, 'The section could not be removed.')
  }
}

export async function moveExperienceSectionAction(experienceId: unknown, sectionId: unknown, direction: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const id = requireId(sectionId, 'That section could not be found.')
    const dir = z.enum(['up', 'down']).safeParse(direction)
    if (!dir.success) throw new InputError('That section could not be moved.')
    await moveGiftSection(experience.id, id, dir.data)
    refresh()
    return { ok: true }
  } catch (error) {
    return fail(error, 'The section could not be moved.')
  }
}

export async function reorderExperienceSectionsAction(experienceId: unknown, ids: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const parsed = idListSchema.safeParse(ids)
    if (!parsed.success) throw new InputError('That new order could not be saved.')
    if (!await reorderGiftSections(experience.id, parsed.data)) throw new InputError('Those sections could not be found.')
    refresh()
    return { ok: true }
  } catch (error) {
    return fail(error, 'The new order could not be saved.')
  }
}

/* -------------------------------------------------------------------------- */
/* Questions                                                                   */
/* -------------------------------------------------------------------------- */

const questionSchema = z
  .object({
    kind: z.enum(['quiz', 'riddle']),
    prompt: z.string().trim().min(3, 'Write the question.').max(300, 'Keep questions to 300 characters or fewer.'),
    options: z.array(z.string().trim()).max(4),
    correctIndex: z.number().int().min(0).max(3),
    correctAnswer: z.string().trim().max(120),
    note: z.string().trim().max(500, 'Keep notes to 500 characters or fewer.'),
    active: z.boolean(),
  })
  .superRefine((value, ctx) => {
    if (value.kind === 'quiz') {
      if (value.options.length !== 4 || value.options.some((option) => !option)) {
        ctx.addIssue({ code: 'custom', path: ['options'], message: 'A quiz question needs four filled-in answers.' })
        return
      }
      if (value.options.some((option) => option.length > 120)) {
        ctx.addIssue({ code: 'custom', path: ['options'], message: 'Keep answers to 120 characters or fewer.' })
      }
    } else if (!value.correctAnswer) {
      ctx.addIssue({ code: 'custom', path: ['correctAnswer'], message: 'Write the riddle’s answer.' })
    }
  })

export async function createExperienceQuestionAction(experienceId: unknown, input: unknown): Promise<ActionResult<{ id: string }>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const parsed = questionSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, 'Please review the question.') }
    const data = parsed.data
    const question = await createGiftQuestion(experience.id, {
      kind: data.kind,
      prompt: data.prompt,
      options: data.kind === 'quiz' ? data.options : [],
      correctIndex: data.kind === 'quiz' ? data.correctIndex : 0,
      correctAnswer: data.kind === 'riddle' ? data.correctAnswer : '',
      note: data.note,
      active: data.active,
    })
    refresh()
    return { ok: true, message: data.kind === 'quiz' ? 'Quiz question added.' : 'Riddle added.', data: { id: question.id } }
  } catch (error) {
    return fail(error, 'The question could not be added.')
  }
}

export async function updateExperienceQuestionAction(experienceId: unknown, questionId: unknown, input: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const id = requireId(questionId, 'That question could not be found.')
    const parsed = questionSchema.safeParse(input)
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, 'Please review the question.') }
    const data = parsed.data
    const updated = await updateGiftQuestion(experience.id, id, {
      kind: data.kind,
      prompt: data.prompt,
      options: data.kind === 'quiz' ? data.options : [],
      correctIndex: data.kind === 'quiz' ? data.correctIndex : 0,
      correctAnswer: data.kind === 'riddle' ? data.correctAnswer : '',
      note: data.note,
      active: data.active,
    })
    if (!updated) throw new InputError('That question no longer exists.')
    refresh()
    return { ok: true, message: 'Question saved.' }
  } catch (error) {
    return fail(error, 'The question could not be saved.')
  }
}

export async function deleteExperienceQuestionAction(experienceId: unknown, questionId: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const id = requireId(questionId, 'That question could not be found.')
    if (!await deleteGiftQuestion(experience.id, id)) throw new InputError('That question no longer exists.')
    refresh()
    return { ok: true, message: 'Question removed.' }
  } catch (error) {
    return fail(error, 'The question could not be removed.')
  }
}

export async function moveExperienceQuestionAction(experienceId: unknown, questionId: unknown, direction: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const id = requireId(questionId, 'That question could not be found.')
    const dir = z.enum(['up', 'down']).safeParse(direction)
    if (!dir.success) throw new InputError('That question could not be moved.')
    if (!await getGiftQuestion(experience.id, id)) throw new InputError('That question no longer exists.')
    await moveGiftQuestion(experience.id, id, dir.data)
    refresh()
    return { ok: true }
  } catch (error) {
    return fail(error, 'The question could not be moved.')
  }
}

export async function reorderExperienceQuestionsAction(experienceId: unknown, ids: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const parsed = idListSchema.safeParse(ids)
    if (!parsed.success) throw new InputError('That new order could not be saved.')
    if (!await reorderGiftQuestions(experience.id, parsed.data)) throw new InputError('Those questions could not be found.')
    refresh()
    return { ok: true }
  } catch (error) {
    return fail(error, 'The new order could not be saved.')
  }
}

/* -------------------------------------------------------------------------- */
/* Music                                                                       */
/* -------------------------------------------------------------------------- */

const musicSchema = z.object({
  tracks: z
    .array(
      z.object({
        type: z.enum(['welcome', 'memory', 'background']),
        url: z.string().trim().max(320),
        title: z.string().trim().max(120),
        volume: z.number().min(0).max(1),
        startAt: z.number().min(0).max(600),
        fadeIn: z.number().min(0).max(10),
        fadeOut: z.number().min(0).max(10),
        transition: z.enum(['crossfade', 'cut']),
      }),
    )
    .max(6),
})

export async function saveExperienceMusicAction(experienceId: unknown, tracks: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const parsed = musicSchema.safeParse({ tracks })
    if (!parsed.success) return { ok: false, error: firstIssue(parsed.error, 'Please review the music settings.') }
    const allowed = new Set((await listGiftMedia(experience.id)).filter((item) => item.kind === 'audio').map((item) => item.url))
    const cleaned: GiftMusicRecord[] = []
    const seen = new Set<MusicType>()
    for (const track of parsed.data.tracks) {
      if (seen.has(track.type)) continue
      seen.add(track.type)
      let url = ''
      if (track.url) {
        if (allowed.has(track.url) && assetPattern(experience.id).test(track.url)) url = track.url
        else if (BUILTIN_AUDIO.some((pattern) => pattern.test(track.url))) url = track.url
        else throw new InputError('Choose a music track uploaded to this experience.')
      }
      cleaned.push({
        type: track.type,
        url,
        title: track.title.slice(0, 120),
        volume: clampNumber(track.volume, 0.8, 0, 1),
        startAt: clampNumber(track.startAt, 0, 0, 600),
        fadeIn: clampNumber(track.fadeIn, 1.2, 0, 10),
        fadeOut: clampNumber(track.fadeOut, 1, 0, 10),
        transition: track.transition as MusicTransition,
      })
    }
    await saveGiftMusic(experience.id, cleaned)
    refresh()
    return { ok: true, message: 'Music settings saved.' }
  } catch (error) {
    return fail(error, 'The music settings could not be saved.')
  }
}

/* -------------------------------------------------------------------------- */
/* Design                                                                      */
/* -------------------------------------------------------------------------- */

export async function saveExperienceThemeAction(experienceId: unknown, theme: unknown): Promise<ActionResult<{ theme: GiftTheme }>> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const clean = sanitizeTheme(theme)
    const updated = await updateGiftTheme(experience.id, clean)
    if (!updated) throw new InputError('That experience no longer exists.')
    refresh()
    return { ok: true, message: 'Design saved. Preview it to see the new look.', data: { theme: updated.theme } }
  } catch (error) {
    return fail(error, 'The design could not be saved.')
  }
}

/* -------------------------------------------------------------------------- */
/* Wishes on a gift's message wall                                             */
/* -------------------------------------------------------------------------- */

export async function moderateExperienceWishAction(experienceId: unknown, wishId: unknown, approved: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const id = requireId(wishId, 'That message could not be found.')
    if (typeof approved !== 'boolean') throw new InputError('That message could not be updated.')
    const { data, error } = await createAdminClient()
      .from('wishes')
      .update({ approved })
      .eq('id', id)
      .eq('experience_id', experience.id)
      .select('id')
      .maybeSingle()
    if (error) throw error
    if (!data) throw new InputError('That message no longer exists for this gift.')
    refresh()
    return { ok: true, message: approved ? 'Message published to the wall.' : 'Message hidden from the wall.' }
  } catch (error) {
    return fail(error, 'The message could not be updated.')
  }
}

export async function deleteExperienceWishAction(experienceId: unknown, wishId: unknown): Promise<ActionResult> {
  if (!(await signedIn())) return { ok: false, error: SESSION_EXPIRED }
  try {
    const experience = await requireExperience(experienceId)
    const id = requireId(wishId, 'That message could not be found.')
    const { data, error } = await createAdminClient()
      .from('wishes')
      .delete()
      .eq('id', id)
      .eq('experience_id', experience.id)
      .select('id')
      .maybeSingle()
    if (error) throw error
    if (!data) throw new InputError('That message no longer exists for this gift.')
    refresh()
    return { ok: true, message: 'Message deleted.' }
  } catch (error) {
    return fail(error, 'The message could not be deleted.')
  }
}