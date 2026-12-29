import type { Metadata } from 'next'

import { ExperienceForm } from '@/components/studio/experience-form'
import { getSettings } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Words & welcome' }

export default async function StudioExperiencePage() {
  const settings = await getSettings()
  const { eyebrow, introTitle, introBody, startLabel, highTitle, highBody, midTitle, midBody, lowTitle, lowBody } =
    settings.quizCopy

  return (
    <ExperienceForm
      initial={{
        brand: settings.brand,
        welcome: settings.welcome,
        narrative: settings.narrative,
        quizCopy: { eyebrow, introTitle, introBody, startLabel, highTitle, highBody, midTitle, midBody, lowTitle, lowBody },
        seo: settings.seo,
      }}
    />
  )
}
