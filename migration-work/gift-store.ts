import 'server-only'

import { randomBytes, randomUUID } from 'node:crypto'
import { copyFile, unlink } from 'node:fs/promises'
import path from 'node:path'

import { getDb, UPLOAD_DIR } from '@/lib/db'
import {
  SECTION_DEFS,
  SECTION_TYPES,
  defaultSectionConfig,
  defaultSectionContent,
  normalizeRiddleAnswer,
  presetTheme,
  riddleMatches,
  sanitizeTheme,
  templateById,
  type ExperienceStatus,
  type FilmTransition,
  type GiftTheme,
  type MediaKind,
  type MusicTransition,
  type MusicType,
  type SectionConfig,
  type SectionContent,
  type SectionType,
} from '@/lib/gift-content'
import type { Wish } from '@/lib/content'

/* -------------------------------------------------------------------------- */
/* Types                                                                       */
/* -------------------------------------------------------------------------- */

export type GiftExperienceRecord = {
  id: string
  recipientName: string
  preferredName: string
  occasion: string
  relationship: string
  giftTitle: string
  description: string
  recipientEmail: string
  senderName: string
  slug: string
  accessToken: string
  accessPinHash: string | null
  template: string
  status: ExperienceStatus
  theme: GiftTheme
  vars: { new_year_goal?: string }
  createdAt: string
  updatedAt: string
  publishedAt: string | null
}

export type GiftExperienceCard = GiftExperienceRecord & {
  photoCount: number
  videoCount: number
  audioCount: number
  visits: number
  coverUrl: string | null
  sectionCount: number
}

export type GiftMediaRecord = {
  id: string
  experienceId: string
  filename: string
  url: string
  kind: MediaKind
  mime: string
  size: number
  originalName: string
  caption: string
  description: string
  position: number
  isCover: boolean
  createdAt: string
}

export type GiftSectionRecord = {
  id: string
  experienceId: string
  type: SectionType
  title: string
  content: SectionContent
  config: SectionConfig
  position: number
  active: boolean
  createdAt: string
  updatedAt: string
}

export type GiftQuestionRecord = {
  id: string
  experienceId: string
  kind: 'quiz' | 'riddle'
  prompt: string
  options: string[]
  correctIndex: number
  correctAnswer: string
  note: string
  position: number
  active: boolean
}

export type GiftMusicRecord = {
  type: MusicType
  url: string
  title: string
  volume: number
  startAt: number
  fadeIn: number
  fadeOut: number
  transition: MusicTransition
}

export type GiftProgress = {
  quizBest: { score: number; total: number } | null
  filmDone: boolean
  completed: boolean
}

export type GiftVisitorRecord = {
  id: string
  experienceId: string
  visitorId: string
  name: string
  quizScore: number | null
  quizTotal: number | null
  progress: GiftProgress
  createdAt: string
  lastSeenAt: string
}

export type GiftResponseRecord = {
  id: string
  visitorId: string
  visitorName: string
  questionId: string
  prompt: string
  response: string
  isCorrect: boolean
  createdAt: string
}

export type GiftStats = {
  visits: number
  opened: number
  quizCompleted: number
  filmWatched: number
  completed: number
  responses: number
  wishesPending: number
  wishesApproved: number
  lastVisitAt: string | null
  visitors: GiftVisitorRecord[]
  recentResponses: GiftResponseRecord[]
}

export type GiftDetailRecord = {
  experience: GiftExperienceRecord
  sections: GiftSectionRecord[]
  media: GiftMediaRecord[]
  music: GiftMusicRecord[]
  questions: GiftQuestionRecord[]
  approvedWishes: Wish[]
}

/* -------------------------------------------------------------------------- */
/* Helpers                                                                     */
/* -------------------------------------------------------------------------- */

const now = () => new Date().toISOString()

function parseJson<T>(raw: string, fallback: T): T {
  try {
    const parsed = JSON.parse(raw)
    return parsed ?? fallback
  } catch {
    return fallback
  }
}

function transaction<T>(run: () => T): T {
  const db = getDb()
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = run()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

const TOKEN_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'

function randomToken(length: number): string {
  const bytes = randomBytes(length)
  let out = ''
  for (let i = 0; i < length; i += 1) out += TOKEN_ALPHABET[bytes[i] % TOKEN_ALPHABET.length]
  return out
}

export function slugifyName(name: string): string {
  const base = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 24)
  return base || 'gift'
}

function uniqueSlug(name: string): string {
  const db = getDb()
  const base = slugifyName(name)
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = `${base}-${randomToken(attempt < 8 ? 6 : 8)}`
    const exists = db.prepare('SELECT 1 AS found FROM experiences WHERE slug = ?').get(candidate)
    if (!exists) return candidate
  }
  return `${base}-${randomToken(12)}`
}

/* -------------------------------------------------------------------------- */
/* Experiences                                                                 */
/* -------------------------------------------------------------------------- */

type ExperienceRow = {
  id: string
  recipient_name: string
  preferred_name: string
  occasion: string
  relationship: string
  gift_title: string
  description: string
  recipient_email: string
  sender_name: string
  slug: string
  access_token: string
  access_pin_hash: string | null
  template: string
  status: string
  theme: string
  vars: string
  created_at: string
  updated_at: string
  published_at: string | null
}

function mapExperience(row: ExperienceRow): GiftExperienceRecord {
  const status: ExperienceStatus = row.status === 'published' || row.status === 'archived' ? row.status : 'draft'
  const parsedVars = parseJson<Record<string, unknown>>(row.vars, {})
  return {
    id: row.id,
    recipientName: row.recipient_name,
    preferredName: row.preferred_name,
    occasion: row.occasion,
    relationship: row.relationship,
    giftTitle: row.gift_title,
    description: row.description,
    recipientEmail: row.recipient_email,
    senderName: row.sender_name,
    slug: row.slug,
    accessToken: row.access_token,
    accessPinHash: row.access_pin_hash,
    template: row.template,
    status,
    theme: sanitizeTheme(parseJson<unknown>(row.theme, {})),
    vars: { new_year_goal: typeof parsedVars.new_year_goal === 'string' ? parsedVars.new_year_goal : undefined },
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    publishedAt: row.published_at,
  }
}

