import { readFile, stat } from 'node:fs/promises'

function baseHeaders(contentType: string, size: number, cacheControl: string) {
  return {
    'Content-Type': contentType,
    'Accept-Ranges': 'bytes',
    'Content-Length': String(size),
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  }
}

/** Streams a file from disk with HTTP range support (needed for seekable audio/video). */
export async function serveStoredFile(
  request: Request,
  filePath: string,
  contentType: string,
  options: { cacheControl?: string; missing?: () => Response } = {},
): Promise<Response> {
  const cacheControl = options.cacheControl ?? 'private, max-age=3600'
  const missing = options.missing ?? (() => new Response('Not found', { status: 404 }))
  let size: number
  try {
    size = (await stat(filePath)).size
  } catch {
    return missing()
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
      const file = await readFile(filePath)
      const chunk = file.subarray(start, end + 1)
      return new Response(new Uint8Array(chunk), {
        status: 206,
        headers: {
          ...baseHeaders(contentType, chunk.length, cacheControl),
          'Content-Range': `bytes ${start}-${end}/${size}`,
        },
      })
    } catch {
      return missing()
    }
  }

  try {
    const file = await readFile(filePath)
    return new Response(new Uint8Array(file), { status: 200, headers: baseHeaders(contentType, file.length, cacheControl) })
  } catch {
    return missing()
  }
}
