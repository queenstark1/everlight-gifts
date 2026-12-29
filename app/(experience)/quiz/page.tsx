import { QuizExperience } from '@/components/celebration/quiz-experience'
import { getSettings, listQuestions } from '@/lib/supabase/site-store'

export const dynamic = 'force-dynamic'

export default async function QuizPage() {
  const settings = await getSettings()
  const questions = await listQuestions({ activeOnly: true })

  return (
    <QuizExperience
      brand={settings.brand}
      narrative={settings.narrative}
      quizCopy={settings.quizCopy}
      questions={questions}
    />
  )
}