export function listGiftExperiences(
  filter: { status?: ExperienceStatus; occasion?: string; q?: string } = {},
): GiftExperienceCard[] {
  const db = getDb()
  const where: string[] = []
  const params: (string | null)[] = []
  if (filter.status) {
    where.push('e.status = ?')
    params.push(filter.status)
  }
  if (filter.occasion) {
    where.push('e.occasion = ?')
    params.push(filter.occasion)
  }
  if (filter.q && filter.q.trim()) {
    const like = `%${filter.q.trim().slice(0, 80)}%`
    where.push('(e.recipient_name LIKE ? OR e.gift_title LIKE ? OR e.occasion LIKE ? OR e.relationship LIKE ?)')
    params.push(like, like, like, like)
  }
  const sql = `
    SELECT e.*,
      (SELECT COUNT(*) FROM experience_media m WHERE m.experience_id = e.id AND m.kind = 'image') AS photo_count,
      (SELECT COUNT(*) FROM experience_media m WHERE m.experience_id = e.id AND m.kind = 'video') AS video_count,
      (SELECT COUNT(*) FROM experience_media m WHERE m.experience_id = e.id AND m.kind = 'audio') AS audio_count,
      (SELECT COUNT(*) FROM experience_visitors v WHERE v.experience_id = e.id) AS visits,
      (SELECT COUNT(*) FROM experience_sections s WHERE s.experience_id = e.id) AS section_count,
      COALESCE(
        (SELECT m.url FROM experience_media m WHERE m.experience_id = e.id AND m.is_cover = 1 LIMIT 1),
        (SELECT m.url FROM experience_media m WHERE m.experience_id = e.id AND m.kind = 'image' ORDER BY m.position LIMIT 1)
      ) AS cover_url
    FROM experiences e
    ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
    ORDER BY e.updated_at DESC
  `
  const rows = db.prepare(sql).all(...params) as unknown as (ExperienceRow & {
    photo_count: number
    video_count: number
    audio_count: number
    visits: number
    section_count: number
    cover_url: string | null
  })[]
  return rows.map((row) => ({
    ...mapExperience(row),
    photoCount: Number(row.photo_count),
    videoCount: Number(row.video_count),
    audioCount: Number(row.audio_count),
    visits: Number(row.visits),
    sectionCount: Number(row.section_count),
    coverUrl: row.cover_url,
  }))
}

export function getGiftExperience(id: string): GiftExperienceRecord | null {
  const row = getDb().prepare('SELECT * FROM experiences WHERE id = ?').get(id) as unknown as ExperienceRow | undefined
  return row ? mapExperience(row) : null
}

export function getGiftExperienceBySlug(slug: string): GiftExperienceRecord | null {
  const row = getDb().prepare('SELECT * FROM experiences WHERE slug = ?').get(slug) as unknown as ExperienceRow | undefined
  return row ? mapExperience(row) : null
}

export function getGiftStudioSummary() {
  const db = getDb()
  const one = (sql: string, ...params: string[]) =>
    Number((db.prepare(sql).get(...params) as { count: number } | undefined)?.count ?? 0)
  return {
    total: one('SELECT COUNT(*) AS count FROM experiences'),
    draft: one("SELECT COUNT(*) AS count FROM experiences WHERE status = 'draft'"),
    published: one("SELECT COUNT(*) AS count FROM experiences WHERE status = 'published'"),
    archived: one("SELECT COUNT(*) AS count FROM experiences WHERE status = 'archived'"),
  }
}

export type CreateGiftInput = {
  recipientName: string
  preferredName?: string
  occasion: string
  relationship?: string
  giftTitle: string
  description?: string
  recipientEmail?: string
  senderName?: string
  newYearGoal?: string
  template: string
}

export function createGiftExperience(input: CreateGiftInput): GiftExperienceRecord {
  const template = templateById(input.template)
  const db = getDb()
  const id = randomUUID()
  const stamp = now()
  const slug = uniqueSlug(input.preferredName || input.recipientName)
  const accessToken = randomBytes(18).toString('base64url')
  const theme = presetTheme(template.theme)
  const preferredName = (input.preferredName || '').trim() || input.recipientName.trim().split(/\s+/)[0] || input.recipientName.trim()

  transaction(() => {
    db.prepare(`
      INSERT INTO experiences (
        id, recipient_name, preferred_name, occasion, relationship, gift_title, description, recipient_email,
        sender_name, slug, access_token, template, status, theme, vars, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?, ?, ?)
    `).run(
      id,
      input.recipientName.trim(),
      preferredName,
      input.occasion.trim() || template.occasion,
      (input.relationship || '').trim(),
      input.giftTitle.trim(),
      (input.description || '').trim(),
      (input.recipientEmail || '').trim(),
      (input.senderName || '').trim(),
      slug,
      accessToken,
      template.id,
      JSON.stringify(theme),
      JSON.stringify({ new_year_goal: (input.newYearGoal || '').trim() }),
      stamp,
      stamp,
    )

    const insertSection = db.prepare(`
      INSERT INTO experience_sections (id, experience_id, section_type, title, content, config, position, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `)
    const insertQuestion = db.prepare(`
      INSERT INTO experience_questions (id, experience_id, kind, prompt, options, correct_index, correct_answer, note, position, active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `)

    template.sections.forEach((seed, index) => {
      const def = SECTION_DEFS[seed.type]
      const content = { ...defaultSectionContent(seed.type), ...(seed.content ?? {}) }
      const config = { ...defaultSectionConfig(seed.type), ...(seed.config ?? {}) }
      insertSection.run(randomUUID(), id, seed.type, seed.title || def.defaultTitle, JSON.stringify(content), JSON.stringify(config), index, stamp, stamp)
    })

    template.questions.forEach((question, index) => {
      insertQuestion.run(
        randomUUID(),
        id,
        question.kind,
        question.prompt,
        JSON.stringify(question.options ?? []),
        question.correctIndex ?? 0,
        question.correctAnswer ?? '',
        question.note ?? '',
        index,
        stamp,
        stamp,
      )
    })
  })

  const created = getGiftExperience(id)
  if (!created) throw new Error('EXPERIENCE_CREATE_FAILED')
  return created
}

