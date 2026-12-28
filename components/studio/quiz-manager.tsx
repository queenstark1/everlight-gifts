'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowUp, Check, Loader2, Pencil, Plus, Save, X } from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmButton } from '@/components/studio/confirm-button'
import { TextAreaField, ToggleField } from '@/components/studio/form-fields'
import { EmptyState, FormError, PageHeader, SectionCard } from '@/components/studio/ui'
import {
  createQuestionAction,
  deleteQuestionAction,
  moveQuestionAction,
  saveQuizCategoriesAction,
  updateQuestionAction,
} from '@/lib/actions/studio'
import type { QuizCategory, QuizQuestion } from '@/lib/content'
import { cn } from '@/lib/utils'

type EditingState = { mode: 'new' } | { mode: 'edit'; id: string } | null

const LETTERS = ['A', 'B', 'C', 'D']

export function QuizManager({
  categories,
  initialQuestions,
}: {
  categories: QuizCategory[]
  initialQuestions: QuizQuestion[]
}) {
  const router = useRouter()
  const [categoriesDraft, setCategoriesDraft] = useState<QuizCategory[]>(categories)
  const [savingCategories, setSavingCategories] = useState(false)
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [chaptersOpen, setChaptersOpen] = useState(false)
  const [editing, setEditing] = useState<EditingState>(null)

  const questions = initialQuestions
  const activeCount = questions.filter((question) => question.active).length
  const editingQuestion = editing?.mode === 'edit' ? questions.find((question) => question.id === editing.id) ?? null : null
  const questionCounts = new Map<string, number>()
  for (const question of questions) {
    questionCounts.set(question.category, (questionCounts.get(question.category) ?? 0) + 1)
  }

  function updateCategory(index: number, patch: Partial<QuizCategory>) {
    setCategoriesDraft((previous) =>
      previous.map((category, categoryIndex) => (categoryIndex === index ? { ...category, ...patch } : category)),
    )
    setCategoryError(null)
  }

  async function saveCategories() {
    if (savingCategories) return
    setSavingCategories(true)
    setCategoryError(null)
    try {
      const result = await saveQuizCategoriesAction(categoriesDraft)
      if (!result.ok) {
        setCategoryError(result.error)
        toast.error(result.error)
        return
      }
      toast.success(result.message ?? 'Quiz chapters updated.')
      setChaptersOpen(false)
      router.refresh()
    } catch {
      setCategoryError('We couldn’t save the chapters. Please try again.')
    } finally {
      setSavingCategories(false)
    }
  }

  function openEditor(next: EditingState) {
    setEditing(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function moveQuestion(id: string, direction: 'up' | 'down') {
    const result = await moveQuestionAction({ id, direction })
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    router.refresh()
  }

  async function removeQuestion(id: string) {
    const result = await deleteQuestionAction(id)
    if (!result.ok) {
      toast.error(result.error)
      return
    }
    toast.success(result.message ?? 'Question removed.')
    if (editing?.mode === 'edit' && editing.id === id) setEditing(null)
    router.refresh()
  }

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Quiz"
        title="The merry quiz"
        description="Three chapters, one question at a time. Guests see questions in the order below; edits go live as soon as you save."
      >
        <button type="button" className="btn-ink" onClick={() => openEditor({ mode: 'new' })}>
          <Plus className="size-4" aria-hidden />
          Add question
        </button>
      </PageHeader>

      {editing ? (
        <QuestionEditor
          key={editing.mode === 'edit' ? editing.id : 'new'}
          question={editingQuestion}
          categories={categories}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            router.refresh()
          }}
        />
      ) : null}

      <SectionCard
        title="The three chapters"
        description="Rename the chapters or reset their descriptions. Questions stay linked to their chapter when you rename it."
        actions={
          <button type="button" className="btn-line" onClick={() => setChaptersOpen((open) => !open)} aria-expanded={chaptersOpen}>
            {chaptersOpen ? <X className="size-3.5" aria-hidden /> : <Pencil className="size-3.5" aria-hidden />}
            {chaptersOpen ? 'Close editor' : 'Edit chapters'}
          </button>
        }
      >
        {chaptersOpen ? (
          <div className="space-y-4">
            <FormError message={categoryError} />
            <div className="grid gap-4 min-[900px]:grid-cols-3">
              {categoriesDraft.map((category, index) => (
                <div key={category.id} className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
                  <div className="flex items-center gap-2">
                    <span className="grid size-7 place-items-center rounded-full border border-border bg-card font-serif text-sm text-primary">
                      {index + 1}
                    </span>
                    <span className="text-[0.6rem] font-bold tracking-[0.16em] text-muted-foreground uppercase">
                      {category.id === 'christmas' ? 'Christmas' : category.id === 'family' ? 'Family lore' : 'New Year'}
                    </span>
                  </div>
                  <label className="block">
                    <span className="field-label">Chapter label</span>
                    <input
                      className="field"
                      value={category.kicker}
                      maxLength={40}
                      onChange={(event) => updateCategory(index, { kicker: event.target.value })}
                    />
                  </label>
                  <label className="block">
                    <span className="field-label">Chapter name</span>
                    <input
                      className="field"
                      value={category.name}
                      maxLength={80}
                      onChange={(event) => updateCategory(index, { name: event.target.value })}
                    />
                  </label>
                  <label className="block">
                    <span className="field-label">Description</span>
                    <textarea
                      className="field"
                      rows={3}
                      value={category.description}
                      maxLength={200}
                      onChange={(event) => updateCategory(index, { description: event.target.value })}
                    />
                  </label>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <button type="button" className="btn-line" onClick={() => void saveCategories()} disabled={savingCategories}>
                {savingCategories ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
                {savingCategories ? 'Saving chapters…' : 'Save chapters'}
              </button>
            </div>
          </div>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-3">
            {categories.map((category, index) => (
              <li key={category.id} className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-3.5">
                <span className="grid size-8 shrink-0 place-items-center rounded-full border border-border bg-card font-serif text-sm text-primary">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-[0.58rem] font-bold tracking-[0.13em] text-muted-foreground uppercase">{category.kicker}</p>
                  <p className="mt-0.5 font-serif text-[1.15rem] leading-tight font-medium text-ink">{category.name}</p>
                  <p className="mt-1 text-[0.68rem] text-muted-foreground">{questionCounts.get(category.id) ?? 0} questions</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </SectionCard>

      <div>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="font-serif text-[1.85rem] leading-tight font-medium text-ink">Questions</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {questions.length} total · {activeCount} live {activeCount !== questions.length ? `· ${questions.length - activeCount} hidden` : ''}
            </p>
          </div>
        </div>

        {questions.length === 0 ? (
          <EmptyState
            title="No questions yet"
            description="Add your first question and the quiz chapter will come to life."
          >
            <button type="button" className="btn-ink" onClick={() => openEditor({ mode: 'new' })}>
              <Plus className="size-4" aria-hidden />
              Add the first question
            </button>
          </EmptyState>
        ) : (
          <ul className="space-y-3">
            {questions.map((question, index) => {
              const category = categories.find((item) => item.id === question.category)
              return (
                <li key={question.id} className="studio-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-start gap-4">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-muted/40 font-serif text-sm text-muted-foreground">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1 basis-[260px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-muted px-2.5 py-0.5 text-[0.57rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">
                          {category ? `${category.kicker} · ${category.name}` : question.category}
                        </span>
                        {question.active ? (
                          <span className="rounded-full bg-primary/8 px-2 py-0.5 text-[0.57rem] font-bold tracking-[0.1em] text-primary uppercase">
                            Live
                          </span>
                        ) : (
                          <span className="rounded-full bg-berry/10 px-2 py-0.5 text-[0.57rem] font-bold tracking-[0.1em] text-berry uppercase">
                            Hidden
                          </span>
                        )}
                      </div>
                      <p className="mt-2 font-serif text-[1.3rem] leading-snug font-medium text-ink">{question.prompt}</p>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                        Correct answer: <span className="font-semibold text-ink">{question.options[question.correctIndex] ?? '—'}</span>
                      </p>
                    </div>
                    <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:justify-end">
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => void moveQuestion(question.id, 'up')}
                        disabled={index === 0}
                        aria-label={`Move question ${index + 1} up`}
                        title="Move up"
                      >
                        <ArrowUp className="size-3.5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        onClick={() => void moveQuestion(question.id, 'down')}
                        disabled={index === questions.length - 1}
                        aria-label={`Move question ${index + 1} down`}
                        title="Move down"
                      >
                        <ArrowDown className="size-3.5" aria-hidden />
                      </button>
                      <button
                        type="button"
                        className="btn-line"
                        onClick={() => openEditor({ mode: 'edit', id: question.id })}
                      >
                        <Pencil className="size-3.5" aria-hidden />
                        Edit
                      </button>
                      <ConfirmButton onConfirm={() => removeQuestion(question.id)} label="Delete" confirmLabel="Confirm delete" />
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

function QuestionEditor({
  question,
  categories,
  onCancel,
  onSaved,
}: {
  question: QuizQuestion | null
  categories: QuizCategory[]
  onCancel: () => void
  onSaved: () => void
}) {
  const isEditing = Boolean(question)
  const [category, setCategory] = useState(question?.category ?? categories[0]?.id ?? 'christmas')
  const [prompt, setPrompt] = useState(question?.prompt ?? '')
  const [options, setOptions] = useState<string[]>(
    question && question.options.length === 4 ? question.options : ['', '', '', ''],
  )
  const [correctIndex, setCorrectIndex] = useState(question?.correctIndex ?? 0)
  const [note, setNote] = useState(question?.note ?? '')
  const [active, setActive] = useState(question?.active ?? true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError(null)
    const input = { category, prompt, options, correctIndex, note, active }
    try {
      const result = question
        ? await updateQuestionAction(question.id, input)
        : await createQuestionAction(input)
      if (!result.ok) {
        setError(result.error)
        return
      }
      toast.success(result.message ?? 'Question saved.')
      onSaved()
    } catch {
      setError('We couldn’t save the question. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="scroll-mt-24">
      <SectionCard
        title={isEditing ? 'Edit question' : 'New question'}
        description="Choose one of the four answers as the correct one. The fun fact appears right after a guest answers."
        actions={
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Close question editor">
            <X className="size-4" aria-hidden />
          </button>
        }
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <FormError message={error} />

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="field-label">Chapter</span>
              <select className="field" value={category} onChange={(event) => setCategory(event.target.value)}>
                {categories.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.kicker} — {item.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-end">
              <ToggleField
                checked={active}
                onChange={setActive}
                label="Show in the live quiz"
                description="Turn off to keep this question as a hidden draft."
              />
            </div>
          </div>

          <TextAreaField
            label="Question"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            rows={2}
            maxLength={300}
            placeholder="What would you love to ask?"
            autoFocus
          />

          <fieldset>
            <legend className="field-label">Four possible answers</legend>
            <p className="mb-2 text-xs leading-relaxed text-muted-foreground">
              Fill in each answer, then use “Mark correct” beside the right one.
            </p>
            <div className="space-y-2.5">
              {options.map((option, index) => {
                const isCorrect = correctIndex === index
                return (
                  <div key={index} className="flex items-center gap-2.5">
                    <span className="w-5 shrink-0 text-center font-serif text-lg text-muted-foreground" aria-hidden>
                      {LETTERS[index]}
                    </span>
                    <input
                      className="field min-w-0 flex-1"
                      value={option}
                      onChange={(event) =>
                        setOptions((previous) => previous.map((value, i) => (i === index ? event.target.value : value)))
                      }
                      maxLength={120}
                      aria-label={`Answer ${LETTERS[index]}`}
                      placeholder={`Answer ${LETTERS[index]}`}
                    />
                    <button
                      type="button"
                      onClick={() => setCorrectIndex(index)}
                      aria-pressed={isCorrect}
                      aria-label={`Mark answer ${LETTERS[index]} as the correct answer`}
                      className={cn(
                        'inline-flex h-[2.55rem] shrink-0 items-center gap-1.5 rounded-lg border px-3 text-[0.68rem] font-semibold transition-colors',
                        isCorrect
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-card text-muted-foreground hover:text-ink',
                      )}
                    >
                      {isCorrect ? <Check className="size-3.5" aria-hidden /> : null}
                      {isCorrect ? 'Correct' : <span className="hidden sm:inline">Mark correct</span>}
                      {!isCorrect ? <span className="sm:hidden">Correct?</span> : null}
                    </button>
                  </div>
                )
              })}
            </div>
          </fieldset>

          <TextAreaField
            label="Fun fact or explanation"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            rows={2}
            maxLength={500}
            placeholder="A little something to share after they answer…"
            hint="Optional. Shown on the paper card after the visitor chooses an answer."
          />

          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <button type="button" className="btn-line" onClick={onCancel} disabled={busy}>
              Cancel
            </button>
            <button type="submit" className="btn-ink" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
              {busy ? 'Saving…' : isEditing ? 'Save question' : 'Add question'}
            </button>
          </div>
        </form>
      </SectionCard>
    </div>
  )
}
