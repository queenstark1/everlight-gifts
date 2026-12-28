import type { Metadata } from 'next'

import { MusicManager } from '@/components/studio/music-manager'
import { getSettings, listMedia } from '@/lib/db'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Music & sound' }

export default function StudioMusicPage() {
  const settings = getSettings()
  return <MusicManager initial={settings.audio} initialMedia={listMedia()} />
}
