import type { Metadata } from 'next'

import { MediaLibrary } from '@/components/studio/media-library'
import { listMedia } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Media' }

export default async function StudioMediaPage() {
  return <MediaLibrary initialMedia={await listMedia()} />
}
