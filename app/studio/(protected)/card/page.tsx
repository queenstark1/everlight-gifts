import type { Metadata } from 'next'

import { CardForm } from '@/components/studio/card-form'
import { getSettings } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Greeting card' }

export default async function StudioCardPage() {
  const settings = await getSettings()
  return <CardForm initial={settings.cardCopy} />
}
