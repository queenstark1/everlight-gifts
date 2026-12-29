import { CardExperience } from '@/components/celebration/card-experience'
import { getSettings, listWishes } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export default async function CardPage() {
  const settings = await getSettings()
  const approvedWishes = await listWishes({ approvedOnly: true })

  return (
    <CardExperience
      brand={settings.brand}
      cardCopy={settings.cardCopy}
      approvedWishes={approvedWishes}
      shareTitle={settings.seo.title}
      shareText={settings.seo.description}
    />
  )
}
