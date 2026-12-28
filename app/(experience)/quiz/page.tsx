import { QuizExperience } from '@/components/celebration/quiz-experience'
import { getSettings, listQuestions } from '@/lib/db'

export const dynamic = 'force-dynamic'

export default async function QuizPage() {
  const settings = getSettings()
  const questions = listQuestions({ activeOnly: true })

  return (
    <QuizExperience
      brand={settings.brand}
      narrative={settings.narrative}
      quizCopy={settings.quizCopy}
      questions={questions}
    />
  )
}
