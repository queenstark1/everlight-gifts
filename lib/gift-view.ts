import 'server-only'

import {
  getGiftExperience,
  getGiftStats,
  listGiftExperiences,
  listGiftMedia,
  listGiftMusic,
  listGiftQuestions,
  listGiftSections,
  listGiftVisitors,
  listGiftWishes,
  type GiftExperienceCard,
  type GiftExperienceRecord,
} from '@/lib/gift-store'
import type {
  AdminDetail,
  AdminExperienceView,
  ExperienceCardView,
} from '@/components/studio/gifts/types'
import type { ExperienceStatus } from '@/lib/gift-content'

export function toAdminExperience(record: GiftExperienceRecord): AdminExperienceView {
  return {
    id: record.id,
    recipientName: record.recipientName,
    preferredName: record.preferredName,
    occasion: record.occasion,
    relationship: record.relationship,
    giftTitle: record.giftTitle,
    description: record.description,
    recipientEmail: record.recipientEmail,
    senderName: record.senderName,
    newYearGoal: record.vars.new_year_goal ?? '',
    slug: record.slug,
    template: record.template,
    status: record.status,
    theme: record.theme,
    hasPin: Boolean(record.accessPinHash),
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    publishedAt: record.publishedAt,
  }
}

export function toExperienceCard(card: GiftExperienceCard): ExperienceCardView {
  return {
    id: card.id,
    recipientName: card.recipientName,
    preferredName: card.preferredName,
    occasion: card.occasion,
    relationship: card.relationship,
    giftTitle: card.giftTitle,
    status: card.status,
    template: card.template,
    theme: card.theme,
    createdAt: card.createdAt,
    updatedAt: card.updatedAt,
    slug: card.slug,
    hasPin: Boolean(card.accessPinHash),
    photoCount: card.photoCount,
    videoCount: card.videoCount,
    audioCount: card.audioCount,
    visits: card.visits,
    sectionCount: card.sectionCount,
    coverUrl: card.coverUrl,
  }
}

export async function listExperienceCards(
  filter: { status?: ExperienceStatus; occasion?: string; q?: string } = {},
): Promise<ExperienceCardView[]> {
  const records = await listGiftExperiences(filter)
  return records.map(toExperienceCard)
}

/** Everything the editor needs, stripped of secrets such as access tokens and PIN hashes. */
export async function getAdminDetail(id: string): Promise<AdminDetail | null> {
  const record = await getGiftExperience(id)
  if (!record) return null

  const [stats, sections, media, music, questions, wishes, visitors] = await Promise.all([
    getGiftStats(id),
    listGiftSections(id),
    listGiftMedia(id),
    listGiftMusic(id),
    listGiftQuestions(id),
    listGiftWishes(id),
    listGiftVisitors(id, 200),
  ])

  const experience = toAdminExperience(record)

  return {
    experience,
    sections: sections.map((section) => ({
      id: section.id,
      type: section.type,
      title: section.title,
      content: section.content,
      config: section.config,
      position: section.position,
      active: section.active,
    })),
    media: media.map((item) => ({
      id: item.id,
      filename: item.filename,
      url: item.url,
      kind: item.kind,
      mime: item.mime,
      size: item.size,
      originalName: item.originalName,
      caption: item.caption,
      description: item.description,
      position: item.position,
      isCover: item.isCover,
      createdAt: item.createdAt,
    })),
    music,
    questions: questions.map((question) => ({
      id: question.id,
      kind: question.kind,
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correctIndex,
      correctAnswer: question.correctAnswer,
      note: question.note,
      position: question.position,
      active: question.active,
    })),
    wishes,
    stats: {
      visits: stats.visits,
      opened: stats.opened,
      quizCompleted: stats.quizCompleted,
      filmWatched: stats.filmWatched,
      completed: stats.completed,
      responses: stats.responses,
      wishesPending: stats.wishesPending,
      wishesApproved: stats.wishesApproved,
      lastVisitAt: stats.lastVisitAt,
      visitors: visitors.map((visitor) => ({
        id: visitor.id,
        name: visitor.name,
        quizScore: visitor.quizScore,
        quizTotal: visitor.quizTotal,
        quizBest: visitor.progress.quizBest,
        filmDone: visitor.progress.filmDone,
        completed: visitor.progress.completed,
        createdAt: visitor.createdAt,
        lastSeenAt: visitor.lastSeenAt,
      })),
      recentResponses: stats.recentResponses.map((response) => ({
        id: response.id,
        visitorName: response.visitorName,
        prompt: response.prompt,
        response: response.response,
        isCorrect: response.isCorrect,
        createdAt: response.createdAt,
      })),
    },
  }
}