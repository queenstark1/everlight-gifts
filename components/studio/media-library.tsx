'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Headphones, Image as ImageIcon, Music2 } from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmButton } from '@/components/studio/confirm-button'
import { MediaUpload } from '@/components/studio/media-upload'
import { EmptyState, PageHeader, SectionCard } from '@/components/studio/ui'
import { deleteMediaAction } from '@/lib/actions/studio'
import { BUILT_IN_AUDIO, BUILT_IN_IMAGES, type MediaItem } from '@/lib/content'
import { formatDate, formatFileSize } from '@/lib/format'

export function MediaLibrary({ initialMedia }: { initialMedia: MediaItem[] }) {
  const router = useRouter()
  const [media, setMedia] = useState<MediaItem[]>(initialMedia)
  const images = media.filter((item) => item.kind === 'image')
  const tracks = media.filter((item) => item.kind === 'audio')

  function addUploaded(item: MediaItem) {
    setMedia((previous) => [item, ...previous.filter((existing) => existing.id !== item.id)])
    router.refresh()
  }

  async function remove(item: MediaItem) {
    const result = await deleteMediaAction(item.id)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    setMedia((previous) => previous.filter((existing) => existing.id !== item.id))
    toast.success(result.message ?? 'File deleted.')
    router.refresh()
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Library"
        title="Media library"
        description="Every photo and music track you upload lives here. Uploads are validated, given a private server filename, and stored outside the public bundle — then served only to the experience when you use them."
      />

      <SectionCard title="Add to your library" description="Drop a file in, or click to browse. Uploads are available immediately in the film scene picker and music page.">
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <p className="field-label">Photographs</p>
            <MediaUpload accept="image" onUploaded={addUploaded} label="Upload a photograph" />
          </div>
          <div>
            <p className="field-label">Music</p>
            <MediaUpload accept="audio" onUploaded={addUploaded} label="Upload a music track" />
          </div>
        </div>
      </SectionCard>

      <div>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-[1.85rem] leading-tight font-medium text-ink">Your uploads</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {media.length === 0
                ? 'Nothing uploaded yet.'
                : `${images.length} photograph${images.length === 1 ? '' : 's'} · ${tracks.length} track${tracks.length === 1 ? '' : 's'}`}
            </p>
          </div>
          <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
            A file that is still in use can’t be deleted — swap it out in the film or music page first.
          </p>
        </div>

        {media.length === 0 ? (
          <EmptyState
            icon={<ImageIcon className="size-6" aria-hidden />}
            title="Your library is ready"
            description="Upload family photographs and a favourite song, then use them to replace the sample scenes and tracks."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {media.map((item) => (
              <article key={item.id} className="studio-card flex flex-col overflow-hidden">
                {item.kind === 'image' ? (
                  <div className="relative aspect-[3/2] w-full bg-muted">
                    <Image src={item.url} alt="" fill sizes="(max-width: 640px) 100vw, 360px" className="object-cover" />
                  </div>
                ) : (
                  <div className="flex aspect-[3/2] w-full flex-col items-center justify-center gap-3 bg-forest-900 px-5 text-ivory">
                    <span className="grid size-11 place-items-center rounded-full border border-gold/35 bg-gold/10 text-gold">
                      <Headphones className="size-5" strokeWidth={1.6} aria-hidden />
                    </span>
                    <p className="max-w-full truncate font-serif text-lg text-ivory">{item.originalName}</p>
                    <audio controls preload="metadata" src={item.url} className="h-9 w-full max-w-[240px]" aria-label={`Preview ${item.originalName}`} />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start gap-2">
                    {item.kind === 'image' ? (
                      <ImageIcon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    ) : (
                      <Music2 className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden />
                    )}
                    <p className="min-w-0 flex-1 truncate text-sm font-semibold text-ink" title={item.originalName}>
                      {item.originalName}
                    </p>
                  </div>
                  <p className="mt-1 text-[0.68rem] text-muted-foreground">
                    {formatFileSize(item.size)} · {item.kind === 'image' ? 'Photo' : 'Music'} · {formatDate(item.createdAt)}
                  </p>
                  <p className="mt-2 truncate rounded-md bg-muted/50 px-2 py-1 font-mono text-[0.65rem] text-muted-foreground" title={item.url}>
                    {item.url}
                  </p>
                  <div className="mt-auto flex justify-end pt-4">
                    <ConfirmButton onConfirm={() => remove(item)} label="Delete file" confirmLabel="Confirm delete" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <SectionCard
        title="Included collection"
        description="These photographs and tracks ship with Everlight and are always available in the pickers. They can’t be deleted."
        bodyClassName="space-y-6 p-5 sm:p-6"
      >
        <div>
          <p className="field-label">Photographs</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {BUILT_IN_IMAGES.map((image) => (
              <div key={image.url} className="overflow-hidden rounded-xl border border-border bg-muted/35">
                <div className="relative aspect-[3/2] w-full">
                  <Image src={image.url} alt="" fill sizes="(max-width: 640px) 50vw, 220px" className="object-cover" />
                </div>
                <p className="truncate px-3 py-2 text-[0.7rem] font-medium text-muted-foreground">{image.name}</p>
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="field-label">Music</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {BUILT_IN_AUDIO.map((track) => (
              <div key={track.url} className="rounded-xl border border-border bg-muted/35 p-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-lg border border-border bg-card text-primary">
                    <Music2 className="size-4" strokeWidth={1.7} aria-hidden />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">{track.name}</p>
                    <p className="text-[0.68rem] text-muted-foreground">{track.note}</p>
                  </div>
                </div>
                <audio controls preload="metadata" src={track.url} className="mt-3 h-9 w-full" aria-label={`Preview ${track.name}`} />
              </div>
            ))}
          </div>
        </div>
      </SectionCard>
    </div>
  )
}
