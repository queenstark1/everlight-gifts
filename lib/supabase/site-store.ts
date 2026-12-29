import 'server-only'

import { randomUUID } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  DEFAULT_SETTINGS,
  type MediaItem,
  type MemoryScene,
  type QuizQuestion,
  type SiteSettings,
  type VisitorRecord,
  type Wish,
} from '@/lib/content'

function fail(error: { message: string } | null) {
  if (error) throw new Error(`Supabase error: ${error.message}`)
}

function mergeSettings(
  base: SiteSettings,
  incoming: Partial<SiteSettings>,
): SiteSettings {
  const merged = { ...base } as Record<string, unknown>

  for (const [key, value] of Object.entries(incoming)) {
    const existing = merged[key]

    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      existing &&
      typeof existing === 'object' &&
      !Array.isArray(existing)
    ) {
      merged[key] = { ...(existing as object), ...(value as object) }
    } else if (value !== undefined) {
      merged[key] = value
    }
  }

  return merged as SiteSettings
}

export async function getSettings(): Promise<SiteSettings> {
  const db = createAdminClient()
  const { data, error } = await db
    .from('settings')
    .select('value')
    .eq('key', 'site')
    .maybeSingle()

  fail(error)

  if (!data) return structuredClone(DEFAULT_SETTINGS)

  try {
    const value =
      typeof data.value === 'string'
        ? JSON.parse(data.value)
        : data.value

    return mergeSettings(DEFAULT_SETTINGS, value as Partial<SiteSettings>)
  } catch {
    return structuredClone(DEFAULT_SETTINGS)
  }
}

export async function saveSettings(
  next: SiteSettings,
): Promise<SiteSettings> {
  const db = createAdminClient()
  const { error } = await db.from('settings').upsert({
    key: 'site',
    value: JSON.stringify(next),
    updated_at: new Date().toISOString(),
  })

  fail(error)
  return next
}

export async function updateSettings(
  patch: Partial<SiteSettings>,
): Promise<SiteSettings> {
  return saveSettings(mergeSettings(await getSettings(), patch))
}

export async function listQuestions(
  options: { activeOnly?: boolean } = {},
): Promise<QuizQuestion[]> {
  const db = createAdminClient()
  let query = db.from('questions').select('*')

  if (options.activeOnly) query = query.eq('active', true)

  const { data, error } = await query
    .order('position')
    .order('created_at')

  fail(error)

  return (data ?? []).map(row => ({
    id: row.id,
    category: row.category,
    prompt: row.prompt,
    options: typeof row.options === 'string'
      ? JSON.parse(row.options)
      : row.options,
    correctIndex: row.correct_index,
    note: row.note,
    position: row.position,
    active: row.active,
  }))
}

export async function getQuestion(
  id: string,
): Promise<QuizQuestion | null> {
  const db = createAdminClient()
  const { data, error } = await db
    .from('questions')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  fail(error)
  if (!data) return null

  return {
    id: data.id,
    category: data.category,
    prompt: data.prompt,
    options: typeof data.options === 'string'
      ? JSON.parse(data.options)
      : data.options,
    correctIndex: data.correct_index,
    note: data.note,
    position: data.position,
    active: data.active,
  }
}

export async function createQuestion(
  input: Omit<QuizQuestion, 'id' | 'position'>,
): Promise<QuizQuestion> {
  const db = createAdminClient()
  const { data: last, error: readError } = await db
    .from('questions')
    .select('position')
    .order('position', { ascending: false })
    .limit(1)

  fail(readError)

  const position = (last?.[0]?.position ?? -1) + 1
  const row = {
    id: randomUUID(),
    category: input.category,
    prompt: input.prompt,
    options: input.options,
    correct_index: input.correctIndex,
    note: input.note,
    position,
    active: input.active,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }

  const { error } = await db.from('questions').insert(row)
  fail(error)

  return { ...input, id: row.id, position }
}

