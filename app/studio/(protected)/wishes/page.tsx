import type { Metadata } from 'next'

import { WishManager } from '@/components/studio/wish-manager'
import { listWishes } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Family wishes' }

export default async function StudioWishesPage() {
  return <WishManager initialWishes={await listWishes()} />
}
