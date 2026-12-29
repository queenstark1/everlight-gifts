import { getAdminSession } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { giftUploadFilenamePattern } from '@/lib/gift-media'
import { getGiftExperience, getGiftMediaByFilename } from '@/lib/gift-store'
import { isGiftUnlocked } from '@/lib/gift-access'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const idPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const BUCKET = 'everlight-media'

async function handle(params: Promise<{ experienceId: string; filename: string }>) {
  const { experienceId, filename } = await params

  if (!idPattern.test(experienceId) || !giftUploadFilenamePattern().test(filename)) {
    return new Response('Not found', { status: 404 })
  }

  const experience = await getGiftExperience(experienceId)
  if (!experience) return new Response('Not found', { status: 404 })

  const admin = await getAdminSession()

  if (experience.status !== 'published' && !admin) {
    return new Response('Not found', { status: 404 })
  }

  if (experience.status === 'published' && !admin) {
    const unlocked = await isGiftUnlocked(experience)
    if (!unlocked) return new Response('Not found', { status: 404 })
  }

  const media = await getGiftMediaByFilename(experience.id, filename)
  if (!media) return new Response('Not found', { status: 404 })

  const supabase = createAdminClient()
  const objectPath = `gift-media/${filename}`

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(objectPath, 3600)

  if (error || !data?.signedUrl) {
    return new Response('Not found', { status: 404 })
  }

  return new Response(null, {
    status: 307,
    headers: {
      Location: data.signedUrl,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ experienceId: string; filename: string }> },
) {
  return handle(params)
}

export async function HEAD(
  _request: Request,
  { params }: { params: Promise<{ experienceId: string; filename: string }> },
) {
  const response = await handle(params)
  return new Response(null, {
    status: response.status,
    headers: response.headers,
  })
}