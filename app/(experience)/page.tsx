import { WelcomeScreen } from '@/components/celebration/welcome-screen'
import { getSettings } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export default async function WelcomePage() {
  const settings = await getSettings()
  return <WelcomeScreen settings={{ brand: settings.brand, welcome: settings.welcome }} />
}
