import type { Metadata } from 'next'

import { MusicManager } from '@/components/studio/music-manager'
import { getSettings, listMedia } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Music & sound' }

export default async function StudioMusicPage() {
  const settings = await getSettings()
  return <MusicManager initial={settings.audio} initialMedia={await listMedia()} />
}