export async function updateQuestion(
  id: string,
  input: Omit<QuizQuestion, 'id' | 'position'>,
): Promise<QuizQuestion | null> {
  const db = createAdminClient()
  const { data, error } = await db
    .from('questions')
    .update({
      category: input.category,
      prompt: input.prompt,
      options: input.options,
      correct_index: input.correctIndex,
      note: input.note,
      active: input.active,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('id')
    .maybeSingle()

  fail(error)
  return data ? getQuestion(id) : null
}

export async function deleteQuestion(id: string): Promise<boolean> {
  const db = createAdminClient()
  const { data, error } = await db
    .from('questions')
    .delete()
    .eq('id', id)
    .select('id')

  fail(error)
  return Boolean(data?.length)
}

export async function listScenes(
  options: { activeOnly?: boolean } = {},
): Promise<MemoryScene[]> {
  const db = createAdminClient()
  let query = db.from('scenes').select('*')

  if (options.activeOnly) query = query.eq('active', true)

  const { data, error } = await query
    .order('position')
    .order('created_at')

  fail(error)

  return (data ?? []).map(row => ({
    id: row.id,
    eyebrow: row.eyebrow,
    title: row.title,
    caption: row.caption,
    dateLabel: row.date_label,
    location: row.location,
    imageUrl: row.image_url,
    position: row.position,
    active: row.active,
  }))
}

export async function getScene(id: string): Promise<MemoryScene | null> {
  const db = createAdminClient()
  const { data, error } = await db
    .from('scenes')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  fail(error)
  if (!data) return null

  return {
    id: data.id,
    eyebrow: data.eyebrow,
    title: data.title,
    caption: data.caption,
    dateLabel: data.date_label,
    location: data.location,
    imageUrl: data.image_url,
    position: data.position,
    active: data.active,
  }
}

export async function listWishes(
  options: { approvedOnly?: boolean; experienceId?: string } = {},
): Promise<Wish[]> {
  const db = createAdminClient()
  let query = db.from('wishes').select('*')

  query = options.experienceId
    ? query.eq('experience_id', options.experienceId)
    : query.is('experience_id', null)

  if (options.approvedOnly) query = query.eq('approved', true)

  const { data, error } = await query
    .order('approved')
    .order('created_at', { ascending: false })

  fail(error)

  return (data ?? []).map(row => ({
    id: row.id,
    name: row.name,
    message: row.message,
    approved: row.approved,
    createdAt: row.created_at,
  }))
}

export async function createWish(
  name: string,
  message: string,
  approved = false,
  experienceId?: string,
): Promise<Wish> {
  const db = createAdminClient()
  const row = {
    id: randomUUID(),
    name,
    message,
    approved,
    experience_id: experienceId ?? null,
    created_at: new Date().toISOString(),
  }

  const { error } = await db.from('wishes').insert(row)
  fail(error)

  return {
    id: row.id,
    name,
    message,
    approved,
    createdAt: row.created_at,
  }
}

export async function setWishApproved(
  id: string,
  approved: boolean,
  experienceId?: string,
): Promise<boolean> {
  const db = createAdminClient()
  let query = db.from('wishes')
    .update({ approved })
    .eq('id', id)

  query = experienceId
    ? query.eq('experience_id', experienceId)
    : query.is('experience_id', null)

  const { data, error } = await query.select('id')
  fail(error)
  return Boolean(data?.length)
}

export async function deleteWish(
  id: string,
  experienceId?: string,
): Promise<boolean> {
  const db = createAdminClient()
  let query = db.from('wishes').delete().eq('id', id)

  query = experienceId
    ? query.eq('experience_id', experienceId)
    : query.is('experience_id', null)

  const { data, error } = await query.select('id')
  fail(error)
  return Boolean(data?.length)
}

export async function listMedia(): Promise<MediaItem[]> {
  const db = createAdminClient()
  const { data, error } = await db
    .from('media')
    .select('*')
    .order('created_at', { ascending: false })

  fail(error)

  return (data ?? []).map(row => ({
    id: row.id,
    filename: row.filename,
    url: row.url,
    originalName: row.original_name,
    mime: row.mime,
    size: Number(row.size),
    kind: row.kind === 'audio' ? 'audio' : 'image',
    createdAt: row.created_at,
  }))
}

export async function getMedia(id: string): Promise<MediaItem | null> {
  const db = createAdminClient()
  const { data, error } = await db
    .from('media')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  fail(error)
  if (!data) return null

  return {
    id: data.id,
    filename: data.filename,
    url: data.url,
    originalName: data.original_name,
    mime: data.mime,
    size: Number(data.size),
    kind: data.kind === 'audio' ? 'audio' : 'image',
    createdAt: data.created_at,
  }
}

export async function getMediaByFilename(
  filename: string,
): Promise<MediaItem | null> {
  const db = createAdminClient()
  const { data, error } = await db
    .from('media')
    .select('*')
    .eq('filename', filename)
    .maybeSingle()

  fail(error)
  if (!data) return null

  return {
    id: data.id,
    filename: data.filename,
    url: data.url,
    originalName: data.original_name,
    mime: data.mime,
    size: Number(data.size),
    kind: data.kind === 'audio' ? 'audio' : 'image',
    createdAt: data.created_at,
  }
}

export async function beginVisitor(id: string, name: string): Promise<void> {
  const db = createAdminClient()
  const now = new Date().toISOString()

  const { error } = await db.from('visitors').upsert({
    id,
    name,
    last_seen_at: now,
    created_at: now,
  }, { onConflict: 'id' })

  fail(error)
}

export async function recordVisitorFilm(id: string): Promise<void> {
  const db = createAdminClient()
  const { error } = await db.from('visitors')
    .update({
      film_completed: true,
      last_seen_at: new Date().toISOString(),
    })
    .eq('id', id)

  fail(error)
}

export async function recordVisitorCard(id: string): Promise<void> {
  const db = createAdminClient()
  const { error } = await db.from('visitors')
    .update({
      card_opened: true,
      last_seen_at: new Date().toISOString(),
    })
    .eq('id', id)

  fail(error)
}

export async function listVisitors(limit = 100): Promise<VisitorRecord[]> {
  const db = createAdminClient()
  const { data, error } = await db.from('visitors')
    .select('*')
    .order('last_seen_at', { ascending: false })
    .limit(limit)

  fail(error)

  return (data ?? []).map(row => ({
    id: row.id,
    name: row.name,
    quizScore: row.quiz_score,
    quizTotal: row.quiz_total,
    filmCompleted: row.film_completed,
    cardOpened: row.card_opened,
    createdAt: row.created_at,
    lastSeenAt: row.last_seen_at,
  }))
}

// Additional operations required by the existing Studio and visitor actions.

export async function moveQuestion(
  id: string,
  direction: 'up' | 'down',
): Promise<void> {
  await movePosition('questions', id, direction)
}

export async function createScene(
  input: Omit<MemoryScene, 'id' | 'position'>,
): Promise<MemoryScene> {
  const db = createAdminClient()
  const { data: last, error: readError } = await db
    .from('scenes')
    .select('position')
    .order('position', { ascending: false })
    .limit(1)

  fail(readError)

  const position = (last?.[0]?.position ?? -1) + 1
  const id = randomUUID()
  const now = new Date().toISOString()

  const { error } = await db.from('scenes').insert({
    id,
    eyebrow: input.eyebrow,
    title: input.title,
    caption: input.caption,
    date_label: input.dateLabel,
    location: input.location,
    image_url: input.imageUrl,
    position,
    active: input.active,
    created_at: now,
    updated_at: now,
  })

  fail(error)
  return { ...input, id, position }
}

export async function updateScene(
  id: string,
  input: Omit<MemoryScene, 'id' | 'position'>,
): Promise<MemoryScene | null> {
  const db = createAdminClient()
  const { data, error } = await db
    .from('scenes')
    .update({
      eyebrow: input.eyebrow,
      title: input.title,
      caption: input.caption,
      date_label: input.dateLabel,
      location: input.location,
      image_url: input.imageUrl,
      active: input.active,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
    .select('id')
    .maybeSingle()

  fail(error)
  return data ? getScene(id) : null
}

export async function deleteScene(id: string): Promise<boolean> {
  const db = createAdminClient()
  const { data, error } = await db
    .from('scenes')
    .delete()
    .eq('id', id)
    .select('id')

  fail(error)
  return Boolean(data?.length)
}

export async function moveScene(
  id: string,
  direction: 'up' | 'down',
): Promise<void> {
  await movePosition('scenes', id, direction)
}

async function movePosition(
  table: 'questions' | 'scenes',
  id: string,
  direction: 'up' | 'down',
): Promise<void> {
  const db = createAdminClient()
  const { data, error } = await db
    .from(table)
    .select('id, position')
    .order('position')
    .order('created_at')

  fail(error)

  const rows = data ?? []
  const index = rows.findIndex(row => row.id === id)
  const target = direction === 'up' ? index - 1 : index + 1

  if (index < 0 || target < 0 || target >= rows.length) return

  const first = rows[index]
  const second = rows[target]

  const { error: firstError } = await db
    .from(table)
    .update({ position: second.position })
    .eq('id', first.id)

  fail(firstError)

  const { error: secondError } = await db
    .from(table)
    .update({ position: first.position })
    .eq('id', second.id)

  fail(secondError)
}

export async function createMedia(
  input: Omit<MediaItem, 'id' | 'createdAt'>,
): Promise<MediaItem> {
  const db = createAdminClient()
  const item: MediaItem = {
    ...input,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  }

  const { error } = await db.from('media').insert({
    id: item.id,
    filename: item.filename,
    url: item.url,
    original_name: item.originalName,
    mime: item.mime,
    size: item.size,
    kind: item.kind,
    created_at: item.createdAt,
  })

  fail(error)
  return item
}

export async function deleteMediaRecord(
  id: string,
): Promise<MediaItem | null> {
  const item = await getMedia(id)
  if (!item) return null

  const db = createAdminClient()
  const { error } = await db.from('media').delete().eq('id', id)
  fail(error)

  return item
}

export async function getMediaUsage(url: string): Promise<string[]> {
  const usage: string[] = []
  const settings = await getSettings()

  if (JSON.stringify(settings.audio).includes(JSON.stringify(url))) {
    usage.push('Music & sound')
  }

  for (const scene of await listScenes()) {
    if (scene.imageUrl === url) {
      usage.push(`Film scene: ${scene.title}`)
    }
  }

  return usage
}

export async function recordVisitorQuiz(
  id: string,
  score: number,
  total: number,
): Promise<void> {
  const db = createAdminClient()
  const { data, error } = await db
    .from('visitors')
    .select('quiz_score, quiz_total')
    .eq('id', id)
    .maybeSingle()

  fail(error)
  if (!data) return

  const previousPercent =
    data.quiz_score !== null && data.quiz_total
      ? Number(data.quiz_score) / Number(data.quiz_total)
      : -1

  const update: Record<string, unknown> = {
    last_seen_at: new Date().toISOString(),
  }

  if (total > 0 && score / total >= previousPercent) {
    update.quiz_score = score
    update.quiz_total = total
  }

  const { error: updateError } = await db
    .from('visitors')
    .update(update)
    .eq('id', id)

  fail(updateError)
}

export async function getStudioStats() {
  const db = createAdminClient()

  const [
    questions,
    activeQuestions,
    scenes,
    activeScenes,
    media,
    pendingWishes,
    approvedWishes,
    visitors,
  ] = await Promise.all([
    db.from('questions').select('id', { count: 'exact', head: true }),
    db.from('questions').select('id', { count: 'exact', head: true }).eq('active', true),
    db.from('scenes').select('id', { count: 'exact', head: true }),
    db.from('scenes').select('id', { count: 'exact', head: true }).eq('active', true),
    db.from('media').select('id', { count: 'exact', head: true }),
    db.from('wishes').select('id', { count: 'exact', head: true }).eq('approved', false),
    db.from('wishes').select('id', { count: 'exact', head: true }).eq('approved', true),
    listVisitors(1000),
  ])

  for (const result of [
    questions, activeQuestions, scenes, activeScenes,
    media, pendingWishes, approvedWishes,
  ]) {
    fail(result.error)
  }

  const quizzes = visitors.filter(
    visitor => visitor.quizTotal !== null && visitor.quizTotal > 0,
  )

  const averagePercent = quizzes.length
    ? Math.round(
        quizzes.reduce(
          (sum, visitor) =>
            sum +
            ((visitor.quizScore ?? 0) / (visitor.quizTotal ?? 1)) * 100,
          0,
        ) / quizzes.length,
      )
    : null

  return {
    questions: questions.count ?? 0,
    activeQuestions: activeQuestions.count ?? 0,
    scenes: scenes.count ?? 0,
    activeScenes: activeScenes.count ?? 0,
    media: media.count ?? 0,
    pendingWishes: pendingWishes.count ?? 0,
    approvedWishes: approvedWishes.count ?? 0,
    guests: visitors.length,
    quizCompleted: quizzes.length,
    averagePercent,
    filmsWatched: visitors.filter(visitor => visitor.filmCompleted).length,
    cardsOpened: visitors.filter(visitor => visitor.cardOpened).length,
  }
}
