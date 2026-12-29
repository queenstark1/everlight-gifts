import { AudioProvider } from '@/components/celebration/audio-provider'
import { ExperienceChrome } from '@/components/celebration/experience-chrome'
import { VisitorProvider } from '@/components/celebration/visitor-provider'
import { getSettings } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export default async function ExperienceLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSettings()

  return (
    <VisitorProvider>
      <AudioProvider
        welcome={{ url: settings.audio.welcomeUrl, title: settings.audio.welcomeTitle }}
        memory={{ url: settings.audio.memoryUrl, title: settings.audio.memoryTitle }}
      >
        <ExperienceChrome
          settings={{ brand: settings.brand, audio: settings.audio }}
        >
          {children}
        </ExperienceChrome>
      </AudioProvider>
    </VisitorProvider>
  )
}
