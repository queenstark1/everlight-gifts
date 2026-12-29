import type { Metadata } from 'next'

import { FilmManager } from '@/components/studio/film-manager'
import { getSettings, listMedia, listScenes } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Memory film' }

export default async function StudioFilmPage() {
  const settings = await getSettings()

  return (
    <FilmManager
      filmCopy={settings.filmCopy}
      initialScenes={await listScenes()}
      initialMedia={await listMedia()}
    />
  )
}
