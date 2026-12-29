import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { GiftExperience } from '@/components/gift/gift-experience'
import { getAdminSession } from '@/lib/auth'
import { getSettings } from '@/lib/supabase/site-store'
import { getGiftExperience, getPublicGiftDetail } from '@/lib/gift-store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Gift preview',
  robots: { index: false, follow: false, nocache: true },
}

export default async function GiftPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await getAdminSession()
  if (!session) redirect('/studio/login')

  const { id } = await params
  const experience = await getGiftExperience(id)
  if (!experience) notFound()

  const detail = await getPublicGiftDetail(experience)
  let defaultSender = 'Someone who loves you'
  try {
    defaultSender = (await getSettings()).brand.familyName
  } catch {
    // ignore settings read problems in preview
  }

  return <GiftExperience detail={detail} preview defaultSender={defaultSender} backHref={`/studio/experiences/${experience.id}/edit`} />
}
