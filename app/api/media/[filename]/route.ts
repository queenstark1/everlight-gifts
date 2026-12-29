import { createAdminClient } from '@/lib/supabase/admin'
import { getMediaByFilename } from '@/lib/supabase/site-store'
import { uploadFilenamePattern } from '@/lib/media'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const BUCKET = 'everlight-media'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ filename: string }> },
) {
  const { filename } = await params

  if (!uploadFilenamePattern().test(filename)) {
    return new Response('Not found', { status: 404 })
  }

  const media = await getMediaByFilename(filename)
  if (!media) return new Response('Not found', { status: 404 })

  const supabase = createAdminClient()
  const objectPath = `media/${filename}`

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
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': 'inline',
    },
  })
}

export async function HEAD(
  request: Request,
  context: { params: Promise<{ filename: string }> },
) {
  const response = await GET(request, context)

  return new Response(null, {
    status: response.status,
    headers: response.headers,
  })
}