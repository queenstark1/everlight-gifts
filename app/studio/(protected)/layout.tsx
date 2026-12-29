import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { StudioShell } from '@/components/studio/studio-shell'
import { getAdminSession } from '@/lib/auth'
import { getSettings } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: { default: 'Studio', template: '%s · Studio' },
  robots: { index: false, follow: false },
}

export default async function ProtectedStudioLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession()
  if (!session) redirect('/studio/login')

  const settings = await getSettings()
  return (
    <StudioShell email={session.email} brandName={settings.brand.name}>
      {children}
    </StudioShell>
  )
}
