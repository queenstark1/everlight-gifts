import type { Metadata } from 'next'

import { QuizManager } from '@/components/studio/quiz-manager'
import { getSettings, listQuestions } from '@/lib/db'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Quiz' }

export default function StudioQuizPage() {
  const settings = getSettings()
  const questions = listQuestions()

  return <QuizManager categories={settings.quizCopy.categories} initialQuestions={questions} />
}
