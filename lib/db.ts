import 'server-only'

import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

import {
  DEFAULT_SETTINGS,
  SEED_QUESTIONS,
  SEED_SCENES,
  SEED_WISHES,
  type MediaItem,
  type MemoryScene,
  type QuizQuestion,
  type SiteSettings,
  type VisitorRecord,
  type Wish,
} from '@/lib/content'

export const DATA_DIR = path.join(process.cwd(), 'data')
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads')

const globalStore = globalThis as typeof globalThis & { __everlightDb?: DatabaseSync; __everlightSchemaVersion?: number }

const SCHEMA_VERSION = 2

export function getDb(): DatabaseSync {
  let db = globalStore.__everlightDb
  if (!db) {
    mkdirSync(UPLOAD_DIR, { recursive: true })
    db = new DatabaseSync(path.join(DATA_DIR, 'everlight.db'))
    db.exec('PRAGMA journal_mode = WAL;')
    db.exec('PRAGMA busy_timeout = 5000;')
    db.exec('PRAGMA foreign_keys = ON;')
    globalStore.__everlightDb = db
  }
  // Re-run idempotent migrations after a hot reload so new tables appear without a restart.
  if (globalStore.__everlightSchemaVersion !== SCHEMA_VERSION) {
    createSchema(db)
    seedIfNeeded(db)
    globalStore.__everlightSchemaVersion = SCHEMA_VERSION
  }
  return db
}

function createSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      prompt TEXT NOT NULL,
      options TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scenes (
      id TEXT PRIMARY KEY,
      eyebrow TEXT NOT NULL,
      title TEXT NOT NULL,
      caption TEXT NOT NULL,
      date_label TEXT NOT NULL,
      location TEXT NOT NULL,
      image_url TEXT NOT NULL,
      position INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS wishes (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      message TEXT NOT NULL,
      approved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS visitors (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      quiz_score INTEGER,
      quiz_total INTEGER,
      film_completed INTEGER NOT NULL DEFAULT 0,
      card_opened INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY,
      filename TEXT NOT NULL UNIQUE,
      url TEXT NOT NULL,
      original_name TEXT NOT NULL,
      mime TEXT NOT NULL,
      size INTEGER NOT NULL,
      kind TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_questions_position ON questions(position);
    CREATE INDEX IF NOT EXISTS idx_scenes_position ON scenes(position);
    CREATE INDEX IF NOT EXISTS idx_wishes_approved ON wishes(approved, created_at);

    /* ------------------------------------------------------------------ */
    /* Personalized gift experiences (multi-recipient)                     */
    /* ------------------------------------------------------------------ */

    CREATE TABLE IF NOT EXISTS experiences (
      id TEXT PRIMARY KEY,
      recipient_name TEXT NOT NULL,
      preferred_name TEXT NOT NULL DEFAULT '',
      occasion TEXT NOT NULL DEFAULT 'Just Because',
      relationship TEXT NOT NULL DEFAULT '',
      gift_title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      recipient_email TEXT NOT NULL DEFAULT '',
      sender_name TEXT NOT NULL DEFAULT '',
      slug TEXT NOT NULL UNIQUE,
      access_token TEXT NOT NULL UNIQUE,
      access_pin_hash TEXT,
      template TEXT NOT NULL DEFAULT 'custom',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
      theme TEXT NOT NULL DEFAULT '{}',
      vars TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      published_at TEXT
    );

    CREATE TABLE IF NOT EXISTS experience_media (
      id TEXT PRIMARY KEY,
      experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
      filename TEXT NOT NULL,
      url TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('image', 'video', 'audio')),
      mime TEXT NOT NULL,
      size INTEGER NOT NULL,
      original_name TEXT NOT NULL,
      caption TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL DEFAULT 0,
      is_cover INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      UNIQUE (experience_id, filename)
    );

    CREATE TABLE IF NOT EXISTS experience_sections (
      id TEXT PRIMARY KEY,
      experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
      section_type TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT '',
      content TEXT NOT NULL DEFAULT '{}',
      config TEXT NOT NULL DEFAULT '{}',
      position INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS experience_music (
      id TEXT PRIMARY KEY,
      experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
      music_type TEXT NOT NULL CHECK (music_type IN ('welcome', 'memory', 'background')),
      url TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL DEFAULT '',
      config TEXT NOT NULL DEFAULT '{}',
      updated_at TEXT NOT NULL,
      UNIQUE (experience_id, music_type)
    );

    CREATE TABLE IF NOT EXISTS experience_questions (
      id TEXT PRIMARY KEY,
      experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
      kind TEXT NOT NULL DEFAULT 'quiz' CHECK (kind IN ('quiz', 'riddle')),
      prompt TEXT NOT NULL,
      options TEXT NOT NULL DEFAULT '[]',
      correct_index INTEGER NOT NULL DEFAULT 0,
      correct_answer TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS experience_visitors (
      id TEXT PRIMARY KEY,
      experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
      visitor_id TEXT NOT NULL,
      visitor_name TEXT NOT NULL,
      quiz_score INTEGER,
      quiz_total INTEGER,
      progress TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL,
      last_seen_at TEXT NOT NULL,
      UNIQUE (experience_id, visitor_id)
    );

    CREATE TABLE IF NOT EXISTS experience_responses (
      id TEXT PRIMARY KEY,
      experience_id TEXT NOT NULL REFERENCES experiences(id) ON DELETE CASCADE,
      visitor_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      response TEXT NOT NULL,
      is_correct INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_experiences_status ON experiences(status, updated_at);
    CREATE INDEX IF NOT EXISTS idx_experience_media_experience ON experience_media(experience_id, position);
    CREATE INDEX IF NOT EXISTS idx_experience_sections_experience ON experience_sections(experience_id, position);
    CREATE INDEX IF NOT EXISTS idx_experience_questions_experience ON experience_questions(experience_id, position);
    CREATE INDEX IF NOT EXISTS idx_experience_visitors_experience ON experience_visitors(experience_id, last_seen_at);
    CREATE INDEX IF NOT EXISTS idx_experience_responses_experience ON experience_responses(experience_id, created_at);
  `)

  // Wishes exist for the original family celebration (experience_id IS NULL) and for gifts.
  const wishColumns = db.prepare('PRAGMA table_info(wishes)').all() as unknown as { name: string }[]
  if (!wishColumns.some((column) => column.name === 'experience_id')) {
    db.exec('ALTER TABLE wishes ADD COLUMN experience_id TEXT REFERENCES experiences(id) ON DELETE CASCADE')
  }
  db.exec('CREATE INDEX IF NOT EXISTS idx_wishes_experience ON wishes(experience_id, approved, created_at)')
}

function seedIfNeeded(db: DatabaseSync) {
  const seeded = db.prepare("SELECT value FROM settings WHERE key = 'site'").get()
  if (seeded) return

  const now = new Date().toISOString()
  db.exec('BEGIN IMMEDIATE')
  try {
    db.prepare('INSERT OR IGNORE INTO settings (key, value, updated_at) VALUES (?, ?, ?)').run(
      'site',
      JSON.stringify(DEFAULT_SETTINGS),
      now,
    )

    const countQuestions = db.prepare('SELECT COUNT(*) AS count FROM questions').get() as { count: number }
    if (Number(countQuestions.count) === 0) {
      const insertQuestion = db.prepare(`
        INSERT INTO questions (id, category, prompt, options, correct_index, note, position, active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      SEED_QUESTIONS.forEach((question, index) => {
        insertQuestion.run(
          question.id,
          question.category,
          question.prompt,
          JSON.stringify(question.options),
          question.correctIndex,
          question.note,
          index,
          question.active ? 1 : 0,
          now,
          now,
        )
      })
    }

    const countScenes = db.prepare('SELECT COUNT(*) AS count FROM scenes').get() as { count: number }
    if (Number(countScenes.count) === 0) {
      const insertScene = db.prepare(`
        INSERT INTO scenes (id, eyebrow, title, caption, date_label, location, image_url, position, active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      SEED_SCENES.forEach((scene, index) => {
        insertScene.run(
          scene.id,
          scene.eyebrow,
          scene.title,
          scene.caption,
          scene.dateLabel,
          scene.location,
          scene.imageUrl,
          index,
          scene.active ? 1 : 0,
          now,
          now,
        )
      })
    }

    const countWishes = db.prepare('SELECT COUNT(*) AS count FROM wishes').get() as { count: number }
    if (Number(countWishes.count) === 0) {
      const insertWish = db.prepare('INSERT INTO wishes (id, name, message, approved, created_at) VALUES (?, ?, ?, ?, ?)')
      SEED_WISHES.forEach((wish, index) => {
        const stamp = new Date(Date.now() - (SEED_WISHES.length - index) * 36 * 60 * 60 * 1000).toISOString()
        insertWish.run(randomUUID(), wish.name, wish.message, 1, stamp)
      })
    }

    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

/* -------------------------------------------------------------------------- */
/* Settings                                                                    */
/* -------------------------------------------------------------------------- */

function mergeSettings(base: SiteSettings, incoming: Partial<SiteSettings>): SiteSettings {
  const merged = { ...base } as Record<string, unknown>
  for (const [key, value] of Object.entries(incoming)) {
    const baseValue = (base as Record<string, unknown>)[key]
    if (value && typeof value === 'object' && !Array.isArray(value) && baseValue && typeof baseValue === 'object' && !Array.isArray(baseValue)) {
      merged[key] = { ...(baseValue as Record<string, unknown>), ...(value as Record<string, unknown>) }
    } else if (value !== undefined) {
      merged[key] = value
    }
  }
  return merged as SiteSettings
}

export function getSettings(): SiteSettings {
  const db = getDb()
  const row = db.prepare("SELECT value FROM settings WHERE key = 'site'").get() as { value: string } | undefined
  if (!row) return structuredClone(DEFAULT_SETTINGS)
  try {
    return mergeSettings(DEFAULT_SETTINGS, JSON.parse(row.value) as Partial<SiteSettings>)
  } catch {
    return structuredClone(DEFAULT_SETTINGS)
  }
}

export function saveSettings(next: SiteSettings): SiteSettings {
  const db = getDb()
  const now = new Date().toISOString()
  db.prepare(
    "INSERT INTO settings (key, value, updated_at) VALUES ('site', ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
  ).run(JSON.stringify(next), now)
  return next
}

export function updateSettings(patch: Partial<SiteSettings>): SiteSettings {
  const next = mergeSettings(getSettings(), patch)
  return saveSettings(next)
}

/* -------------------------------------------------------------------------- */
/* Quiz                                                                        */
/* -------------------------------------------------------------------------- */

type QuestionRow = {
  id: string
  category: string
  prompt: string
  options: string
  correct_index: number
  note: string
  position: number
  active: number
}

function mapQuestion(row: QuestionRow): QuizQuestion {
  let options: string[] = []
  try {
    const parsed = JSON.parse(row.options)
    if (Array.isArray(parsed)) options = parsed.map(String)
  } catch {
    options = []
  }
  return {
    id: row.id,
    category: row.category,
    prompt: row.prompt,
    options,
    correctIndex: Number(row.correct_index),
    note: row.note,
    position: Number(row.position),
    active: Boolean(row.active),
  }
}

export function listQuestions(options: { activeOnly?: boolean } = {}): QuizQuestion[] {
  const db = getDb()
  const rows = options.activeOnly
    ? (db.prepare('SELECT * FROM questions WHERE active = 1 ORDER BY position ASC, created_at ASC').all() as unknown as QuestionRow[])
    : (db.prepare('SELECT * FROM questions ORDER BY position ASC, created_at ASC').all() as unknown as QuestionRow[])
  return rows.map(mapQuestion)
}

export function getQuestion(id: string): QuizQuestion | null {
  const row = getDb().prepare('SELECT * FROM questions WHERE id = ?').get(id) as unknown as QuestionRow | undefined
  return row ? mapQuestion(row) : null
}

export function createQuestion(input: Omit<QuizQuestion, 'id' | 'position'>): QuizQuestion {
  const db = getDb()
  const next = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM questions').get() as { next: number }
  const id = randomUUID()
  const now = new Date().toISOString()
  db.prepare(`
    INSERT INTO questions (id, category, prompt, options, correct_index, note, position, active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, input.category, input.prompt, JSON.stringify(input.options), input.correctIndex, input.note, Number(next.next), input.active ? 1 : 0, now, now)
  return { ...input, id, position: Number(next.next) }
}

export function updateQuestion(id: string, input: Omit<QuizQuestion, 'id' | 'position'>): QuizQuestion | null {
  const db = getDb()
  const result = db.prepare(`
    UPDATE questions SET category = ?, prompt = ?, options = ?, correct_index = ?, note = ?, active = ?, updated_at = ?
    WHERE id = ?
  `).run(input.category, input.prompt, JSON.stringify(input.options), input.correctIndex, input.note, input.active ? 1 : 0, new Date().toISOString(), id)
  if (Number(result.changes) === 0) return null
  return getQuestion(id)
}

export function deleteQuestion(id: string): boolean {
  const result = getDb().prepare('DELETE FROM questions WHERE id = ?').run(id)
  return Number(result.changes) > 0
}

export function moveQuestion(id: string, direction: 'up' | 'down'): void {
  moveRow('questions', id, direction)
}

function moveRow(table: 'questions' | 'scenes', id: string, direction: 'up' | 'down') {
  const db = getDb()
  const rows = db.prepare(`SELECT id, position FROM ${table} ORDER BY position ASC, created_at ASC`).all() as unknown as { id: string; position: number }[]
  const index = rows.findIndex((row) => row.id === id)
  const target = direction === 'up' ? index - 1 : index + 1
  if (index < 0 || target < 0 || target >= rows.length) return
  const a = rows[index]
  const b = rows[target]
  db.exec('BEGIN IMMEDIATE')
  try {
    const update = db.prepare(`UPDATE ${table} SET position = ? WHERE id = ?`)
    update.run(b.position, a.id)
    update.run(a.position, b.id)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

/* -------------------------------------------------------------------------- */
/* Film scenes                                                                 */
/* -------------------------------------------------------------------------- */

type SceneRow = {
  id: string
  eyebrow: string
  title: string
  caption: string
  date_label: string
  location: string
  image_url: string
  position: number
  active: number
}

function mapScene(row: SceneRow): MemoryScene {
  return {
    id: row.id,
    eyebrow: row.eyebrow,
    title: row.title,
    caption: row.caption,
    dateLabel: row.date_label,
    location: row.location,
    imageUrl: row.image_url,
    position: Number(row.position),
    active: Boolean(row.active),
  }
}

export function listScenes(options: { activeOnly?: boolean } = {}): MemoryScene[] {
  const db = getDb()
  const rows = options.activeOnly
    ? (db.prepare('SELECT * FROM scenes WHERE active = 1 ORDER BY position ASC, created_at ASC').all() as unknown as SceneRow[])
    : (db.prepare('SELECT * FROM scenes ORDER BY position ASC, created_at ASC').all() as unknown as SceneRow[])
  return rows.map(mapScene)
}

export function getScene(id: string): MemoryScene | null {
  const row = getDb().prepare('SELECT * FROM scenes WHERE id = ?').get(id) as unknown as SceneRow | undefined
  return row ? mapScene(row) : null
}

export function createScene(input: Omit<MemoryScene, 'id' | 'position'>): MemoryScene {
  const db = getDb()
  const next = db.prepare('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM scenes').get() as { next: number }
  const id = randomUUID()
  const now = new Date().toISOString()
  db.prepare(`
    INSERT INTO scenes (id, eyebrow, title, caption, date_label, location, image_url, position, active, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, input.eyebrow, input.title, input.caption, input.dateLabel, input.location, input.imageUrl, Number(next.next), input.active ? 1 : 0, now, now)
  return { ...input, id, position: Number(next.next) }
}

export function updateScene(id: string, input: Omit<MemoryScene, 'id' | 'position'>): MemoryScene | null {
  const db = getDb()
  const result = db.prepare(`
    UPDATE scenes SET eyebrow = ?, title = ?, caption = ?, date_label = ?, location = ?, image_url = ?, active = ?, updated_at = ?
    WHERE id = ?
  `).run(input.eyebrow, input.title, input.caption, input.dateLabel, input.location, input.imageUrl, input.active ? 1 : 0, new Date().toISOString(), id)
  if (Number(result.changes) === 0) return null
  return getScene(id)
}

export function deleteScene(id: string): boolean {
  const result = getDb().prepare('DELETE FROM scenes WHERE id = ?').run(id)
  return Number(result.changes) > 0
}

export function moveScene(id: string, direction: 'up' | 'down'): void {
  moveRow('scenes', id, direction)
}

/* -------------------------------------------------------------------------- */
/* Wishes                                                                      */
/* -------------------------------------------------------------------------- */

type WishRow = { id: string; name: string; message: string; approved: number; created_at: string }

function mapWish(row: WishRow): Wish {
  return {
    id: row.id,
    name: row.name,
    message: row.message,
    approved: Boolean(row.approved),
    createdAt: row.created_at,
  }
}

export function listWishes(options: { approvedOnly?: boolean; experienceId?: string } = {}): Wish[] {
  const db = getDb()
  const experienceId = options.experienceId ?? null
  const rows = options.approvedOnly
    ? (db
        .prepare('SELECT * FROM wishes WHERE approved = 1 AND experience_id IS ? ORDER BY created_at DESC')
        .all(experienceId) as unknown as WishRow[])
    : (db
        .prepare('SELECT * FROM wishes WHERE experience_id IS ? ORDER BY approved ASC, created_at DESC')
        .all(experienceId) as unknown as WishRow[])
  return rows.map(mapWish)
}

export function createWish(name: string, message: string, approved = false, experienceId?: string): Wish {
  const id = randomUUID()
  const now = new Date().toISOString()
  getDb()
    .prepare('INSERT INTO wishes (id, name, message, approved, created_at, experience_id) VALUES (?, ?, ?, ?, ?, ?)')
    .run(id, name, message, approved ? 1 : 0, now, experienceId ?? null)
  return { id, name, message, approved, createdAt: now }
}

export function setWishApproved(id: string, approved: boolean, experienceId?: string): boolean {
  const db = getDb()
  const result =
    experienceId === undefined
      ? db.prepare('UPDATE wishes SET approved = ? WHERE id = ? AND experience_id IS NULL').run(approved ? 1 : 0, id)
      : db.prepare('UPDATE wishes SET approved = ? WHERE id = ? AND experience_id = ?').run(approved ? 1 : 0, id, experienceId)
  return Number(result.changes) > 0
}

export function deleteWish(id: string, experienceId?: string): boolean {
  const db = getDb()
  const result =
    experienceId === undefined
      ? db.prepare('DELETE FROM wishes WHERE id = ? AND experience_id IS NULL').run(id)
      : db.prepare('DELETE FROM wishes WHERE id = ? AND experience_id = ?').run(id, experienceId)
  return Number(result.changes) > 0
}

/* -------------------------------------------------------------------------- */
/* Media                                                                       */
/* -------------------------------------------------------------------------- */

type MediaRow = {
  id: string
  filename: string
  url: string
  original_name: string
  mime: string
  size: number
  kind: string
  created_at: string
}

function mapMedia(row: MediaRow): MediaItem {
  return {
    id: row.id,
    filename: row.filename,
    url: row.url,
    originalName: row.original_name,
    mime: row.mime,
    size: Number(row.size),
    kind: row.kind === 'audio' ? 'audio' : 'image',
    createdAt: row.created_at,
  }
}

export function listMedia(): MediaItem[] {
  const rows = getDb().prepare('SELECT * FROM media ORDER BY created_at DESC').all() as unknown as MediaRow[]
  return rows.map(mapMedia)
}

export function getMedia(id: string): MediaItem | null {
  const row = getDb().prepare('SELECT * FROM media WHERE id = ?').get(id) as unknown as MediaRow | undefined
  return row ? mapMedia(row) : null
}

export function getMediaByFilename(filename: string): MediaItem | null {
  const row = getDb().prepare('SELECT * FROM media WHERE filename = ?').get(filename) as unknown as MediaRow | undefined
  return row ? mapMedia(row) : null
}

export function createMedia(input: Omit<MediaItem, 'id' | 'createdAt'>): MediaItem {
  const id = randomUUID()
  const createdAt = new Date().toISOString()
  getDb().prepare(`
    INSERT INTO media (id, filename, url, original_name, mime, size, kind, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, input.filename, input.url, input.originalName, input.mime, input.size, input.kind, createdAt)
  return { ...input, id, createdAt }
}

export function deleteMediaRecord(id: string): MediaItem | null {
  const item = getMedia(id)
  if (!item) return null
  getDb().prepare('DELETE FROM media WHERE id = ?').run(id)
  return item
}

export function getMediaUsage(url: string): string[] {
  const usage: string[] = []
  const settings = getSettings()
  const needle = JSON.stringify(url)
  if (JSON.stringify(settings.audio).includes(needle)) usage.push('Music & sound')
  for (const scene of listScenes()) {
    if (scene.imageUrl === url) usage.push(`Film scene: ${scene.title}`)
  }
  return usage
}

/* -------------------------------------------------------------------------- */
/* Visitors                                                                    */
/* -------------------------------------------------------------------------- */

type VisitorRow = {
  id: string
  name: string
  quiz_score: number | null
  quiz_total: number | null
  film_completed: number
  card_opened: number
  created_at: string
  last_seen_at: string
}

function mapVisitor(row: VisitorRow): VisitorRecord {
  return {
    id: row.id,
    name: row.name,
    quizScore: row.quiz_score === null ? null : Number(row.quiz_score),
    quizTotal: row.quiz_total === null ? null : Number(row.quiz_total),
    filmCompleted: Boolean(row.film_completed),
    cardOpened: Boolean(row.card_opened),
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
  }
}

export function beginVisitor(id: string, name: string): void {
  const db = getDb()
  const now = new Date().toISOString()
  const existing = db.prepare('SELECT id FROM visitors WHERE id = ?').get(id) as { id: string } | undefined
  if (existing) {
    db.prepare('UPDATE visitors SET name = ?, last_seen_at = ? WHERE id = ?').run(name, now, id)
  } else {
    db.prepare('INSERT INTO visitors (id, name, created_at, last_seen_at) VALUES (?, ?, ?, ?)').run(id, name, now, now)
  }
}

export function recordVisitorQuiz(id: string, score: number, total: number): void {
  const db = getDb()
  const current = db.prepare('SELECT quiz_score, quiz_total FROM visitors WHERE id = ?').get(id) as
    | { quiz_score: number | null; quiz_total: number | null }
    | undefined
  if (!current) return
  const now = new Date().toISOString()
  const previousPercent =
    current.quiz_score !== null && current.quiz_total ? Number(current.quiz_score) / Number(current.quiz_total) : -1
  if (total > 0 && score / total >= previousPercent) {
    db.prepare('UPDATE visitors SET quiz_score = ?, quiz_total = ?, last_seen_at = ? WHERE id = ?').run(score, total, now, id)
  } else {
    db.prepare('UPDATE visitors SET last_seen_at = ? WHERE id = ?').run(now, id)
  }
}

export function recordVisitorFilm(id: string): void {
  getDb().prepare('UPDATE visitors SET film_completed = 1, last_seen_at = ? WHERE id = ?').run(new Date().toISOString(), id)
}

export function recordVisitorCard(id: string): void {
  getDb().prepare('UPDATE visitors SET card_opened = 1, last_seen_at = ? WHERE id = ?').run(new Date().toISOString(), id)
}

export function listVisitors(limit = 100): VisitorRecord[] {
  const rows = getDb().prepare('SELECT * FROM visitors ORDER BY last_seen_at DESC LIMIT ?').all(limit) as unknown as VisitorRow[]
  return rows.map(mapVisitor)
}

export function getStudioStats() {
  const db = getDb()
  const one = (sql: string) => Number((db.prepare(sql).get() as { count: number }).count)
  const visitors = listVisitors(1000)
  const quizzes = visitors.filter((visitor) => visitor.quizTotal && visitor.quizTotal > 0)
  const averagePercent = quizzes.length
    ? Math.round(quizzes.reduce((sum, visitor) => sum + ((visitor.quizScore ?? 0) / (visitor.quizTotal ?? 1)) * 100, 0) / quizzes.length)
    : null

  return {
    questions: one('SELECT COUNT(*) AS count FROM questions'),
    activeQuestions: one('SELECT COUNT(*) AS count FROM questions WHERE active = 1'),
    scenes: one('SELECT COUNT(*) AS count FROM scenes'),
    activeScenes: one('SELECT COUNT(*) AS count FROM scenes WHERE active = 1'),
    media: one('SELECT COUNT(*) AS count FROM media'),
    pendingWishes: one('SELECT COUNT(*) AS count FROM wishes WHERE approved = 0'),
    approvedWishes: one('SELECT COUNT(*) AS count FROM wishes WHERE approved = 1'),
    guests: visitors.length,
    quizCompleted: quizzes.length,
    averagePercent,
    filmsWatched: visitors.filter((visitor) => visitor.filmCompleted).length,
    cardsOpened: visitors.filter((visitor) => visitor.cardOpened).length,
  }
}
