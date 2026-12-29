import 'server-only'

import { randomUUID } from 'node:crypto'

import { createAdminClient } from '@/lib/supabase/admin'

const BUCKET = 'everlight-media'
const MAX_FILE_BYTES = 40 * 1024 * 1024
const MAX_IMAGE_BYTES = 12 * 1024 * 1024

export class MediaError extends Error {}

type DetectedFile = {
  mime: string
  ext: string
  kind: 'image' | 'audio'
}

function startsWith(buffer: Buffer, bytes: number[], offset = 0): boolean {
  if (buffer.length < offset + bytes.length) return false
  return bytes.every((byte, index) => buffer[offset + index] === byte)
}

function ascii(buffer: Buffer, start: number, end: number): string {
  return buffer.subarray(start, end).toString('ascii')
}

function detectFile(buffer: Buffer): DetectedFile | null {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) {
    return { mime: 'image/jpeg', ext: 'jpg', kind: 'image' }
  }

  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mime: 'image/png', ext: 'png', kind: 'image' }
  }

  if (startsWith(buffer, [0x47, 0x49, 0x46, 0x38])) {
    return { mime: 'image/gif', ext: 'gif', kind: 'image' }
  }

  if (buffer.length > 12 && ascii(buffer, 0, 4) === 'RIFF' && ascii(buffer, 8, 12) === 'WEBP') {
    return { mime: 'image/webp', ext: 'webp', kind: 'image' }
  }

  if (buffer.length > 12 && ascii(buffer, 4, 8) === 'ftyp') {
    const brand = ascii(buffer, 8, 12)
    const brands = ascii(buffer, 0, Math.min(buffer.length, 64))

    if (brand === 'avif' || brand === 'avis' || ((brand === 'mif1' || brand === 'msf1') && brands.includes('avif'))) {
      return { mime: 'image/avif', ext: 'avif', kind: 'image' }
    }

    if (['M4A ', 'M4B '].includes(brand)) {
      return { mime: 'audio/mp4', ext: 'm4a', kind: 'audio' }
    }
  }

  if (buffer.length > 12 && ascii(buffer, 0, 4) === 'RIFF' && ascii(buffer, 8, 12) === 'WAVE') {
    return { mime: 'audio/wav', ext: 'wav', kind: 'audio' }
  }

  if (startsWith(buffer, [0x4f, 0x67, 0x67, 0x53])) {
    return { mime: 'audio/ogg', ext: 'ogg', kind: 'audio' }
  }

  if (buffer.length > 3 && (ascii(buffer, 0, 3) === 'ID3' || (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0))) {
    return { mime: 'audio/mpeg', ext: 'mp3', kind: 'audio' }
  }

  return null
}

function cleanOriginalName(name: string): string {
  const base = name.replace(/\\/g, '/').split('/').pop() || 'upload'
  const cleaned = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, '').trim().slice(0, 160)
  return cleaned || 'upload'
}

export type StoredUpload = {
  filename: string
  url: string
  originalName: string
  mime: string
  size: number
  kind: 'image' | 'audio'
}

export async function storeUpload(file: File): Promise<StoredUpload> {
  if (!file || typeof file.arrayBuffer !== 'function') {
    throw new MediaError('Choose a file to upload.')
  }

  if (file.size <= 0) throw new MediaError('That file is empty.')

  if (file.size > MAX_FILE_BYTES) {
    throw new MediaError('That file is too large. The upload limit is 40 MB.')
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const detected = detectFile(buffer)

  if (!detected) {
    throw new MediaError(
      'Unsupported file. Upload a JPG, PNG, WebP, GIF or AVIF photo, or an MP3, M4A, WAV or OGG track.',
    )
  }

  if (detected.kind === 'image' && buffer.length > MAX_IMAGE_BYTES) {
    throw new MediaError('That photo is over 12 MB. Try compressing it to around 2000 pixels wide first.')
  }

  const filename = `${randomUUID()}.${detected.ext}`
  const objectPath = `media/${filename}`

  const supabase = createAdminClient()

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(objectPath, buffer, {
      contentType: detected.mime,
      cacheControl: '3600',
      upsert: false,
    })

  if (error) {
    throw new MediaError('The file could not be uploaded to storage. Please try again.')
  }

  return {
    filename,
    url: `/api/media/${filename}`,
    originalName: cleanOriginalName(file.name || 'upload'),
    mime: detected.mime,
    size: buffer.length,
    kind: detected.kind,
  }
}

export function uploadFilenamePattern(): RegExp {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|gif|avif|mp3|m4a|wav|ogg)$/i
}