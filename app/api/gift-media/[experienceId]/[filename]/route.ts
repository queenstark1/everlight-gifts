import path from 'node:path'

import { getAdminSession } from '@/lib/auth'
import { UPLOAD_DIR } from '@/lib/db'
import { serveStoredFile } from '@/lib/file-response'
import { giftUploadFilenamePattern } from '@/lib/gift-media'
import { getGiftExperience, getGiftMediaByFilename } from '@/lib/gift-store'

const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Experience media is only served while its gift is published. Drafts, archived gifts and
 * unpublished links are admin-only (the preview route uses the admin session cookie).
 */
async function handle(request: Request, params: Promise<{ experienceId: string; filename: string }>) {
  const { experienceId, filename } = await params
  if (!idPattern.test(experienceId) || !giftUploadFilenamePattern().test(filename)) {
    return new Response('Not found', { status: 404 })
  }

  const experience = getGiftExperience(experienceId)
  if (!experience) return new Response('Not found', { status: 404 })

  if (experience.status !== 'published') {
    const admin = await getAdminSession()
    if (!admin) return new Response('Not found', { status: 404 })
  }

  const media = getGiftMediaByFilename(experience.id, filename)
  if (!media) return new Response('Not found', { status: 404 })

  const safePath = path.join(/* turbopackIgnore: true */ UPLOAD_DIR, path.basename(media.filename))
  const cacheControl = experience.status === 'published' ? 'private, max-age=3600' : 'private, no-store'
  return serveStoredFile(request, safePath, media.mime, { cacheControl })
}

export async function GET(request: Request, { params }: { params: Promise<{ experienceId: string; filename: string }> }) {
  return handle(request, params)
}

export async function HEAD(request: Request, { params }: { params: Promise<{ experienceId: string; filename: string }> }) {
  const response = await handle(request, params)
  return new Response(null, { status: response.status, headers: response.headers })
}
