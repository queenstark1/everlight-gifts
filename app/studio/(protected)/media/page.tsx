import type { Metadata } from 'next'

import { MediaLibrary } from '@/components/studio/media-library'
import { listMedia } from '@/lib/db'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Media' }

export default function StudioMediaPage() {
  return <MediaLibrary initialMedia={listMedia()} />
}
