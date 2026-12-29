import type { Metadata } from 'next'

import { QuizManager } from '@/components/studio/quiz-manager'
import { getSettings, listQuestions } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Quiz' }

export default async function StudioQuizPage() {
  const settings = await getSettings()
  const questions = await listQuestions()

  return <QuizManager categories={settings.quizCopy.categories} initialQuestions={questions} />
}
