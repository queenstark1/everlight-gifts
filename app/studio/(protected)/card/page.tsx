import type { Metadata } from 'next'

import { CardForm } from '@/components/studio/card-form'
import { getSettings } from '@/lib/db'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Greeting card' }

export default function StudioCardPage() {
  const settings = getSettings()
  return <CardForm initial={settings.cardCopy} />
}
