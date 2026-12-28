import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

import { ExperienceWizard } from '@/components/studio/gifts/experience-wizard'
import { PageHeader } from '@/components/studio/ui'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Create a new experience' }

export default function NewExperiencePage() {
  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Create new experience"
        title="A gift made only for them."
        description="Answer a few questions, choose a starting template, then shape every section. Nothing is published until you say so — and nothing uploaded here is shared with any other gift."
      >
        <Link href="/studio/experiences" className="btn-line">
          <ArrowLeft className="size-4" aria-hidden />
          All experiences
        </Link>
      </PageHeader>
      <ExperienceWizard />
    </div>
  )
}
