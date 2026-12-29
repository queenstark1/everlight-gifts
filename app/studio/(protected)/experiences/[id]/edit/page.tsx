import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ExternalLink } from 'lucide-react'

import { ExperienceEditor } from '@/components/studio/gifts/experience-editor'
import { PageHeader } from '@/components/studio/ui'
import { STATUS_LABELS } from '@/lib/gift-content'
import { getAdminDetail } from '@/lib/gift-view'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Edit experience' }

export default async function EditExperiencePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const detail = await getAdminDetail(id)
  if (!detail) notFound()
  const { experience } = detail

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow={`${STATUS_LABELS[experience.status]} · ${experience.occasion}`}
        title={experience.giftTitle}
        description={`A personalized gift for ${experience.recipientName}. Every change here affects only this recipient’s experience.`}
      >
        <Link href="/studio/experiences" className="btn-line">
          <ArrowLeft className="size-4" aria-hidden />
          All experiences
        </Link>
        <a href={`/preview/${experience.id}`} target="_blank" rel="noreferrer" className="btn-ink">
          Preview gift
          <ExternalLink className="size-4" aria-hidden />
        </a>
      </PageHeader>
      <ExperienceEditor detail={detail} />
    </div>
  )
}
