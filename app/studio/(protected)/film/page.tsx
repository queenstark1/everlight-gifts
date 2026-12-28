import type { Metadata } from 'next'

import { FilmManager } from '@/components/studio/film-manager'
import { getSettings, listMedia, listScenes } from '@/lib/db'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Memory film' }

export default function StudioFilmPage() {
  const settings = getSettings()

  return (
    <FilmManager
      filmCopy={settings.filmCopy}
      initialScenes={listScenes()}
      initialMedia={listMedia()}
    />
  )
}