export type UpdateGiftInput = Partial<{
  recipientName: string
  preferredName: string
  occasion: string
  relationship: string
  giftTitle: string
  description: string
  recipientEmail: string
  senderName: string
  newYearGoal: string
}>

export function updateGiftExperience(id: string, patch: UpdateGiftInput): GiftExperienceRecord | null {
  const db = getDb()
  const current = getGiftExperience(id)
  if (!current) return null
  const next = {
    recipient_name: patch.recipientName ?? current.recipientName,
    preferred_name: patch.preferredName ?? current.preferredName,
    occasion: patch.occasion ?? current.occasion,
    relationship: patch.relationship ?? current.relationship,
    gift_title: patch.giftTitle ?? current.giftTitle,
    description: patch.description ?? current.description,
    recipient_email: patch.recipientEmail ?? current.recipientEmail,
    sender_name: patch.senderName ?? current.senderName,
    vars: JSON.stringify({
      ...current.vars,
      new_year_goal: patch.newYearGoal ?? current.vars.new_year_goal ?? '',
    }),
  }
  db.prepare(`
    UPDATE experiences SET recipient_name = ?, preferred_name = ?, occasion = ?, relationship = ?, gift_title = ?,
      description = ?, recipient_email = ?, sender_name = ?, vars = ?, updated_at = ?
    WHERE id = ?
  `).run(
    next.recipient_name,
    next.preferred_name,
    next.occasion,
    next.relationship,
    next.gift_title,
    next.description,
    next.recipient_email,
    next.sender_name,
    next.vars,
    now(),
    id,
  )
  return getGiftExperience(id)
}

export function setGiftStatus(id: string, status: ExperienceStatus): GiftExperienceRecord | null {
  const db = getDb()
  const current = getGiftExperience(id)
  if (!current) return null
  const stamp = now()
  const publishedAt = status === 'published' ? (current.publishedAt ?? stamp) : current.publishedAt
  db.prepare('UPDATE experiences SET status = ?, published_at = ?, updated_at = ? WHERE id = ?').run(
    status,
    publishedAt,
    stamp,
    id,
  )
  return getGiftExperience(id)
}

export function rotateGiftSlug(id: string): GiftExperienceRecord | null {
  const db = getDb()
  const current = getGiftExperience(id)
  if (!current) return null
  const slug = uniqueSlug(current.preferredName || current.recipientName)
  db.prepare('UPDATE experiences SET slug = ?, access_token = ?, updated_at = ? WHERE id = ?').run(
    slug,
    randomBytes(18).toString('base64url'),
    now(),
    id,
  )
  return getGiftExperience(id)
}

export function setGiftPinHash(id: string, hash: string | null): boolean {
  const result = getDb().prepare('UPDATE experiences SET access_pin_hash = ?, updated_at = ? WHERE id = ?').run(hash, now(), id)
  return Number(result.changes) > 0
}

export function updateGiftTheme(id: string, theme: GiftTheme): GiftExperienceRecord | null {
  const clean = sanitizeTheme(theme)
  const result = getDb().prepare('UPDATE experiences SET theme = ?, updated_at = ? WHERE id = ?').run(JSON.stringify(clean), now(), id)
  return Number(result.changes) > 0 ? getGiftExperience(id) : null
}

export async function deleteGiftExperience(id: string): Promise<boolean> {
  const db = getDb()
  const media = listGiftMedia(id)
  const result = db.prepare('DELETE FROM experiences WHERE id = ?').run(id)
  if (Number(result.changes) === 0) return false
  await Promise.all(
    media.map((item) =>
      unlink(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, path.basename(item.filename))).catch(() => undefined),
    ),
  )
  return true
}

