import type {
  ExperienceStatus,
  GiftTheme,
  MusicTransition,
  MusicType,
  SectionConfig,
  SectionContent,
  SectionType,
} from '@/lib/gift-content'

export type AdminExperienceView = {
  id: string
  recipientName: string
  preferredName: string
  occasion: string
  relationship: string
  giftTitle: string
  description: string
  recipientEmail: string
  senderName: string
  newYearGoal: string
  slug: string
  template: string
  status: ExperienceStatus
  theme: GiftTheme
  hasPin: boolean
  createdAt: string
  updatedAt: string
  publishedAt: string | null
}

export type AdminMediaItem = {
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

export type AdminSectionItem = {
  id: string
  type: SectionType
  title: string
  content: SectionContent
  config: SectionConfig
  position: number
  active: boolean
}

export type AdminQuestionItem = {
  id: string
  kind: 'quiz' | 'riddle'
  prompt: string
  options: string[]
  correctIndex: number
  correctAnswer: string
  note: string
  position: number
  active: boolean
}

export type AdminMusicItem = {
  type: MusicType
  url: string
  title: string
  volume: number
  startAt: number
  fadeIn: number
  fadeOut: number
  transition: MusicTransition
}

export type AdminVisitorStat = {
  id: string
  name: string
  quizScore: number | null
  quizTotal: number | null
  quizBest: { score: number; total: number } | null
  filmDone: boolean
  completed: boolean
  createdAt: string
  lastSeenAt: string
}

export type AdminResponseStat = {
  id: string
  visitorName: string
  prompt: string
  response: string
  isCorrect: boolean
  createdAt: string
}

export type AdminStats = {
  visits: number
  opened: number
  quizCompleted: number
  filmWatched: number
  completed: number
  responses: number
  wishesPending: number
  wishesApproved: number
  lastVisitAt: string | null
  visitors: AdminVisitorStat[]
  recentResponses: AdminResponseStat[]
}

export type AdminWishItem = {
  id: string
  name: string
  message: string
  approved: boolean
  createdAt: string
}

export type AdminDetail = {
  experience: AdminExperienceView
  sections: AdminSectionItem[]
  media: AdminMediaItem[]
  music: AdminMusicItem[]
  questions: AdminQuestionItem[]
  wishes: AdminWishItem[]
  stats: AdminStats
}

export type ExperienceCardView = {
  id: string
  recipientName: string
  preferredName: string
  occasion: string
  relationship: string
  giftTitle: string
  status: ExperienceStatus
  template: string
  theme: GiftTheme
  createdAt: string
  updatedAt: string
  slug: string
  hasPin: boolean
  photoCount: number
  videoCount: number
  audioCount: number
  visits: number
  sectionCount: number
  coverUrl: string | null
}
