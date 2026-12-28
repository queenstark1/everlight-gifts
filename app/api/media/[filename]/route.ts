import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'

import { getMediaByFilename, UPLOAD_DIR } from '@/lib/db'
import { uploadFilenamePattern } from '@/lib/media'

function baseHeaders(contentType: string, size: number) {
  return {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Content-Length': String(size),
    'Cache-Control': 'public, max-age=31536000, immutable',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ filename: string }> }) {
  const { filename } = await params
  if (!uploadFilenamePattern().test(filename)) {
    return new Response('Not found', { status: 404 })
  }
  const media = getMediaByFilename(filename)
  if (!media) return new Response('Not found', { status: 404 })

  const safePath = path.join(UPLOAD_DIR, path.basename(media.filename))
  let size: number
  try {
    const info = await stat(safePath)
    size = info.size
  } catch {
    return new Response('Not found', { status: 404 })
  }

  const range = request.headers.get('range')
  if (range) {
    const match = /^bytes=(\d*)-(\d*)$/.exec(range.trim())
    if (!match) return new Response('Range not satisfiable', { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
    let start = match[1] ? Number(match[1]) : 0
    let end = match[2] ? Number(match[2]) : size - 1
    if (!match[1] && match[2]) {
      start = Math.max(0, size - Number(match[2]))
      end = size - 1
    }
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end < start || start >= size) {
      return new Response('Range not satisfiable', { status: 416, headers: { 'Content-Range': `bytes */${size}` } })
    }
    end = Math.min(end, size - 1)
    try {
      const file = await readFile(safePath)
      const chunk = file.subarray(start, end + 1)
      return new Response(new Uint8Array(chunk), {
        status: 206,
        headers: {
          ...baseHeaders(media.mime, chunk.length),
          'Content-Range': `bytes ${start}-${end}/${size}`,
        },
      })
    } catch {
      return new Response('Not found', { status: 404 })
    }
  }

  try {
    const file = await readFile(safePath)
    return new Response(new Uint8Array(file), { status: 200, headers: baseHeaders(media.mime, file.length) })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}

export async function HEAD(request: Request, context: { params: Promise<{ filename: string }> }) {
  const response = await GET(request, context)
  return new Response(null, { status: response.status, headers: response.headers })
}
