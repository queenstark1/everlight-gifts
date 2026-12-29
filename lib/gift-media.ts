import 'server-only'

import { randomUUID } from 'node:crypto'

import { createAdminClient } from '@/lib/supabase/admin'
import type { MediaKind } from '@/lib/gift-content'

const BUCKET = 'everlight-media'
const MB = 1024 * 1024

export const GIFT_MAX_IMAGE_BYTES = 12 * MB
export const GIFT_MAX_AUDIO_BYTES = 40 * MB
export const GIFT_MAX_VIDEO_BYTES = 150 * MB

export class GiftMediaError extends Error {}

type Detected = { mime: string; ext: string; kind: MediaKind }

function startsWith(buffer: Buffer, bytes: number[]): boolean {
  if (buffer.length < bytes.length) return false
  return bytes.every((byte, index) => buffer[index] === byte)
}

function ascii(buffer: Buffer, start: number, end: number): string {
  return buffer.subarray(start, Math.min(end, buffer.length)).toString('ascii')
}

function detectImage(buffer: Buffer): Detected | null {
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return { mime: 'image/jpeg', ext: 'jpg', kind: 'image' }
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: 'image/png', ext: 'png', kind: 'image' }
  if (startsWith(buffer, [0x47, 0x49, 0x46, 0x38])) return { mime: 'image/gif', ext: 'gif', kind: 'image' }

  if (buffer.length > 12 && ascii(buffer, 0, 4) === 'RIFF' && ascii(buffer, 8, 12) === 'WEBP') {
    return { mime: 'image/webp', ext: 'webp', kind: 'image' }
  }

  if (buffer.length > 12 && ascii(buffer, 4, 8) === 'ftyp') {
    const brand = ascii(buffer, 8, 12)
    const head = ascii(buffer, 0, 64)

    if (brand === 'avif' || brand === 'avis' || ((brand === 'mif1' || brand === 'msf1') && head.includes('avif'))) {
      return { mime: 'image/avif', ext: 'avif', kind: 'image' }
    }
  }

  return null
}

function detectIsoAudio(buffer: Buffer): Detected | null {
  if (buffer.length > 12 && ascii(buffer, 4, 8) === 'ftyp') {
    const brand = ascii(buffer, 8, 12)
    if (brand === 'M4A ' || brand === 'M4B ') {
      return { mime: 'audio/mp4', ext: 'm4a', kind: 'audio' }
    }
  }
  return null
}

function detectIsoVideo(buffer: Buffer): Detected | null {
  if (buffer.length > 12 && ascii(buffer, 4, 8) === 'ftyp') {
    const brand = ascii(buffer, 8, 12).trim()

    if (brand.startsWith('M4A') || brand.startsWith('M4B')) return null

    const known = ['mp42', 'mp41', 'isom', 'iso2', 'iso5', 'iso6', 'avc1', 'mp4v', 'M4V', 'MSNV', 'dash', 'mmp4']

    if (known.includes(brand)) {
      return { mime: 'video/mp4', ext: 'mp4', kind: 'video' }
    }
  }

  if (startsWith(buffer, [0x1a, 0x45, 0xdf, 0xa3])) {
    return { mime: 'video/webm', ext: 'webm', kind: 'video' }
  }

  return null
}

function detectAudio(buffer: Buffer): Detected | null {
  const iso = detectIsoAudio(buffer)
  if (iso) return iso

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

function detect(buffer: Buffer, hint: MediaKind): Detected | null {
  if (hint === 'image') return detectImage(buffer)

  if (hint === 'video') {
    if (detectImage(buffer)) return null
    return detectIsoVideo(buffer)
  }

  const audio = detectAudio(buffer)
  if (audio) return audio

  if (buffer.length > 12 && ascii(buffer, 4, 8) === 'ftyp') {
    const video = detectIsoVideo(buffer)
    if (video) return { mime: 'audio/mp4', ext: 'm4a', kind: 'audio' }
  }

  return null
}

function cleanOriginalName(name: string): string {
  const base = name.replace(/\\/g, '/').split('/').pop() || 'upload'
  const cleaned = base.replace(/[\u0000-\u001f\u007f<>:"|?*]/g, '').trim().slice(0, 160)
  return cleaned || 'upload'
}

export type StoredGiftUpload = {
  filename: string
  originalName: string
  mime: string
  size: number
  kind: MediaKind
}

export async function storeGiftUpload(file: File, hint: MediaKind): Promise<StoredGiftUpload> {
  if (!file || typeof file.arrayBuffer !== 'function') {
    throw new GiftMediaError('Choose a file to upload.')
  }

  if (file.size <= 0) throw new GiftMediaError('That file is empty.')

  const limit =
    hint === 'image'
      ? GIFT_MAX_IMAGE_BYTES
      : hint === 'audio'
        ? GIFT_MAX_AUDIO_BYTES
        : GIFT_MAX_VIDEO_BYTES

  if (file.size > limit) {
    throw new GiftMediaError(
      hint === 'image'
        ? 'That photo is over 12 MB. Try compressing it to around 2000 pixels wide first.'
        : hint === 'audio'
          ? 'That track is over 40 MB. Try exporting it at a lower bitrate.'
          : 'That video is over 150 MB. Try exporting it at 1080p or lower.',
    )
  }

  const buffer = Buffer.from(await file.arrayBuffer())
  const detected = detect(buffer, hint)

  if (!detected) {
    throw new GiftMediaError(
      hint === 'image'
        ? 'Unsupported photo. Upload a JPG, PNG, WebP, GIF or AVIF image.'
        : hint === 'audio'
          ? 'Unsupported audio. Upload an MP3, M4A, WAV or OGG track.'
          : 'Unsupported video. Upload an MP4 (H.264) or WebM file.',
    )
  }

  const filename = `${randomUUID()}.${detected.ext}`
  const objectPath = `gift-media/${filename}`

  const supabase = createAdminClient()

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(objectPath, buffer, {
      contentType: detected.mime,
      cacheControl: '3600',
      upsert: false,
    })

  if (error) {
    throw new GiftMediaError('The file could not be uploaded to storage. Please try again.')
  }

  return {
    filename,
    originalName: cleanOriginalName(file.name || 'upload'),
    mime: detected.mime,
    size: buffer.length,
    kind: detected.kind,
  }
}

export function giftUploadFilenamePattern(): RegExp {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|jpeg|png|webp|gif|avif|mp4|webm|mp3|m4a|wav|ogg)$/i
}