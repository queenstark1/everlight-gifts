import type { Metadata } from 'next'

import { WishManager } from '@/components/studio/wish-manager'
import { listWishes } from '@/lib/db'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Family wishes' }

export default function StudioWishesPage() {
  return <WishManager initialWishes={listWishes()} />
}
