'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Check, ChevronDown, Image as ImageIcon } from 'lucide-react'

import { MediaUpload } from '@/components/studio/media-upload'
import { BUILT_IN_IMAGES, type MediaItem } from '@/lib/content'
import { cn } from '@/lib/utils'

export function ImagePicker({
  value,
  onChange,
  uploads,
  onUploaded,
  label = 'Scene image',
}: {
  value: string
  onChange: (url: string) => void
  uploads: MediaItem[]
  onUploaded: (item: MediaItem) => void
  label?: string
}) {
  const [open, setOpen] = useState(false)
  const uploadedImages = uploads.filter((item) => item.kind === 'image')

  return (
    <div>
      <span className="field-label">{label}</span>
      <div className="flex items-center gap-3">
        <div className="relative h-[4.5rem] w-24 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
          {value ? (
            <Image src={value} alt="Selected image preview" fill sizes="96px" className="object-cover" />
          ) : (
            <span className="grid h-full place-items-center text-muted-foreground">
              <ImageIcon className="size-5" aria-hidden />
            </span>
          )}
        </div>
        <div className="min-w-0">
          <button
            type="button"
            className="btn-line"
            onClick={() => setOpen((current) => !current)}
            aria-expanded={open}
          >
            {open ? 'Close library' : 'Choose from library'}
            <ChevronDown className={cn('size-4 transition-transform', open && 'rotate-180')} aria-hidden />
          </button>
          <p className="mt-1.5 truncate text-[0.7rem] text-muted-foreground" title={value}>
            {value || 'No image selected'}
          </p>
        </div>
      </div>

      {open ? (
        <div className="fade-in mt-3 rounded-xl border border-border bg-muted/35 p-3.5">
          <p className="text-[0.62rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">Included collection</p>
          <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
            {BUILT_IN_IMAGES.map((image) => (
              <button
                key={image.url}
                type="button"
                title={image.name}
                aria-label={`Use ${image.name}`}
                aria-pressed={value === image.url}
                onClick={() => {
                  onChange(image.url)
                  setOpen(false)
                }}
                className={cn(
                  'group relative aspect-[3/2] overflow-hidden rounded-lg border-2 transition-colors',
                  value === image.url ? 'border-ring' : 'border-transparent hover:border-border',
                )}
              >
                <Image src={image.url} alt="" fill sizes="140px" className="object-cover" />
                {value === image.url ? (
                  <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                    <Check className="size-3" strokeWidth={2.5} aria-hidden />
                  </span>
                ) : null}
              </button>
            ))}
          </div>

          {uploadedImages.length > 0 ? (
            <>
              <p className="mt-4 text-[0.62rem] font-bold tracking-[0.14em] text-muted-foreground uppercase">
                Your uploads
              </p>
              <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {uploadedImages.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    title={item.originalName}
                    aria-label={`Use ${item.originalName}`}
                    aria-pressed={value === item.url}
                    onClick={() => {
                      onChange(item.url)
                      setOpen(false)
                    }}
                    className={cn(
                      'group relative aspect-[3/2] overflow-hidden rounded-lg border-2 bg-card transition-colors',
                      value === item.url ? 'border-ring' : 'border-transparent hover:border-border',
                    )}
                  >
                    <Image src={item.url} alt="" fill sizes="140px" className="object-cover" />
                    {value === item.url ? (
                      <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" strokeWidth={2.5} aria-hidden />
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </>
          ) : null}

          <div className="mt-3.5">
            <MediaUpload
              accept="image"
              compact
              label="Upload a new photo"
              onUploaded={(item) => {
                onUploaded(item)
                onChange(item.url)
                setOpen(false)
              }}
            />
          </div>
        </div>
      ) : null}
    </div>
  )
}
