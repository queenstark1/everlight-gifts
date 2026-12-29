import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { GiftExperience } from '@/components/gift/gift-experience'
import { PinGate } from '@/components/gift/pin-gate'
import { getSettings } from '@/lib/supabase/site-store'
import { isGiftUnlocked } from '@/lib/gift-access'
import { getGiftExperienceBySlug, getPublicGiftDetail } from '@/lib/gift-store'

export const dynamic = 'force-dynamic'

type PageProps = { params: Promise<{ token: string }> }

async function senderFallback(): Promise<string> {
  try {
    return (await getSettings()).brand.familyName
  } catch {
    return 'Someone who loves you'
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params
  const experience = await getGiftExperienceBySlug(token)

  if (!experience || experience.status !== 'published') {
    return { title: 'Gift not found', robots: { index: false, follow: false } }
  }

  const name = experience.preferredName || experience.recipientName
  const article = /^[aeiou]/i.test(experience.occasion) ? 'An' : 'A'
  const title = `${experience.giftTitle} — ${article.toLowerCase()} ${experience.occasion} gift for ${name}`
  const description = experience.description || `A personalized ${experience.occasion} gift made with love for ${name}.`

  return {
    title,
    description,
    robots: { index: false, follow: false, nocache: true },
    openGraph: { title, description, type: 'website' },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function GiftPage({ params }: PageProps) {
  const { token } = await params
  const experience = await getGiftExperienceBySlug(token)

  if (!experience || experience.status !== 'published') notFound()

  const unlocked = await isGiftUnlocked(experience)

  if (!unlocked) {
    return (
      <PinGate
        token={experience.slug}
        recipientName={experience.preferredName || experience.recipientName}
        giftTitle={experience.giftTitle}
        senderName={experience.senderName || await senderFallback()}
        theme={experience.theme}
      />
    )
  }

  const detail = await getPublicGiftDetail(experience)

  return <GiftExperience detail={detail} defaultSender={await senderFallback()} />
}
