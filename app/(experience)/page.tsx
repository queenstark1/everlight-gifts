import { WelcomeScreen } from '@/components/celebration/welcome-screen'
import { getSettings } from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function WelcomePage() {
  const settings = getSettings()
  return <WelcomeScreen settings={{ brand: settings.brand, welcome: settings.welcome }} />
}
