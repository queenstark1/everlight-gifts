import { FilmExperience } from '@/components/celebration/film-experience'
import { getSettings, listScenes } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export default async function FilmPage() {
  const settings = await getSettings()
  const scenes = await listScenes({ activeOnly: true })

  return (
    <FilmExperience
      brand={settings.brand}
      filmCopy={settings.filmCopy}
      memoryTitle={settings.audio.memoryTitle}
      scenes={scenes}
    />
  )
}
