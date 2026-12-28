'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowUp, Check, Lightbulb, ListChecks, Loader2, Pencil, Plus, X } from 'lucide-react'
import { toast } from 'sonner'

import { ConfirmButton } from '@/components/studio/confirm-button'
import type { AdminQuestionItem } from '@/components/studio/gifts/types'
import { TextAreaField, TextField, ToggleField } from '@/components/studio/form-fields'
import {
  createExperienceQuestionAction,
  deleteExperienceQuestionAction,
  moveExperienceQuestionAction,
  updateExperienceQuestionAction,
} from '@/lib/actions/gifts'
import { cn } from '@/lib/utils'

const LETTERS = ['A', 'B', 'C', 'D']

type EditorState = {
  id: string | null
  kind: 'quiz' | 'riddle'
  prompt: string
  options: [string, string, string, string]
  correctIndex: number
  correctAnswer: string
  note: string
  active: boolean
}

function editorFor(question: AdminQuestionItem): EditorState {
  const options = [0, 1, 2, 3].map((index) => question.options[index] ?? '') as [string, string, string, string]
  return {
    id: question.id,
    kind: question.kind,
    prompt: question.prompt,
    options,
    correctIndex: question.correctIndex,
    correctAnswer: question.correctAnswer,
    note: question.note,
    active: question.active,
  }
}

function blankEditor(kind: 'quiz' | 'riddle'): EditorState {
  return { id: null, kind, prompt: '', options: ['', '', '', ''], correctIndex: 0, correctAnswer: '', note: '', active: true }
}

function payloadOf(editor: EditorState) {
  if (editor.kind === 'quiz') {
    return {
      kind: 'quiz' as const,
      prompt: editor.prompt,
      options: editor.options.map((option) => option.trim()),
      correctIndex: editor.correctIndex,
      correctAnswer: '',
      note: editor.note,
      active: editor.active,
    }
  }
  return {
    kind: 'riddle' as const,
    prompt: editor.prompt,
    options: [],
    correctIndex: 0,
    correctAnswer: editor.correctAnswer.trim(),
    note: editor.note,
    active: editor.active,
  }
}

function optionsOf(question: AdminQuestionItem): [string, string, string, string] {
  return [0, 1, 2, 3].map((index) => question.options[index] ?? '') as [string, string, string, string]
}

