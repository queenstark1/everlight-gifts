'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, Check, Loader2, RotateCcw, Sparkles, X } from 'lucide-react'

import { Reveal, SectionIntro, animationOf } from '@/components/gift/gift-sections'
import { useGiftVisitor } from '@/components/gift/gift-runtime'
import type { GiftPublicDetail, GiftQuestionItem, GiftSectionItem } from '@/components/gift/types'
import { asString, fillGiftTemplate, riddleMatches, type GiftVars } from '@/lib/gift-content'
import { cn } from '@/lib/utils'

const OPTION_LETTERS = ['A', 'B', 'C', 'D']

type CommonProps = {
  section: GiftSectionItem
  detail: GiftPublicDetail
  vars: GiftVars
}

/* -------------------------------------------------------------------------- */
/* Quiz                                                                        */
/* -------------------------------------------------------------------------- */

export function GiftQuiz({ section, questions, vars, onComplete }: CommonProps & { questions: GiftQuestionItem[]; onComplete?: () => void }) {
  const content = section.content
  const anim = animationOf(section)
  const { recordQuizResult, submitAnswer } = useGiftVisitor()

  const [phase, setPhase] = useState<'intro' | 'playing' | 'result'>('intro')
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null))
  const [selected, setSelected] = useState<number | null>(null)
  const nextRef = useRef<HTMLButtonElement>(null)
  const recorderRef = useRef(false)

  const total = questions.length
  const question = questions[current]
  const chosen = answers[current] ?? null
  const effective = selected ?? chosen
  const isLast = current === total - 1
  const score = useMemo(
    () => questions.reduce((sum, item, index) => (answers[index] === item.correctIndex ? sum + 1 : sum), 0),
    [answers, questions],
  )

  useEffect(() => {
    if (phase === 'playing' && effective !== null) nextRef.current?.focus({ preventScroll: true })
  }, [effective, phase])

  function start() {
    if (total === 0) return
    setAnswers(questions.map(() => null))
    setCurrent(0)
    setSelected(null)
    setPhase('playing')
  }

  function choose(index: number) {
    if (effective !== null || !question) return
    setAnswers((previous) => previous.map((value, i) => (i === current ? index : value)))
    setSelected(index)
    void submitAnswer(question.id, question.options[index] ?? '')
  }

  function next() {
    if (effective === null || !question) return
    if (isLast) {
      const finalScore = questions.reduce((sum, item, index) => {
        const answer = index === current ? effective : answers[index]
        return answer === item.correctIndex ? sum + 1 : sum
      }, 0)
      if (!recorderRef.current) {
        recorderRef.current = true
        recordQuizResult(finalScore, total)
      }
      setPhase('result')
      onComplete?.()
      return
    }
    setCurrent((value) => value + 1)
    setSelected(null)
  }

  if (total === 0 || !question) return null

  if (phase === 'intro') {
    return (
      <div>
        <SectionIntro
          eyebrow={asString(content.eyebrow) || section.title}
          title={asString(content.introTitle)}
          subtitle={asString(content.introBody)}
          anim={anim}
          vars={vars}
          align="center"
        />
        <Reveal anim={anim} delay={220} className="mt-9 flex flex-col items-center gap-4">
          <button type="button" className="gift-btn" onClick={start}>
            {asString(content.startLabel, 'Begin the quiz')}
            <ArrowRight className="size-4" aria-hidden />
          </button>
          <p className="gift-eyebrow text-[0.56rem] opacity-55">
            {total} question{total === 1 ? '' : 's'} · no timer · just for fun
          </p>
        </Reveal>
      </div>
    )
  }

  if (phase === 'playing') {
    const answered = effective !== null
    const isRight = effective === question.correctIndex
    return (
      <div className="mx-auto max-w-3xl">
        <div className="flex items-end justify-between gap-4">
          <p className="gift-eyebrow text-[0.6rem]">
            Question {String(current + 1).padStart(2, '0')} <span className="opacity-45">of {String(total).padStart(2, '0')}</span>
          </p>
          <p className="gift-eyebrow hidden text-[0.56rem] opacity-55 sm:block">{asString(section.title)}</p>
        </div>
        <div
          role="progressbar"
          aria-label="Quiz progress"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={current + 1}
          className="mt-3 flex gap-1.5"
        >
          {questions.map((item) => {
            const index = questions.indexOf(item)
            return (
              <span
                key={item.id}
                className={cn(
                  'h-1 flex-1 rounded-full transition-colors duration-500',
                  index < current ? 'bg-[var(--g-accent)]' : index === current ? 'bg-[var(--g-accent)] opacity-55' : 'bg-[var(--g-ink)] opacity-15',
                )}
              />
            )
          })}
        </div>

        <div key={question.id} className="gift-paper scale-in relative mt-6 overflow-hidden rounded-[1.8rem] px-5 py-7 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.7)] sm:px-9 sm:py-9">
          <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[var(--g-accent)] to-transparent" />
          <p className="gift-eyebrow text-[0.56rem] opacity-65">With love, from {vars.sender}</p>
          <h2 className="gift-display mt-3 text-[clamp(1.6rem,3.2vw,2.3rem)] leading-[1.1] font-medium text-balance">{question.prompt}</h2>

          <div className="mt-6 grid gap-2.5 sm:grid-cols-2" role="group" aria-label="Answers">
            {question.options.map((option, index) => {
              const correctOption = index === question.correctIndex
              const picked = effective === index
              const showCorrect = answered && correctOption
              const showWrong = answered && picked && !correctOption
              return (
                <button
                  key={`${question.id}-${index}`}
                  type="button"
                  disabled={answered}
                  aria-pressed={picked}
                  onClick={() => choose(index)}
                  className={cn(
                    'flex min-h-[56px] w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-all duration-200 sm:rounded-2xl sm:px-4',
                    !answered && 'border-current/15 bg-white/35 hover:-translate-y-0.5 hover:border-current/40 hover:bg-white/60',
                    showCorrect && 'border-transparent bg-[var(--g-paper-ink)] text-[var(--g-paper)] shadow-lg',
                    showWrong && 'border-transparent bg-[var(--g-accent-2)] text-white',
                    answered && !showCorrect && !showWrong && 'border-current/10 bg-white/20 opacity-55',
                  )}
                  style={{ borderColor: answered ? undefined : 'color-mix(in srgb, var(--g-paper-ink) 16%, transparent)' }}
                >
                  <span
                    className={cn(
                      'grid size-8 shrink-0 place-items-center rounded-full border font-serif text-[0.95rem] leading-none transition-colors',
                      !answered && 'border-current/25',
                      showCorrect && 'border-[var(--g-accent)] bg-[var(--g-accent)] text-[var(--g-on-accent)]',
                      showWrong && 'border-white/45 bg-white/15 text-white',
                    )}
                    style={{ borderColor: answered ? undefined : 'color-mix(in srgb, var(--g-paper-ink) 24%, transparent)' }}
                  >
                    {showCorrect ? <Check className="size-4" strokeWidth={2.4} aria-hidden /> : showWrong ? <X className="size-4" strokeWidth={2.4} aria-hidden /> : (OPTION_LETTERS[index] ?? index + 1)}
                  </span>
                  <span className="flex-1 font-serif text-[1.1rem] leading-tight font-medium sm:text-[1.2rem]">{option}</span>
                </button>
              )
            })}
          </div>

          {answered ? (
            <div className="fade-in mt-6 border-t pt-5" style={{ borderColor: 'color-mix(in srgb, currentColor 14%, transparent)' }}>
              <div role="status" aria-live="polite" className="flex items-start gap-3">
                <span className={cn('mt-0.5 grid size-7 shrink-0 place-items-center rounded-full', isRight ? 'bg-[var(--g-paper-ink)] text-[var(--g-accent)]' : 'bg-[var(--g-accent-2)] text-white')}>
                  {isRight ? <Check className="size-4" strokeWidth={2.4} aria-hidden /> : <X className="size-4" strokeWidth={2.4} aria-hidden />}
                </span>
                <div>
                  <p className="gift-display text-[1.25rem] leading-tight font-semibold">{isRight ? 'Exactly right.' : 'Not quite — but now you know.'}</p>
                  {question.note ? <p className="mt-1 text-[0.9rem] leading-relaxed opacity-75">{question.note}</p> : null}
                </div>
              </div>
              <div className="mt-5 flex justify-end">
                <button
                  ref={nextRef}
                  type="button"
                  onClick={next}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--g-paper-ink)] px-5 py-2.5 text-[0.66rem] font-bold tracking-[0.18em] text-[var(--g-paper)] uppercase transition-transform hover:-translate-y-0.5"
                >
                  {isLast ? 'See my score' : 'Next question'}
                  <ArrowRight className="size-4" aria-hidden />
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-5 flex items-center gap-2 text-[0.85rem] leading-relaxed opacity-70">
              <Sparkles className="size-3.5 shrink-0 text-[var(--g-accent)]" aria-hidden />
              Choose the answer you think fits best. Take your time.
            </p>
          )}
        </div>
      </div>
    )
  }

  const percent = Math.round((score / total) * 100)
  const tier =
    percent >= 80
      ? { title: asString(content.highTitle, 'You know it by heart.'), body: asString(content.highBody) }
      : percent >= 40
        ? { title: asString(content.midTitle, 'Beautifully close.'), body: asString(content.midBody) }
        : { title: asString(content.lowTitle, 'Now you know a little more.'), body: asString(content.lowBody) }

  return (
    <div className="mx-auto max-w-2xl text-center">
      <Reveal anim="zoom">
        <span className="mx-auto grid size-12 place-items-center rounded-full border border-[var(--g-accent)] bg-[var(--g-accent-soft)] text-[var(--g-accent)]">
          <Sparkles className="size-5" aria-hidden />
        </span>
      </Reveal>
      <Reveal anim="rise" delay={100}>
        <p className="gift-eyebrow mt-6 opacity-65">Your score</p>
        <p className="gift-display mt-2 text-[clamp(4.5rem,11vw,7rem)] leading-none font-medium lining-nums">
          {score}
          <span className="text-[0.4em] opacity-50"> / {total}</span>
        </p>
      </Reveal>
      <Reveal anim="rise" delay={220}>
        <h3 className="gift-display mt-6 text-[clamp(2rem,4.2vw,3.1rem)] leading-tight font-medium text-balance">
          {fillGiftTemplate(tier.title, vars)}
        </h3>
        <p className="mx-auto mt-4 max-w-xl text-[0.99rem] leading-relaxed opacity-75">{fillGiftTemplate(tier.body, vars)}</p>
      </Reveal>
      <Reveal anim="rise" delay={340}>
        <button
          type="button"
          className="gift-btn-ghost mt-8"
          onClick={() => {
            recorderRef.current = false
            start()
          }}
        >
          <RotateCcw className="size-3.5" aria-hidden />
          Try again
        </button>
      </Reveal>
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* Riddles                                                                     */
/* -------------------------------------------------------------------------- */

export function GiftRiddles({ section, questions, vars, onComplete }: CommonProps & { questions: GiftQuestionItem[]; onComplete?: () => void }) {
  const content = section.content
  const anim = animationOf(section)
  const { preview, submitAnswer } = useGiftVisitor()

  const [phase, setPhase] = useState<'intro' | 'playing' | 'result'>('intro')
  const [current, setCurrent] = useState(0)
  const [input, setInput] = useState('')
  const [status, setStatus] = useState<'idle' | 'checking' | 'correct' | 'wrong'>('idle')
  const [results, setResults] = useState<boolean[]>([])
  const inputRef = useRef<HTMLInputElement>(null)

  const total = questions.length
  const question = questions[current]
  const isLast = current === total - 1

  useEffect(() => {
    if (phase === 'playing' && status === 'idle') inputRef.current?.focus({ preventScroll: true })
  }, [current, phase, status])

  if (total === 0 || !question) return null

  function start() {
    setCurrent(0)
    setInput('')
    setStatus('idle')
    setResults([])
    setPhase('playing')
  }

  async function check(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'checking' || status === 'correct' || status === 'wrong') return
    const answer = input.trim()
    if (!answer) return
    setStatus('checking')
    let correct = preview ? riddleMatches(answer, question.correctAnswer) : null
    if (correct === null) correct = await submitAnswer(question.id, answer)
    if (correct === null) correct = riddleMatches(answer, question.correctAnswer)
    setResults((previous) => [...previous.slice(0, current), correct as boolean])
    setStatus(correct ? 'correct' : 'wrong')
  }

  function next() {
    if (status !== 'correct' && status !== 'wrong') return
    if (isLast) {
      setPhase('result')
      onComplete?.()
      return
    }
    setCurrent((value) => value + 1)
    setInput('')
    setStatus('idle')
  }

  if (phase === 'intro') {
    return (
      <div>
        <SectionIntro
          eyebrow={asString(content.eyebrow) || section.title}
          title={asString(content.introTitle)}
          subtitle={asString(content.introBody)}
          anim={anim}
          vars={vars}
          align="center"
        />
        <Reveal anim={anim} delay={220} className="mt-9 flex flex-col items-center gap-4">
          <button type="button" className="gift-btn" onClick={start}>
            {asString(content.startLabel, 'Try the riddles')}
            <ArrowRight className="size-4" aria-hidden />
          </button>
          <p className="gift-eyebrow text-[0.56rem] opacity-55">
            {total} riddle{total === 1 ? '' : 's'} · answer in your own words
          </p>
        </Reveal>
      </div>
    )
  }

  if (phase === 'result') {
    const solved = results.filter(Boolean).length
    return (
      <div className="mx-auto max-w-2xl text-center">
        <Reveal anim="zoom">
          <span className="mx-auto grid size-12 place-items-center rounded-full border border-[var(--g-accent)] bg-[var(--g-accent-soft)] text-[var(--g-accent)]">
            <Sparkles className="size-5" aria-hidden />
          </span>
        </Reveal>
        <Reveal anim="rise" delay={100}>
          <p className="gift-eyebrow mt-6 opacity-65">
            Solved {solved} of {total}
          </p>
          <h3 className="gift-display mt-3 text-[clamp(2.1rem,4.4vw,3.2rem)] leading-tight font-medium text-balance">
            {fillGiftTemplate(asString(content.doneTitle, 'A fine riddle-solver.'), vars)}
          </h3>
          <p className="mx-auto mt-4 max-w-xl text-[0.99rem] leading-relaxed opacity-75">
            {fillGiftTemplate(asString(content.doneBody), vars)}
          </p>
        </Reveal>
        <Reveal anim="rise" delay={240}>
          <button type="button" className="gift-btn-ghost mt-8" onClick={start}>
            <RotateCcw className="size-3.5" aria-hidden />
            Try the riddles again
          </button>
        </Reveal>
      </div>
    )
  }

  const answered = status === 'correct' || status === 'wrong'

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-end justify-between gap-4">
        <p className="gift-eyebrow text-[0.6rem]">
          Riddle {String(current + 1).padStart(2, '0')} <span className="opacity-45">of {String(total).padStart(2, '0')}</span>
        </p>
        <p className="gift-eyebrow hidden text-[0.56rem] opacity-55 sm:block">{asString(section.title)}</p>
      </div>
      <div className="mt-3 flex gap-1.5">
        {questions.map((item, index) => (
          <span
            key={item.id}
            className={cn(
              'h-1 flex-1 rounded-full transition-colors duration-500',
              index < current ? 'bg-[var(--g-accent)]' : index === current ? 'bg-[var(--g-accent)] opacity-55' : 'bg-[var(--g-ink)] opacity-15',
            )}
          />
        ))}
      </div>

      <div key={question.id} className="gift-paper scale-in relative mt-6 overflow-hidden rounded-[1.8rem] px-5 py-7 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.7)] sm:px-9 sm:py-9">
        <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-[var(--g-accent)] to-transparent" />
        <p className="gift-eyebrow text-[0.56rem] opacity-65">Riddle me this</p>
        <h2 className="gift-display mt-3 text-[clamp(1.6rem,3.2vw,2.3rem)] leading-[1.15] font-medium text-balance">{question.prompt}</h2>

        <form onSubmit={check} className="mt-6">
          <label htmlFor={`riddle-answer-${question.id}`} className="gift-eyebrow mb-2 block text-[0.56rem] opacity-65">
            Your answer
          </label>
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <input
              ref={inputRef}
              id={`riddle-answer-${question.id}`}
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              maxLength={120}
              disabled={answered || status === 'checking'}
              placeholder="Type what you think it is…"
              autoComplete="off"
              className="gift-input flex-1"
              style={{ background: 'rgba(255,255,255,0.4)' }}
            />
            {!answered ? (
              <button
                type="submit"
                disabled={status === 'checking' || !input.trim()}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[var(--g-paper-ink)] px-6 py-3 text-[0.66rem] font-bold tracking-[0.18em] text-[var(--g-paper)] uppercase transition-transform hover:-translate-y-0.5 disabled:opacity-45"
              >
                {status === 'checking' ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
                Check answer
              </button>
            ) : null}
          </div>
        </form>

        {answered ? (
          <div className="fade-in mt-6 border-t pt-5" style={{ borderColor: 'color-mix(in srgb, currentColor 14%, transparent)' }}>
            <div role="status" aria-live="polite" className="flex items-start gap-3">
              <span className={cn('mt-0.5 grid size-7 shrink-0 place-items-center rounded-full', status === 'correct' ? 'bg-[var(--g-paper-ink)] text-[var(--g-accent)]' : 'bg-[var(--g-accent-2)] text-white')}>
                {status === 'correct' ? <Check className="size-4" strokeWidth={2.4} aria-hidden /> : <X className="size-4" strokeWidth={2.4} aria-hidden />}
              </span>
              <div>
                <p className="gift-display text-[1.25rem] leading-tight font-semibold">
                  {status === 'correct' ? 'Clever you — that’s exactly it.' : `Not quite. The answer is “${question.correctAnswer}”.`}
                </p>
                {question.note ? <p className="mt-1 text-[0.9rem] leading-relaxed opacity-75">{question.note}</p> : null}
              </div>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={next}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--g-paper-ink)] px-5 py-2.5 text-[0.66rem] font-bold tracking-[0.18em] text-[var(--g-paper)] uppercase transition-transform hover:-translate-y-0.5"
              >
                {isLast ? 'Finish the riddles' : 'Next riddle'}
                <ArrowRight className="size-4" aria-hidden />
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-5 flex items-center gap-2 text-[0.85rem] leading-relaxed opacity-70">
            <Sparkles className="size-3.5 shrink-0 text-[var(--g-accent)]" aria-hidden />
            Spelling does not count against you. Take your best guess.
          </p>
        )}
      </div>
    </div>
  )
}
