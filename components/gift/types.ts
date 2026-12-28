import type {
  GiftTheme,
  MusicTransition,
  MusicType,
  SectionConfig,
  SectionContent,
  SectionType,
} from '@/lib/gift-content'

export type GiftExperienceInfo = {
  id: string
  recipientName: string
  preferredName: string
  occasion: string
  relationship: string
  giftTitle: string
  description: string
  senderName: string
  slug: string
  template: string
  theme: GiftTheme
  vars: { new_year_goal?: string }
  publishedAt: string | null
}

export type GiftMediaItem = {
  id: string
  filename: string
  url: string
  kind: 'image' | 'video' | 'audio'
  mime: string
  size: number
  originalName: string
  caption: string
  description: string
  position: number
  isCover: boolean
  createdAt: string
}

export type GiftSectionItem = {
  id: string
  type: SectionType
  title: string
  content: SectionContent
  config: SectionConfig
  position: number
  active: boolean
}

export type GiftQuestionItem = {
  id: string
  kind: 'quiz' | 'riddle'
  prompt: string
  options: string[]
  correctIndex: number
  correctAnswer: string
  note: string
  active: boolean
}

export type GiftMusicItem = {
  type: MusicType
  url: string
  title: string
  volume: number
  startAt: number
  fadeIn: number
  fadeOut: number
  transition: MusicTransition
}

export type GiftWishItem = {
  id: string
  name: string
  message: string
  createdAt: string
}

export type GiftPublicDetail = {
  experience: GiftExperienceInfo
  sections: GiftSectionItem[]
  media: GiftMediaItem[]
  music: GiftMusicItem[]
  questions: GiftQuestionItem[]
  approvedWishes: GiftWishItem[]
}