export function QuestionsManager({
  experienceId,
  initialQuestions,
  initialKind = 'quiz',
}: {
  experienceId: string
  initialQuestions: AdminQuestionItem[]
  initialKind?: 'quiz' | 'riddle'
}) {
  const router = useRouter()
  const [questions, setQuestions] = useState<AdminQuestionItem[]>(initialQuestions)
  const [filter, setFilter] = useState<'all' | 'quiz' | 'riddle'>(initialKind)
  const [editor, setEditor] = useState<EditorState | null>(null)
  const [saving, setSaving] = useState(false)

  const counts = {
    all: questions.length,
    quiz: questions.filter((question) => question.kind === 'quiz').length,
    riddle: questions.filter((question) => question.kind === 'riddle').length,
  }
  const shown = filter === 'all' ? questions : questions.filter((question) => question.kind === filter)

  function startAdd(kind: 'quiz' | 'riddle') {
    setFilter(kind)
    setEditor(blankEditor(kind))
  }

  function updateEditor(patch: Partial<EditorState>) {
    setEditor((current) => (current ? { ...current, ...patch } : current))
  }

  async function saveEditor() {
    if (!editor || saving) return
    if (editor.prompt.trim().length < 3) {
      toast.error(editor.kind === 'quiz' ? 'Write the quiz question first.' : 'Write the riddle first.')
      return
    }
    if (editor.kind === 'quiz' && editor.options.some((option) => !option.trim())) {
      toast.error('Quiz questions need four filled-in answers.')
      return
    }
    if (editor.kind === 'riddle' && !editor.correctAnswer.trim()) {
      toast.error('Write the riddle’s answer so it can be checked.')
      return
    }

    setSaving(true)
    try {
      const payload = payloadOf(editor)
      if (editor.id) {
        const result = await updateExperienceQuestionAction(experienceId, editor.id, payload)
        if (!result.ok) {
          toast.error(result.error)
          return
        }
        setQuestions((current) =>
          current.map((question) =>
            question.id === editor.id
              ? {
                  ...question,
                  kind: payload.kind,
                  prompt: payload.prompt.trim(),
                  options: payload.options,
                  correctIndex: payload.correctIndex,
                  correctAnswer: payload.correctAnswer,
                  note: payload.note.trim(),
                  active: payload.active,
                }
              : question,
          ),
        )
        toast.success(result.message ?? 'Question saved.')
      } else {
        const result = await createExperienceQuestionAction(experienceId, payload)
        if (!result.ok) {
          toast.error(result.error)
          return
        }
        const createdId = result.data?.id ?? `q-${Date.now()}`
        const created: AdminQuestionItem = {
          id: createdId,
          kind: payload.kind,
          prompt: payload.prompt.trim(),
          options: payload.options,
          correctIndex: payload.correctIndex,
          correctAnswer: payload.correctAnswer,
          note: payload.note.trim(),
          active: payload.active,
          position: questions.length,
        }
        setQuestions((current) => [...current, created])
        toast.success(result.message ?? 'Question added.')
      }
      setEditor(null)
      router.refresh()
    } catch {
      toast.error('The question could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  async function toggleActive(question: AdminQuestionItem) {
    const nextActive = !question.active
    const previous = questions
    setQuestions((current) => current.map((entry) => (entry.id === question.id ? { ...entry, active: nextActive } : entry)))
    try {
      const result = await updateExperienceQuestionAction(experienceId, question.id, {
        kind: question.kind,
        prompt: question.prompt,
        options: question.kind === 'quiz' ? optionsOf(question) : [],
        correctIndex: question.correctIndex,
        correctAnswer: question.correctAnswer,
        note: question.note,
        active: nextActive,
      })
      if (!result.ok) {
        setQuestions(previous)
        toast.error(result.error)
        return
      }
      router.refresh()
    } catch {
      setQuestions(previous)
      toast.error('The question could not be updated.')
    }
  }

  async function move(index: number, direction: -1 | 1) {
    const target = index + direction
    if (target < 0 || target >= questions.length) return
    const previous = questions
    const next = [...questions]
    ;[next[index], next[target]] = [next[target], next[index]]
    setQuestions(next)
    try {
      const result = await moveExperienceQuestionAction(experienceId, questions[index].id, direction === -1 ? 'up' : 'down')
      if (!result.ok) {
        setQuestions(previous)
        toast.error(result.error)
        return
      }
      router.refresh()
    } catch {
      setQuestions(previous)
      toast.error('The question could not be moved.')
    }
  }

  async function remove(question: AdminQuestionItem) {
    try {
      const result = await deleteExperienceQuestionAction(experienceId, question.id)
      if (!result.ok) {
        toast.error(result.error)
        return
      }
      setQuestions((current) => current.filter((entry) => entry.id !== question.id))
      if (editor?.id === question.id) setEditor(null)
      toast.success(result.message ?? 'Question removed.')
      router.refresh()
    } catch {
      toast.error('The question could not be removed.')
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-xs leading-relaxed text-muted-foreground">
          Quiz questions are multiple choice with one right answer. Riddles are answered in the visitor’s own words — matching ignores capitals, punctuation and “a / an / the”. Both belong only to this recipient’s gift, and every answer is recorded in Analytics.
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ink" onClick={() => startAdd('quiz')}>
            <Plus className="size-4" aria-hidden />
            Add quiz question
          </button>
          <button type="button" className="btn-line" onClick={() => startAdd('riddle')}>
            <Plus className="size-4" aria-hidden />
            Add riddle
          </button>
        </div>
      </div>

      {editor ? (
        <section className="studio-card scale-in p-4 sm:p-5" aria-label={editor.id ? 'Edit question' : 'New question'}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl border border-border bg-muted/50 text-primary">
                {editor.kind === 'quiz' ? <ListChecks className="size-4" aria-hidden /> : <Lightbulb className="size-4" aria-hidden />}
              </span>
              <div>
                <p className="font-serif text-xl leading-tight font-medium text-ink">
                  {editor.id ? 'Edit' : 'New'} {editor.kind === 'quiz' ? 'quiz question' : 'riddle'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {editor.kind === 'quiz' ? 'Four answers, one marked as correct.' : 'One short answer — any spelling variation in capitals is accepted.'}
                </p>
              </div>
            </div>
            <button type="button" className="icon-btn" onClick={() => setEditor(null)} aria-label="Close question editor">
              <X className="size-4" aria-hidden />
            </button>
          </div>

          <div className="mt-5 space-y-4">
            <TextAreaField
              label={editor.kind === 'quiz' ? 'Question' : 'Riddle'}
              value={editor.prompt}
              rows={2}
              maxLength={300}
              onChange={(event) => updateEditor({ prompt: event.target.value })}
              placeholder={editor.kind === 'quiz' ? 'What is the name of…' : 'I have hands but cannot wave… What am I?'}
            />

            {editor.kind === 'quiz' ? (
              <fieldset>
                <legend className="field-label">Answers — select the correct one</legend>
                <div className="grid gap-2">
                  {editor.options.map((option, index) => (
                    <div key={index} className="flex items-center gap-2.5">
                      <label className="flex cursor-pointer items-center gap-2.5">
                        <input
                          type="radio"
                          name="correct-answer"
                          checked={editor.correctIndex === index}
                          onChange={() => updateEditor({ correctIndex: index })}
                          className="size-4 accent-[var(--primary)]"
                          aria-label={`Answer ${LETTERS[index]} is correct`}
                        />
                        <span className={cn('grid size-7 place-items-center rounded-full border text-xs font-bold', editor.correctIndex === index ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground')}>
                          {editor.correctIndex === index ? <Check className="size-3.5" aria-hidden /> : LETTERS[index]}
                        </span>
                      </label>
                      <label htmlFor={`option-${index}`} className="sr-only">
                        Answer {LETTERS[index]}
                      </label>
                      <input
                        id={`option-${index}`}
                        type="text"
                        value={option}
                        maxLength={120}
                        onChange={(event) =>
                          updateEditor({
                            options: editor.options.map((value, i) => (i === index ? event.target.value : value)) as [string, string, string, string],
                          })
                        }
                        placeholder={`Answer ${LETTERS[index]}`}
                        className="field"
                      />
                      {editor.correctIndex === index ? (
                        <span className="hidden shrink-0 text-[0.6rem] font-bold tracking-[0.12em] text-primary uppercase sm:block">Correct</span>
                      ) : null}
                    </div>
                  ))}
                </div>
              </fieldset>
            ) : (
              <TextField
                label="Correct answer"
                hint="Visitors type this in their own words. Capitals, punctuation and a/an/the are ignored when checking."
                value={editor.correctAnswer}
                maxLength={120}
                onChange={(event) => updateEditor({ correctAnswer: event.target.value })}
                placeholder="clock"
              />
            )}

            <TextAreaField
              label="Fun fact or note (shown after answering)"
              value={editor.note}
              rows={2}
              maxLength={500}
              onChange={(event) => updateEditor({ note: event.target.value })}
              placeholder="A little extra detail that makes the answer memorable."
            />

            <ToggleField
              checked={editor.active}
              onChange={(active) => updateEditor({ active })}
              label="Include this in the gift"
              description="Hidden questions stay saved here but are skipped for visitors."
            />

            <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <button type="button" className="btn-ink" onClick={() => void saveEditor()} disabled={saving}>
                {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                {saving ? 'Saving…' : editor.id ? 'Save question' : 'Add question'}
              </button>
              <button type="button" className="btn-line" onClick={() => setEditor(null)}>
                Cancel
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <div role="tablist" aria-label="Filter questions" className="flex flex-wrap gap-1.5">
        {(
          [
            { value: 'all', label: 'All' },
            { value: 'quiz', label: 'Quiz questions' },
            { value: 'riddle', label: 'Riddles' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.value}
            type="button"
            role="tab"
            aria-selected={filter === tab.value}
            onClick={() => setFilter(tab.value)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-[0.7rem] font-semibold transition-colors',
              filter === tab.value ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:text-ink',
            )}
          >
            {tab.label} <span className="opacity-60">{counts[tab.value]}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border px-6 py-10 text-center">
          <p className="font-serif text-xl font-medium text-ink">{filter === 'riddle' ? 'No riddles yet' : filter === 'quiz' ? 'No quiz questions yet' : 'Nothing here yet'}</p>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {filter === 'riddle'
              ? 'Add a riddle for visitors to answer in their own words.'
              : 'Add four-answer questions about the recipient’s story — or pick a template with a ready-made quiz.'}
          </p>
        </div>
      ) : (
        <ol className="space-y-2.5">
          {shown.map((question) => {
            const index = questions.findIndex((entry) => entry.id === question.id)
            const editing = editor?.id === question.id
            return (
              <li key={question.id} className={cn('rounded-xl border bg-card p-3.5 sm:p-4', editing ? 'border-primary/50' : 'border-border', !question.active && 'bg-muted/40')}>
                <div className="flex items-start gap-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-primary">
                    {question.kind === 'quiz' ? <ListChecks className="size-4" aria-hidden /> : <Lightbulb className="size-4" aria-hidden />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-primary/8 px-2 py-0.5 text-[0.56rem] font-bold tracking-[0.12em] text-primary uppercase">
                        {question.kind === 'quiz' ? 'Quiz' : 'Riddle'}
                      </span>
                      {question.kind === 'quiz' && question.options.length > 0 ? (
                        <span className="truncate text-[0.68rem] text-muted-foreground">Correct: {question.options[question.correctIndex] ?? '—'}</span>
                      ) : (
                        <span className="truncate text-[0.68rem] text-muted-foreground">Answer: {question.correctAnswer || '—'}</span>
                      )}
                      {!question.active ? (
                        <span className="rounded-full bg-muted px-2 py-0.5 text-[0.56rem] font-bold tracking-[0.1em] text-muted-foreground uppercase">Hidden</span>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed font-semibold text-ink">{question.prompt}</p>
                    {question.kind === 'quiz' ? (
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {optionsOf(question)
                          .map((option, optionIndex) => `${LETTERS[optionIndex]}. ${option}`)
                          .join('  ·  ')}
                      </p>
                    ) : null}
                    {question.note ? <p className="mt-1 text-xs leading-relaxed text-muted-foreground italic">{question.note}</p> : null}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center justify-end gap-1">
                    <button type="button" className="icon-btn size-8" aria-label="Move question up" disabled={index === 0} onClick={() => void move(index, -1)}>
                      <ArrowUp className="size-3.5" aria-hidden />
                    </button>
                    <button type="button" className="icon-btn size-8" aria-label="Move question down" disabled={index === questions.length - 1} onClick={() => void move(index, 1)}>
                      <ArrowDown className="size-3.5" aria-hidden />
                    </button>
                    <button type="button" className="icon-btn size-8" aria-label={question.active ? 'Hide question' : 'Show question'} title={question.active ? 'Visible — click to hide' : 'Hidden — click to show'} onClick={() => void toggleActive(question)}>
                      {question.active ? <Check className="size-3.5" aria-hidden /> : <X className="size-3.5" aria-hidden />}
                    </button>
                    <button type="button" className="icon-btn size-8" aria-label="Edit question" onClick={() => setEditor(editorFor(question))}>
                      <Pencil className="size-3.5" aria-hidden />
                    </button>
                    <ConfirmButton
                      className="min-h-8 px-2 py-1 text-[0.68rem]"
                      label="Delete"
                      confirmLabel="Tap again"
                      onConfirm={() => remove(question)}
                    />
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </div>
  )
}