export async function duplicateGiftExperience(id: string): Promise<GiftExperienceRecord | null> {
  const source = getGiftExperience(id)
  if (!source) return null
  const db = getDb()
  const newId = randomUUID()
  const stamp = now()
  const slug = uniqueSlug(source.preferredName || source.recipientName)

  const copiedMedia: { row: GiftMediaRecord; filename: string }[] = []
  for (const item of listGiftMedia(id)) {
    const ext = path.extname(item.filename)
    const filename = `${randomUUID()}${ext}`
    try {
      await copyFile(
        path.join(/* turbopackIgnore: true */ UPLOAD_DIR, path.basename(item.filename)),
        path.join(/* turbopackIgnore: true */ UPLOAD_DIR, filename),
      )
      copiedMedia.push({ row: item, filename })
    } catch {
      // If a source file has gone missing, skip it rather than failing the whole copy.
    }
  }

  try {
    transaction(() => {
      db.prepare(`
        INSERT INTO experiences (
          id, recipient_name, preferred_name, occasion, relationship, gift_title, description, recipient_email,
          sender_name, slug, access_token, access_pin_hash, template, status, theme, vars, created_at, updated_at, published_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, 'draft', ?, ?, ?, ?, NULL)
      `).run(
        newId,
        source.recipientName,
        source.preferredName,
        source.occasion,
        source.relationship,
        source.giftTitle,
        source.description,
        source.recipientEmail,
        source.senderName,
        slug,
        randomBytes(18).toString('base64url'),
        source.template,
        JSON.stringify(source.theme),
        JSON.stringify(source.vars),
        stamp,
        stamp,
      )

      const insertMedia = db.prepare(`
        INSERT INTO experience_media (id, experience_id, filename, url, kind, mime, size, original_name, caption, description, position, is_cover, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      for (const { row, filename } of copiedMedia) {
        insertMedia.run(
          randomUUID(),
          newId,
          filename,
          `/api/gift-media/${newId}/${filename}`,
          row.kind,
          row.mime,
          row.size,
          row.originalName,
          row.caption,
          row.description,
          row.position,
          row.isCover ? 1 : 0,
          stamp,
        )
      }

      const insertSection = db.prepare(`
        INSERT INTO experience_sections (id, experience_id, section_type, title, content, config, position, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      for (const section of listGiftSections(id)) {
        insertSection.run(randomUUID(), newId, section.type, section.title, JSON.stringify(section.content), JSON.stringify(section.config), section.position, section.active ? 1 : 0, stamp, stamp)
      }

      for (const item of listGiftMusic(id)) {
        db.prepare('INSERT INTO experience_music (id, experience_id, music_type, url, title, config, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
          randomUUID(),
          newId,
          item.type,
          item.url,
          item.title,
          JSON.stringify({ volume: item.volume, startAt: item.startAt, fadeIn: item.fadeIn, fadeOut: item.fadeOut, transition: item.transition }),
          stamp,
        )
      }

      for (const question of listGiftQuestions(id)) {
        db.prepare(`
          INSERT INTO experience_questions (id, experience_id, kind, prompt, options, correct_index, correct_answer, note, position, active, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(randomUUID(), newId, question.kind, question.prompt, JSON.stringify(question.options), question.correctIndex, question.correctAnswer, question.note, question.position, question.active ? 1 : 0, stamp, stamp)
      }
    })
  } catch (error) {
    await Promise.all(
      copiedMedia.map(({ filename }) =>
        unlink(path.join(/* turbopackIgnore: true */ UPLOAD_DIR, filename)).catch(() => undefined),
      ),
    )
    throw error
  }

  return getGiftExperience(newId)
}

/* -------------------------------------------------------------------------- */
/* Media                                                                       */
/* -------------------------------------------------------------------------- */

type MediaRow = {
  id: string
  experience_id: string
  filename: string
  url: string
  kind: string
  mime: string
  size: number
  original_name: string
  caption: string
  description: string
  position: number
  is_cover: number
  created_at: string
}

function mapMedia(row: MediaRow): GiftMediaRecord {
  const kind: MediaKind = row.kind === 'video' || row.kind === 'audio' ? row.kind : 'image'
  return {
    id: row.id,
    experienceId: row.experience_id,
    filename: row.filename,
    url: row.url,
    kind,
    mime: row.mime,
    size: Number(row.size),
    originalName: row.original_name,
    caption: row.caption,
    description: row.description,
    position: Number(row.position),
    isCover: Boolean(row.is_cover),
    createdAt: row.created_at,
  }
}

export function listGiftMedia(experienceId: string): GiftMediaRecord[] {
  const rows = getDb()
    .prepare('SELECT * FROM experience_media WHERE experience_id = ? ORDER BY position ASC, created_at ASC')
    .all(experienceId) as unknown as MediaRow[]
  return rows.map(mapMedia)
}

export function getGiftMedia(experienceId: string, mediaId: string): GiftMediaRecord | null {
  const row = getDb()
    .prepare('SELECT * FROM experience_media WHERE experience_id = ? AND id = ?')
    .get(experienceId, mediaId) as unknown as MediaRow | undefined
  return row ? mapMedia(row) : null
}

export function getGiftMediaByFilename(experienceId: string, filename: string): GiftMediaRecord | null {
  const row = getDb()
    .prepare('SELECT * FROM experience_media WHERE experience_id = ? AND filename = ?')
    .get(experienceId, filename) as unknown as MediaRow | undefined
  return row ? mapMedia(row) : null
}

export function addGiftMedia(input: Omit<GiftMediaRecord, 'id' | 'experienceId' | 'position' | 'isCover' | 'createdAt' | 'url'> & { experienceId: string; url?: string }): GiftMediaRecord {
  const db = getDb()
  const id = randomUUID()
  const stamp = now()
  const position = Number(
    (db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM experience_media WHERE experience_id = ?').get(input.experienceId) as { next: number }).next,
  )
  const url = input.url ?? `/api/gift-media/${input.experienceId}/${input.filename}`
  let isCover = 0
  if (input.kind === 'image') {
    const covers = db
      .prepare('SELECT COUNT(*) AS count FROM experience_media WHERE experience_id = ? AND is_cover = 1')
      .get(input.experienceId) as { count: number }
    if (Number(covers.count) === 0) isCover = 1
  }
  db.prepare(`
    INSERT INTO experience_media (id, experience_id, filename, url, kind, mime, size, original_name, caption, description, position, is_cover, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, input.experienceId, input.filename, url, input.kind, input.mime, input.size, input.originalName, input.caption, input.description, position, isCover, stamp)
  db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(stamp, input.experienceId)
  return {
    id,
    experienceId: input.experienceId,
    filename: input.filename,
    url,
    kind: input.kind,
    mime: input.mime,
    size: input.size,
    originalName: input.originalName,
    caption: input.caption,
    description: input.description,
    position,
    isCover: Boolean(isCover),
    createdAt: stamp,
  }
}

export function updateGiftMedia(
  experienceId: string,
  mediaId: string,
  patch: { caption?: string; description?: string },
): GiftMediaRecord | null {
  const current = getGiftMedia(experienceId, mediaId)
  if (!current) return null
  getDb()
    .prepare('UPDATE experience_media SET caption = ?, description = ? WHERE id = ? AND experience_id = ?')
    .run(patch.caption ?? current.caption, patch.description ?? current.description, mediaId, experienceId)
  getDb().prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(now(), experienceId)
  return getGiftMedia(experienceId, mediaId)
}

export function deleteGiftMediaRecord(experienceId: string, mediaId: string): GiftMediaRecord | null {
  const item = getGiftMedia(experienceId, mediaId)
  if (!item) return null
  const db = getDb()
  db.prepare('DELETE FROM experience_media WHERE id = ? AND experience_id = ?').run(mediaId, experienceId)
  if (item.isCover) {
    const next = db
      .prepare("SELECT id FROM experience_media WHERE experience_id = ? AND kind = 'image' ORDER BY position ASC LIMIT 1")
      .get(experienceId) as { id: string } | undefined
    if (next) db.prepare('UPDATE experience_media SET is_cover = 1 WHERE id = ?').run(next.id)
  }
  db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(now(), experienceId)
  return item
}

export function reorderGiftMedia(experienceId: string, orderedIds: string[]): boolean {
  const db = getDb()
  const owned = new Set(listGiftMedia(experienceId).map((item) => item.id))
  const ids = orderedIds.filter((id) => owned.has(id))
  if (ids.length === 0) return false
  transaction(() => {
    const update = db.prepare('UPDATE experience_media SET position = ? WHERE id = ? AND experience_id = ?')
    ids.forEach((id, index) => update.run(index, id, experienceId))
    db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(now(), experienceId)
  })
  return true
}

export function setGiftCover(experienceId: string, mediaId: string | null): boolean {
  const db = getDb()
  if (mediaId) {
    const media = getGiftMedia(experienceId, mediaId)
    if (!media || media.kind !== 'image') return false
  }
  transaction(() => {
    db.prepare('UPDATE experience_media SET is_cover = 0 WHERE experience_id = ?').run(experienceId)
    if (mediaId) db.prepare('UPDATE experience_media SET is_cover = 1 WHERE id = ? AND experience_id = ?').run(mediaId, experienceId)
    db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(now(), experienceId)
  })
  return true
}

export function giftMediaUsage(experienceId: string, url: string): string[] {
  const usage: string[] = []
  const needle = JSON.stringify(url)
  for (const section of listGiftSections(experienceId)) {
    if (JSON.stringify(section.content).includes(needle) || JSON.stringify(section.config).includes(needle)) {
      usage.push(`Section: ${section.title || SECTION_DEFS[section.type].label}`)
    }
  }
  for (const track of listGiftMusic(experienceId)) {
    if (track.url === url) usage.push(`Music: ${track.type}`)
  }
  return usage
}

/* -------------------------------------------------------------------------- */
/* Sections                                                                    */
/* -------------------------------------------------------------------------- */

type SectionRow = {
  id: string
  experience_id: string
  section_type: string
  title: string
  content: string
  config: string
  position: number
  is_active: number
  created_at: string
  updated_at: string
}

function mapSection(row: SectionRow): GiftSectionRecord {
  const type: SectionType = (SECTION_TYPES as readonly string[]).includes(row.section_type)
    ? (row.section_type as SectionType)
    : 'letter'
  return {
    id: row.id,
    experienceId: row.experience_id,
    type,
    title: row.title,
    content: parseJson<SectionContent>(row.content, {}),
    config: parseJson<SectionConfig>(row.config, {}),
    position: Number(row.position),
    active: Boolean(row.is_active),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function listGiftSections(experienceId: string): GiftSectionRecord[] {
  const rows = getDb()
    .prepare('SELECT * FROM experience_sections WHERE experience_id = ? ORDER BY position ASC, created_at ASC')
    .all(experienceId) as unknown as SectionRow[]
  return rows.map(mapSection)
}

export function getGiftSection(experienceId: string, sectionId: string): GiftSectionRecord | null {
  const row = getDb()
    .prepare('SELECT * FROM experience_sections WHERE experience_id = ? AND id = ?')
    .get(experienceId, sectionId) as unknown as SectionRow | undefined
  return row ? mapSection(row) : null
}

export function createGiftSection(experienceId: string, type: SectionType): GiftSectionRecord {
  const db = getDb()
  const id = randomUUID()
  const stamp = now()
  const position = Number(
    (db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM experience_sections WHERE experience_id = ?').get(experienceId) as { next: number }).next,
  )
  const def = SECTION_DEFS[type]
  db.prepare(`
    INSERT INTO experience_sections (id, experience_id, section_type, title, content, config, position, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `).run(id, experienceId, type, def.defaultTitle, JSON.stringify(defaultSectionContent(type)), JSON.stringify(defaultSectionConfig(type)), position, stamp, stamp)
  db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(stamp, experienceId)
  return getGiftSection(experienceId, id)!
}

export function updateGiftSection(
  experienceId: string,
  sectionId: string,
  patch: { title?: string; content?: SectionContent; config?: SectionConfig; active?: boolean },
): GiftSectionRecord | null {
  const current = getGiftSection(experienceId, sectionId)
  if (!current) return null
  const stamp = now()
  getDb()
    .prepare('UPDATE experience_sections SET title = ?, content = ?, config = ?, is_active = ?, updated_at = ? WHERE id = ? AND experience_id = ?')
    .run(
      patch.title ?? current.title,
      JSON.stringify(patch.content ?? current.content),
      JSON.stringify(patch.config ?? current.config),
      (patch.active ?? current.active) ? 1 : 0,
      stamp,
      sectionId,
      experienceId,
    )
  getDb().prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(stamp, experienceId)
  return getGiftSection(experienceId, sectionId)
}

export function duplicateGiftSection(experienceId: string, sectionId: string): GiftSectionRecord | null {
  const current = getGiftSection(experienceId, sectionId)
  if (!current) return null
  const db = getDb()
  const id = randomUUID()
  const stamp = now()
  const position = Number(
    (db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM experience_sections WHERE experience_id = ?').get(experienceId) as { next: number }).next,
  )
  db.prepare(`
    INSERT INTO experience_sections (id, experience_id, section_type, title, content, config, position, is_active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, experienceId, current.type, `${current.title} (copy)`.slice(0, 80), JSON.stringify(current.content), JSON.stringify(current.config), position, current.active ? 1 : 0, stamp, stamp)
  db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(stamp, experienceId)
  return getGiftSection(experienceId, id)
}

export function deleteGiftSection(experienceId: string, sectionId: string): boolean {
  const db = getDb()
  const result = db.prepare('DELETE FROM experience_sections WHERE id = ? AND experience_id = ?').run(sectionId, experienceId)
  if (Number(result.changes) > 0) {
    db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(now(), experienceId)
    return true
  }
  return false
}

export function reorderGiftSections(experienceId: string, orderedIds: string[]): boolean {
  const db = getDb()
  const owned = new Set(listGiftSections(experienceId).map((section) => section.id))
  const ids = orderedIds.filter((id) => owned.has(id))
  if (ids.length === 0) return false
  transaction(() => {
    const update = db.prepare('UPDATE experience_sections SET position = ? WHERE id = ? AND experience_id = ?')
    ids.forEach((id, index) => update.run(index, id, experienceId))
    db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(now(), experienceId)
  })
  return true
}

export function moveGiftSection(experienceId: string, sectionId: string, direction: 'up' | 'down'): boolean {
  const sections = listGiftSections(experienceId)
  const index = sections.findIndex((section) => section.id === sectionId)
  if (index < 0) return false
  const target = direction === 'up' ? index - 1 : index + 1
  if (target < 0 || target >= sections.length) return false
  const ids = sections.map((section) => section.id)
  ;[ids[index], ids[target]] = [ids[target], ids[index]]
  return reorderGiftSections(experienceId, ids)
}

export function ensureGiftSection(experienceId: string, type: SectionType): GiftSectionRecord {
  const existing = listGiftSections(experienceId).find((section) => section.type === type)
  return existing ?? createGiftSection(experienceId, type)
}

/* -------------------------------------------------------------------------- */
/* Music                                                                       */
/* -------------------------------------------------------------------------- */

type MusicRow = { music_type: string; url: string; title: string; config: string }

function mapMusic(row: MusicRow): GiftMusicRecord {
  const type: MusicType = row.music_type === 'memory' || row.music_type === 'background' ? row.music_type : 'welcome'
  const config = parseJson<Record<string, unknown>>(row.config, {})
  const clamp = (value: unknown, fallback: number, min: number, max: number) =>
    typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback
  return {
    type,
    url: row.url,
    title: row.title,
    volume: clamp(config.volume, 0.8, 0, 1),
    startAt: clamp(config.startAt, 0, 0, 600),
    fadeIn: clamp(config.fadeIn, 1.2, 0, 10),
    fadeOut: clamp(config.fadeOut, 1, 0, 10),
    transition: config.transition === 'cut' ? 'cut' : 'crossfade',
  }
}

export function listGiftMusic(experienceId: string): GiftMusicRecord[] {
  const rows = getDb()
    .prepare('SELECT music_type, url, title, config FROM experience_music WHERE experience_id = ? ORDER BY music_type')
    .all(experienceId) as unknown as MusicRow[]
  return rows.map(mapMusic).filter((track) => track.url)
}

export function saveGiftMusic(experienceId: string, rows: GiftMusicRecord[]): GiftMusicRecord[] {
  const db = getDb()
  const stamp = now()
  transaction(() => {
    const upsert = db.prepare(`
      INSERT INTO experience_music (id, experience_id, music_type, url, title, config, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(experience_id, music_type) DO UPDATE SET url = excluded.url, title = excluded.title, config = excluded.config, updated_at = excluded.updated_at
    `)
    const remove = db.prepare('DELETE FROM experience_music WHERE experience_id = ? AND music_type = ?')
    for (const track of rows) {
      if (!track.url) {
        remove.run(experienceId, track.type)
        continue
      }
      upsert.run(
        randomUUID(),
        experienceId,
        track.type,
        track.url,
        track.title.slice(0, 120),
        JSON.stringify({
          volume: track.volume,
          startAt: track.startAt,
          fadeIn: track.fadeIn,
          fadeOut: track.fadeOut,
          transition: track.transition,
        }),
        stamp,
      )
    }
    db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(stamp, experienceId)
  })
  return listGiftMusic(experienceId)
}

/* -------------------------------------------------------------------------- */
/* Questions                                                                   */
/* -------------------------------------------------------------------------- */

type QuestionRow = {
  id: string
  experience_id: string
  kind: string
  prompt: string
  options: string
  correct_index: number
  correct_answer: string
  note: string
  position: number
  active: number
}

function mapQuestion(row: QuestionRow): GiftQuestionRecord {
  const options = parseJson<unknown>(row.options, [])
  return {
    id: row.id,
    experienceId: row.experience_id,
    kind: row.kind === 'riddle' ? 'riddle' : 'quiz',
    prompt: row.prompt,
    options: Array.isArray(options) ? options.map(String) : [],
    correctIndex: Number(row.correct_index),
    correctAnswer: row.correct_answer,
    note: row.note,
    position: Number(row.position),
    active: Boolean(row.active),
  }
}

export function listGiftQuestions(experienceId: string, kind?: 'quiz' | 'riddle'): GiftQuestionRecord[] {
  const db = getDb()
  const rows = kind
    ? (db.prepare('SELECT * FROM experience_questions WHERE experience_id = ? AND kind = ? ORDER BY position ASC, created_at ASC').all(experienceId, kind) as unknown as QuestionRow[])
    : (db.prepare('SELECT * FROM experience_questions WHERE experience_id = ? ORDER BY position ASC, created_at ASC').all(experienceId) as unknown as QuestionRow[])
  return rows.map(mapQuestion)
}

export function getGiftQuestion(experienceId: string, questionId: string): GiftQuestionRecord | null {
  const row = getDb()
    .prepare('SELECT * FROM experience_questions WHERE experience_id = ? AND id = ?')
    .get(experienceId, questionId) as unknown as QuestionRow | undefined
  return row ? mapQuestion(row) : null
}

export type GiftQuestionInput = {
  kind: 'quiz' | 'riddle'
  prompt: string
  options: string[]
  correctIndex: number
  correctAnswer: string
  note: string
  active: boolean
}

export function createGiftQuestion(experienceId: string, input: GiftQuestionInput): GiftQuestionRecord {
  const db = getDb()
  const id = randomUUID()
  const stamp = now()
  const position = Number(
    (db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM experience_questions WHERE experience_id = ?').get(experienceId) as { next: number }).next,
  )
  db.prepare(`
    INSERT INTO experience_questions (id, experience_id, kind, prompt, options, correct_index, correct_answer, note, position, active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, experienceId, input.kind, input.prompt, JSON.stringify(input.options), input.correctIndex, input.correctAnswer, input.note, position, input.active ? 1 : 0, stamp, stamp)
  db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(stamp, experienceId)
  return getGiftQuestion(experienceId, id)!
}

export function updateGiftQuestion(experienceId: string, questionId: string, input: GiftQuestionInput): GiftQuestionRecord | null {
  const db = getDb()
  const result = db
    .prepare(`
      UPDATE experience_questions SET kind = ?, prompt = ?, options = ?, correct_index = ?, correct_answer = ?, note = ?, active = ?, updated_at = ?
      WHERE id = ? AND experience_id = ?
    `)
    .run(input.kind, input.prompt, JSON.stringify(input.options), input.correctIndex, input.correctAnswer, input.note, input.active ? 1 : 0, now(), questionId, experienceId)
  if (Number(result.changes) === 0) return null
  db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(now(), experienceId)
  return getGiftQuestion(experienceId, questionId)
}

export function deleteGiftQuestion(experienceId: string, questionId: string): boolean {
  const db = getDb()
  const result = db.prepare('DELETE FROM experience_questions WHERE id = ? AND experience_id = ?').run(questionId, experienceId)
  if (Number(result.changes) === 0) return false
  db.prepare('DELETE FROM experience_responses WHERE experience_id = ? AND question_id = ?').run(experienceId, questionId)
  db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(now(), experienceId)
  return true
}

export function moveGiftQuestion(experienceId: string, questionId: string, direction: 'up' | 'down'): boolean {
  const questions = listGiftQuestions(experienceId)
  const index = questions.findIndex((question) => question.id === questionId)
  if (index < 0) return false
  const target = direction === 'up' ? index - 1 : index + 1
  if (target < 0 || target >= questions.length) return false
  const ids = questions.map((question) => question.id)
  ;[ids[index], ids[target]] = [ids[target], ids[index]]
  return reorderGiftQuestions(experienceId, ids)
}

export function reorderGiftQuestions(experienceId: string, orderedIds: string[]): boolean {
  const db = getDb()
  const owned = new Set(listGiftQuestions(experienceId).map((question) => question.id))
  const ids = orderedIds.filter((id) => owned.has(id))
  if (ids.length === 0) return false
  transaction(() => {
    const update = db.prepare('UPDATE experience_questions SET position = ? WHERE id = ? AND experience_id = ?')
    ids.forEach((id, index) => update.run(index, id, experienceId))
    db.prepare('UPDATE experiences SET updated_at = ? WHERE id = ?').run(now(), experienceId)
  })
  return true
}

/* -------------------------------------------------------------------------- */
/* Visitors, responses & analytics                                             */
/* -------------------------------------------------------------------------- */

type VisitorRow = {
  id: string
  experience_id: string
  visitor_id: string
  visitor_name: string
  quiz_score: number | null
  quiz_total: number | null
  progress: string
  created_at: string
  last_seen_at: string
}

function mapProgress(raw: string): GiftProgress {
  const parsed = parseJson<Record<string, unknown>>(raw, {})
  const best = parsed.quizBest as { score?: unknown; total?: unknown } | null | undefined
  const quizBest =
    best && typeof best.score === 'number' && typeof best.total === 'number' && best.total > 0
      ? { score: best.score, total: best.total }
      : null
  return { quizBest, filmDone: Boolean(parsed.filmDone), completed: Boolean(parsed.completed) }
}

function mapVisitor(row: VisitorRow): GiftVisitorRecord {
  return {
    id: row.id,
    experienceId: row.experience_id,
    visitorId: row.visitor_id,
    name: row.visitor_name,
    quizScore: row.quiz_score === null ? null : Number(row.quiz_score),
    quizTotal: row.quiz_total === null ? null : Number(row.quiz_total),
    progress: mapProgress(row.progress),
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
  }
}

export function listGiftVisitors(experienceId: string, limit = 200): GiftVisitorRecord[] {
  const rows = getDb()
    .prepare('SELECT * FROM experience_visitors WHERE experience_id = ? ORDER BY last_seen_at DESC LIMIT ?')
    .all(experienceId, limit) as unknown as VisitorRow[]
  return rows.map(mapVisitor)
}

export function getGiftVisitor(experienceId: string, visitorId: string): GiftVisitorRecord | null {
  const row = getDb()
    .prepare('SELECT * FROM experience_visitors WHERE experience_id = ? AND visitor_id = ?')
    .get(experienceId, visitorId) as unknown as VisitorRow | undefined
  return row ? mapVisitor(row) : null
}

export function beginGiftVisit(experienceId: string, visitorId: string, name: string): GiftVisitorRecord {
  const db = getDb()
  const stamp = now()
  const existing = db
    .prepare('SELECT id FROM experience_visitors WHERE experience_id = ? AND visitor_id = ?')
    .get(experienceId, visitorId) as { id: string } | undefined
  if (existing) {
    db.prepare('UPDATE experience_visitors SET visitor_name = ?, last_seen_at = ? WHERE id = ?').run(name, stamp, existing.id)
  } else {
    db.prepare(`
      INSERT INTO experience_visitors (id, experience_id, visitor_id, visitor_name, progress, created_at, last_seen_at)
      VALUES (?, ?, ?, ?, '{}', ?, ?)
    `).run(randomUUID(), experienceId, visitorId, name, stamp, stamp)
  }
  return getGiftVisitor(experienceId, visitorId)!
}

function touchVisitor(experienceId: string, visitorId: string, mutate: (visitor: GiftVisitorRecord) => { progress: GiftProgress; quizScore?: number | null; quizTotal?: number | null }): GiftVisitorRecord | null {
  const db = getDb()
  const current = getGiftVisitor(experienceId, visitorId)
  if (!current) return null
  const next = mutate(current)
  db.prepare('UPDATE experience_visitors SET quiz_score = ?, quiz_total = ?, progress = ?, last_seen_at = ? WHERE id = ? AND experience_id = ?').run(
    next.quizScore !== undefined ? next.quizScore : current.quizScore,
    next.quizTotal !== undefined ? next.quizTotal : current.quizTotal,
    JSON.stringify(next.progress),
    now(),
    current.id,
    experienceId,
  )
  return getGiftVisitor(experienceId, visitorId)
}

export function recordGiftQuiz(experienceId: string, visitorId: string, score: number, total: number): GiftVisitorRecord | null {
  return touchVisitor(experienceId, visitorId, (visitor) => {
    const previous = visitor.progress.quizBest
    const better = !previous || total <= 0 || score / total >= previous.score / previous.total
    const quizBest = better ? { score, total } : previous
    const quizScore = better ? score : visitor.quizScore
    const quizTotal = better ? total : visitor.quizTotal
    return { progress: { ...visitor.progress, quizBest }, quizScore, quizTotal }
  })
}

export function recordGiftMilestone(experienceId: string, visitorId: string, milestone: 'film' | 'completed'): GiftVisitorRecord | null {
  return touchVisitor(experienceId, visitorId, (visitor) => ({
    progress: {
      ...visitor.progress,
      filmDone: milestone === 'film' ? true : visitor.progress.filmDone,
      completed: milestone === 'completed' ? true : visitor.progress.completed,
    },
  }))
}

export function recordGiftResponse(
  experienceId: string,
  visitorId: string,
  questionId: string,
  response: string,
  isCorrect: boolean,
): GiftResponseRecord | null {
  const db = getDb()
  const question = getGiftQuestion(experienceId, questionId)
  const visitor = getGiftVisitor(experienceId, visitorId)
  if (!question || !visitor) return null
  const id = randomUUID()
  const stamp = now()
  db.prepare(`
    INSERT INTO experience_responses (id, experience_id, visitor_id, question_id, response, is_correct, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(id, experienceId, visitorId, questionId, response, isCorrect ? 1 : 0, stamp)
  db.prepare('UPDATE experience_visitors SET last_seen_at = ? WHERE id = ?').run(stamp, visitor.id)
  return {
    id,
    visitorId,
    visitorName: visitor.name,
    questionId,
    prompt: question.prompt,
    response,
    isCorrect,
    createdAt: stamp,
  }
}

type ResponseRow = {
  id: string
  visitor_id: string
  visitor_name: string | null
  question_id: string
  prompt: string | null
  response: string
  is_correct: number
  created_at: string
}

export function listGiftResponses(experienceId: string, limit = 200): GiftResponseRecord[] {
  const rows = getDb()
    .prepare(`
      SELECT r.id, r.visitor_id, v.visitor_name, r.question_id, q.prompt, r.response, r.is_correct, r.created_at
      FROM experience_responses r
      LEFT JOIN experience_visitors v ON v.experience_id = r.experience_id AND v.visitor_id = r.visitor_id
      LEFT JOIN experience_questions q ON q.experience_id = r.experience_id AND q.id = r.question_id
      WHERE r.experience_id = ?
      ORDER BY r.created_at DESC
      LIMIT ?
    `)
    .all(experienceId, limit) as unknown as ResponseRow[]
  return rows.map((row) => ({
    id: row.id,
    visitorId: row.visitor_id,
    visitorName: row.visitor_name ?? 'Guest',
    questionId: row.question_id,
    prompt: row.prompt ?? 'Removed question',
    response: row.response,
    isCorrect: Boolean(row.is_correct),
    createdAt: row.created_at,
  }))
}

export function listGiftWishes(experienceId: string): Wish[] {
  return listWishesForGift(experienceId)
}

function listWishesForGift(experienceId: string): Wish[] {
  const rows = getDb()
    .prepare('SELECT id, name, message, approved, created_at FROM wishes WHERE experience_id = ? ORDER BY approved ASC, created_at DESC')
    .all(experienceId) as unknown as { id: string; name: string; message: string; approved: number; created_at: string }[]
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    message: row.message,
    approved: Boolean(row.approved),
    createdAt: row.created_at,
  }))
}

export function getGiftStats(experienceId: string): GiftStats {
  const db = getDb()
  const visitors = listGiftVisitors(experienceId, 500)
  const responses = listGiftResponses(experienceId, 200)
  const wishes = db
    .prepare('SELECT SUM(CASE WHEN approved = 1 THEN 1 ELSE 0 END) AS approved, SUM(CASE WHEN approved = 0 THEN 1 ELSE 0 END) AS pending FROM wishes WHERE experience_id = ?')
    .get(experienceId) as { approved: number | null; pending: number | null }
  const responseCount = Number(
    (db.prepare('SELECT COUNT(*) AS count FROM experience_responses WHERE experience_id = ?').get(experienceId) as { count: number }).count,
  )
  const lastVisitAt = visitors.reduce<string | null>((latest, visitor) => (!latest || visitor.lastSeenAt > latest ? visitor.lastSeenAt : latest), null)
  return {
    visits: visitors.length,
    opened: visitors.length,
    quizCompleted: visitors.filter((visitor) => visitor.quizTotal !== null && visitor.quizTotal > 0).length,
    filmWatched: visitors.filter((visitor) => visitor.progress.filmDone).length,
    completed: visitors.filter((visitor) => visitor.progress.completed).length,
    responses: responseCount,
    wishesPending: Number(wishes.pending ?? 0),
    wishesApproved: Number(wishes.approved ?? 0),
    lastVisitAt,
    visitors,
    recentResponses: responses,
  }
}

export function getGiftDetail(experienceId: string): GiftDetailRecord | null {
  const experience = getGiftExperience(experienceId)
  if (!experience) return null
  return {
    experience,
    sections: listGiftSections(experienceId),
    media: listGiftMedia(experienceId),
    music: listGiftMusic(experienceId),
    questions: listGiftQuestions(experienceId),
    approvedWishes: listWishesForGift(experienceId).filter((wish) => wish.approved),
  }
}

/** Removes `accessToken`, email and other private fields before sending an experience to a visitor's browser. */
export function getPublicGiftDetail(experience: GiftExperienceRecord): GiftDetailRecord {
  const detail: GiftDetailRecord = {
    experience: { ...experience, accessToken: '', recipientEmail: '', accessPinHash: null },
    sections: listGiftSections(experience.id),
    media: listGiftMedia(experience.id),
    music: listGiftMusic(experience.id),
    questions: listGiftQuestions(experience.id).filter((question) => question.active),
    approvedWishes: listGiftWishes(experience.id)
      .filter((wish) => wish.approved)
      .map((wish) => ({ id: wish.id, name: wish.name, message: wish.message, approved: true, createdAt: wish.createdAt })),
  }
  return detail
}

export function normalizeAnswer(value: string): string {
  return normalizeRiddleAnswer(value)
}

export function checkGiftAnswer(question: GiftQuestionRecord, response: string): { correct: boolean; stored: string } {
  if (question.kind === 'riddle') {
    return { correct: riddleMatches(response, question.correctAnswer), stored: response }
  }
  const index = question.options.findIndex((option) => option === response)
  return { correct: index >= 0 && index === question.correctIndex, stored: index >= 0 ? response : response }
}

export type { FilmTransition }
