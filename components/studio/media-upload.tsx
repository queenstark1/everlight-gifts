'use client'

import { useId, useRef, useState } from 'react'
import { Loader2, Upload } from 'lucide-react'
import { toast } from 'sonner'

import { uploadMediaAction } from '@/lib/actions/studio'
import type { MediaItem } from '@/lib/content'
import { cn } from '@/lib/utils'

type MediaUploadProps = {
  accept?: 'image' | 'audio' | 'any'
  onUploaded: (item: MediaItem) => void
  className?: string
  label?: string
  hint?: string
  compact?: boolean
}

const ACCEPT_ATTR = {
  image: 'image/jpeg,image/png,image/webp,image/gif,image/avif',
  audio: 'audio/mpeg,audio/mp4,audio/wav,audio/ogg,.mp3,.m4a,.wav,.ogg',
  any: 'image/jpeg,image/png,image/webp,image/gif,image/avif,audio/mpeg,audio/mp4,audio/wav,audio/ogg,.mp3,.m4a,.wav,.ogg',
}

export function MediaUpload({ accept = 'any', onUploaded, className, label, hint, compact = false }: MediaUploadProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)

  const defaultLabel =
    accept === 'image'
      ? 'Add a photo'
      : accept === 'audio'
        ? 'Add a music track'
        : 'Add a photo or music track'
  const defaultHint =
    accept === 'image'
      ? 'JPG, PNG, WebP, GIF or AVIF · up to 12 MB'
      : accept === 'audio'
        ? 'MP3, M4A, WAV or OGG · up to 40 MB'
        : 'Photos up to 12 MB · audio up to 40 MB'

  async function upload(file: File | null | undefined) {
    if (!file || uploading) return
    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      const result = await uploadMediaAction(formData)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      if (result.data) {
        toast.success(result.message ?? 'File uploaded.')
        onUploaded(result.data)
      }
    } catch {
      toast.error('The upload failed. Please check the file and try again.')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  return (
    <label
      htmlFor={inputId}
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        void upload(event.dataTransfer.files?.[0])
      }}
      className={cn(
        'flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-border bg-muted/35 transition-colors hover:border-ring/70 hover:bg-muted/60 focus-within:ring-2 focus-within:ring-ring/35',
        compact ? 'px-3.5 py-2.5' : 'px-4 py-4',
        dragging && 'border-ring bg-muted',
        uploading && 'pointer-events-none opacity-70',
        className,
      )}
      aria-busy={uploading}
    >
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPT_ATTR[accept]}
        className="sr-only"
        disabled={uploading}
        onChange={(event) => void upload(event.target.files?.[0])}
      />
      <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-card text-muted-foreground">
        {uploading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" strokeWidth={1.8} aria-hidden />}
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">
          {uploading ? 'Uploading…' : dragging ? 'Drop to upload' : (label ?? defaultLabel)}
        </span>
        {compact ? null : <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">{hint ?? defaultHint}</span>}
      </span>
    </label>
  )
}
