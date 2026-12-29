import type { Metadata } from 'next'
import Link from 'next/link'
import { Plus } from 'lucide-react'

import { ExperienceList } from '@/components/studio/gifts/experience-list'
import { PageHeader } from '@/components/studio/ui'
import { OCCASIONS, type ExperienceStatus } from '@/lib/gift-content'
import { listExperienceCards } from '@/lib/gift-view'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'My personalized gifts' }

type SearchParams = Promise<{ status?: string; occasion?: string; q?: string }>

export default async function ExperiencesPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const status: ExperienceStatus | undefined =
    params.status === 'draft' || params.status === 'published' || params.status === 'archived' ? params.status : undefined
  const occasion = typeof params.occasion === 'string' ? params.occasion.trim().slice(0, 60) : ''
  const q = typeof params.q === 'string' ? params.q.trim().slice(0, 80) : ''

  const cards = await listExperienceCards({ status, occasion: occasion || undefined, q })
  const occasions = Array.from(new Set([...OCCASIONS.filter((value) => value !== 'Custom occasion'), ...cards.map((card) => card.occasion)])).sort()

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="My personalized gifts"
        title="Gifts, made personal."
        description="Each recipient gets their own private experience — photographs, music, film, questions and messages. A gift only opens through its link once it is published."
      >
        <Link href="/studio/experiences/new" className="btn-ink">
          <Plus className="size-4" aria-hidden />
          Create new experience
        </Link>
      </PageHeader>

      <ExperienceList cards={cards} occasions={occasions} query={{ status: status ?? '', occasion, q }} />
    </div>
  )
}
