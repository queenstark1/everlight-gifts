import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { AdminAuth } from '@/components/studio/admin-auth'
import { getAdminSession } from '@/lib/auth'
import { getSettings } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Host Studio',
  robots: { index: false, follow: false },
}

export default async function StudioLoginPage() {
  const session = await getAdminSession()
  if (session) redirect('/studio')

  const settings = await getSettings()
  const setupRequired = false

  return (
    <AdminAuth
      setupRequired={setupRequired}
      brandName={settings.brand.name}
      familyName={settings.brand.familyName}
    />
  )
}
