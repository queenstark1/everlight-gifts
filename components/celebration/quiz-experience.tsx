'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowRight, Check, RotateCcw, Sparkles, X } from 'lucide-react'

import { AmbientField } from '@/components/celebration/ambient-field'
import { Confetti } from '@/components/celebration/confetti'
import { PersonalizedText } from '@/components/celebration/personalized-text'
import { useVisitor } from '@/components/celebration/visitor-provider'
import { personalize, type QuizQuestion, type SiteSettings, type TemplateVars } from '@/lib/content'
import { cn } from '@/lib/utils'

type QuizSettings = {
  brand: SiteSettings['brand']
  narrative: SiteSettings['narrative']
  quizCopy: SiteSettings['quizCopy']
}

type Phase = 'intro' | 'playing' | 'result'

const OPTION_LETTERS = ['A', 'B', 'C', 'D']

export function QuizExperience({
  brand,
  narrative,
  quizCopy,
  questions,
}: QuizSettings & { questions: QuizQuestion[] }) {
  const { visitor, recordQuizResult } = useVisitor()
  const name = visitor?.name ?? 'friend'
  const vars: TemplateVars = { name, family: brand.familyName, year: brand.year }

  const [phase, setPhase] = useState<Phase>('intro')
  const [current, setCurrent] = useState(0)
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null))
  const [selected, setSelected] = useState<number | null>(null)
  const nextButtonRef = useRef<HTMLButtonElement>(null)
  const promptRef = useRef<HTMLHeadingElement>(null)

  const total = questions.length
  const question = questions[current]
  const chosen = answers[current] ?? null
  const effectiveSelected = selected ?? chosen
  const isLast = current === total - 1
  const score = useMemo(
    () => questions.reduce((sum, item, index) => (answers[index] === item.correctIndex ? sum + 1 : sum), 0),
    [answers, questions],
  )

  const categoryLookup = useMemo(() => new Map(quizCopy.categories.map((category) => [category.id, category])), [quizCopy.categories])
  const fallbackCategory = quizCopy.categories[0]
  const category = question ? (categoryLookup.get(question.category) ?? fallbackCategory) : fallbackCategory

  const questionCounts = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of questions) counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
    return counts
  }, [questions])

  const categoryScores = useMemo(
    () =>
      quizCopy.categories.map((item) => {
        const indexes = questions.map((q, index) => (q.category === item.id ? index : -1)).filter((index) => index >= 0)
        const correct = indexes.filter((index) => answers[index] === questions[index].correctIndex).length
        return { id: item.id, name: item.name, kicker: item.kicker, correct, total: indexes.length }
      }),
    [answers, questions, quizCopy.categories],
  )

  useEffect(() => {
    if (phase === 'playing' && effectiveSelected !== null) {
      // Let the browser reveal the feedback and Next button above the mobile journey dock.
      nextButtonRef.current?.focus()
    }
  }, [effectiveSelected, phase])

  useEffect(() => {
    if (phase === 'playing' && effectiveSelected === null && current > 0) {
      promptRef.current?.focus({ preventScroll: true })
    }
  }, [current, effectiveSelected, phase])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [phase])

  function startQuiz() {
    if (total === 0) return
    setAnswers(questions.map(() => null))
    setCurrent(0)
    setSelected(null)
    setPhase('playing')
  }

  function choose(index: number) {
    if (effectiveSelected !== null) return
    setAnswers((previous) => previous.map((value, i) => (i === current ? index : value)))
    setSelected(index)
  }

  function goNext() {
    if (effectiveSelected === null) return
    if (isLast) {
      const finalScore = questions.reduce((sum, item, index) => {
        const answer = index === current ? effectiveSelected : answers[index]
        return answer === item.correctIndex ? sum + 1 : sum
      }, 0)
      recordQuizResult(finalScore, total)
      setPhase('result')
      return
    }
    setCurrent((value) => value + 1)
    setSelected(null)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  function restart() {
    setAnswers(questions.map(() => null))
    setCurrent(0)
    setSelected(null)
    setPhase('playing')
  }

  /* ----------------------------- Intro phase ----------------------------- */
  if (phase === 'intro') {
    const best = visitor?.progress.quizBest
    return (
      <section className="relative isolate overflow-hidden bg-forest-900 pt-28 pb-20 sm:pt-32 lg:pt-36 lg:pb-28">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_85%_10%,rgba(215,179,108,0.12),transparent_46%),radial-gradient(ellipse_at_8%_85%,rgba(185,75,62,0.1),transparent_42%)]"
        />
        <AmbientField stars={16} embers={8} seed={41} className="absolute inset-0 -z-10" />

        <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
          <div className="grid gap-8 md:grid-cols-12 md:gap-x-10 md:gap-y-9 lg:gap-x-12 lg:gap-y-10">
            <div className="reveal md:col-span-7 md:row-start-1">
              <p className="eyebrow flex items-center gap-3 text-gold/90">
                <span aria-hidden className="h-px w-8 bg-gold/60" />
                {quizCopy.eyebrow}
              </p>
              <h1 className="mt-5 font-serif text-[clamp(2.65rem,5.6vw,5.1rem)] leading-[0.94] font-light tracking-[-0.02em] text-ivory text-balance">
                <PersonalizedText
                  template={quizCopy.introTitle}
                  vars={vars}
                  nameClassName="gold-text font-medium italic pr-1"
                />
              </h1>
              <p className="mt-6 max-w-2xl text-[1.01rem] leading-relaxed text-ivory/72 text-pretty sm:text-[1.06rem]">
                {quizCopy.introBody}
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
                <button type="button" className="btn-gold" onClick={startQuiz} disabled={total === 0}>
                  {quizCopy.startLabel}
                  <ArrowRight className="size-4" aria-hidden />
                </button>
                <p className="text-[0.66rem] font-medium tracking-[0.15em] text-ivory/42 uppercase">
                  No timer · No pressure · Just a little fun
                </p>
              </div>
              {total === 0 ? (
                <p role="status" className="mt-4 text-sm text-berry-light">
                  The quiz is being prepared. Please check back in a moment, {name}.
                </p>
              ) : null}
              {best ? (
                <div className="mt-5 inline-flex items-center gap-2.5 rounded-full border border-gold/25 bg-forest-950/35 px-3.5 py-1.5 text-[0.64rem] font-semibold tracking-[0.16em] text-ivory/65 uppercase">
                  <Sparkles className="size-3.5 text-gold" aria-hidden />
                  Best so far: {best.score} of {best.total}
                </div>
              ) : null}
            </div>

            <aside className="reveal order-2 md:col-span-5 md:col-start-8 md:row-span-2 md:row-start-1" style={{ '--reveal-delay': '140ms' } as React.CSSProperties}>
              <div className="relative overflow-hidden rounded-[2rem] border border-gold/20 bg-forest-800/85 p-6 shadow-[0_30px_70px_-35px_rgba(0,0,0,0.8)] sm:p-8 md:sticky md:top-24 lg:top-28 lg:p-9">
                <div aria-hidden className="absolute top-5 right-5 h-12 w-12 rounded-tr-2xl border-t border-r border-gold/30" />
                <span className="grid size-10 place-items-center rounded-full border border-gold/30 bg-gold/10 text-gold">
                  <Sparkles className="size-4" strokeWidth={1.5} aria-hidden />
                </span>
                <p className="eyebrow mt-6 text-[0.6rem] text-gold/75">Before we begin</p>
                <h2 className="mt-3 font-serif text-[2.3rem] leading-[1.02] font-light text-ivory text-balance sm:text-[2.7rem]">
                  <PersonalizedText
                    template={narrative.title}
                    vars={vars}
                    nameClassName="gold-text font-medium italic pr-1"
                  />
                </h2>
                <p className="mt-5 text-[0.96rem] leading-[1.8] text-ivory/72">{personalize(narrative.body, vars)}</p>
                {narrative.pullQuote ? (
                  <blockquote className="mt-7 border-l border-gold/45 pl-5 font-serif text-[1.38rem] leading-[1.35] italic text-gold-light">
                    “{narrative.pullQuote}”
                  </blockquote>
                ) : null}
                {narrative.signature ? (
                  <p className="mt-6 font-serif text-xl italic text-ivory/55">{personalize(narrative.signature, vars)}</p>
                ) : null}
              </div>
            </aside>

            <div className="reveal order-3 md:col-span-7 md:col-start-1 md:row-start-2" style={{ '--reveal-delay': '240ms' } as React.CSSProperties}>
              <div className="flex items-center justify-between gap-4">
                <h2 className="eyebrow text-[0.62rem] text-ivory/45">Three chapters</h2>
                <span className="text-[0.68rem] font-medium tracking-[0.14em] text-ivory/40 uppercase">
                  {total} question{total === 1 ? '' : 's'}
                </span>
              </div>
              <ul className="mt-4 grid gap-3">
                {quizCopy.categories.map((item, index) => (
                  <li
                    key={item.id}
                    className="group flex items-start gap-4 rounded-2xl border border-ivory/10 bg-forest-800/55 p-4 transition-colors hover:border-gold/25 sm:items-center sm:p-5"
                  >
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-ivory/12 font-serif text-lg text-gold/85 transition-colors group-hover:border-gold/35">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="eyebrow text-[0.58rem] text-gold/70">{item.kicker}</p>
                      <h3 className="mt-1 font-serif text-[1.42rem] leading-tight font-medium text-ivory">{item.name}</h3>
                      <p className="mt-1 text-[0.86rem] leading-relaxed text-ivory/55">{item.description}</p>
                    </div>
                    <span className="hidden shrink-0 text-[0.62rem] font-semibold tracking-[0.14em] text-ivory/40 uppercase sm:block">
                      {questionCounts.get(item.id) ?? 0} Qs
                    </span>
                  </li>
                ))}
              </ul>

            </div>
          </div>
        </div>
      </section>
    )
  }

  /* ---------------------------- Playing phase ---------------------------- */
  if (phase === 'playing' && question) {
    const isRight = effectiveSelected === question.correctIndex
    const answered = effectiveSelected !== null
    return (
      <section className="relative isolate min-h-[100svh] overflow-hidden bg-forest-900 pt-24 pb-24 lg:pt-32">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_0%,rgba(215,179,108,0.1),transparent_50%)]"
        />
        <AmbientField stars={12} embers={5} seed={current + 70} className="absolute inset-0 -z-10" />

        <div className="relative mx-auto w-full max-w-4xl px-5 sm:px-8">
          <div className="flex items-end justify-between gap-4">
            <p className="eyebrow whitespace-nowrap text-[0.62rem] text-gold/85">
              Question {String(current + 1).padStart(2, '0')}{' '}
              <span className="text-ivory/35">of {String(total).padStart(2, '0')}</span>
            </p>
            <p className="hidden text-right text-[0.66rem] font-medium tracking-[0.14em] text-ivory/45 uppercase sm:block">
              {category?.name ?? 'Merry quiz'}
            </p>
          </div>

          <div
            role="progressbar"
            aria-label="Quiz progress"
            aria-valuemin={1}
            aria-valuemax={total}
            aria-valuenow={current + 1}
            className="mt-3.5 flex gap-1.5"
          >
            {questions.map((item, index) => (
              <span
                key={item.id}
                className={cn(
                  'h-1 flex-1 rounded-full transition-colors duration-500',
                  index < current ? 'bg-gold' : index === current ? 'bg-gold/55' : 'bg-ivory/12',
                )}
              />
            ))}
          </div>

          <div
            key={question.id}
            className="paper-texture fade-in relative mt-5 overflow-hidden rounded-[1.9rem] px-5 py-5 text-ink shadow-[0_36px_80px_-32px_rgba(0,0,0,0.8)] sm:px-8 sm:py-5 lg:mt-8 lg:px-10 lg:py-11"
          >
            <div aria-hidden className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-gold to-transparent" />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="eyebrow text-[0.58rem] text-berry">
                {category?.kicker} · {category?.name}
              </p>
              <span className="font-serif text-base italic text-ink-soft">with love, from {brand.familyName}</span>
            </div>

            <h2
              ref={promptRef}
              id="quiz-prompt"
              tabIndex={-1}
              className="mt-3 font-serif text-[1.65rem] leading-[1.1] font-medium text-ink text-balance outline-none sm:text-[1.9rem] lg:text-[2.45rem]"
            >
              {question.prompt}
            </h2>

            <div role="group" aria-labelledby="quiz-prompt" className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:mt-7 lg:gap-3">
              {question.options.map((option, index) => {
                const isCorrectOption = index === question.correctIndex
                const isPicked = effectiveSelected === index
                const showCorrect = answered && isCorrectOption
                const showWrong = answered && isPicked && !isCorrectOption
                return (
                  <button
                    key={`${question.id}-${index}`}
                    type="button"
                    disabled={answered}
                    aria-pressed={isPicked}
                    onClick={() => choose(index)}
                    className={cn(
                      'group flex min-h-[54px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all duration-200 lg:min-h-[64px] lg:gap-3.5 lg:rounded-2xl lg:px-4 lg:py-3.5',
                      !answered && 'border-ink/14 bg-white/35 hover:-translate-y-0.5 hover:border-ink/40 hover:bg-white/60 hover:shadow-md',
                      showCorrect && 'border-ink bg-ink text-paper shadow-[0_16px_34px_-18px_rgba(20,37,31,0.8)]',
                      showWrong && 'border-berry bg-berry text-paper',
                      answered && !showCorrect && !showWrong && 'border-ink/10 bg-white/20 text-ink/45',
                    )}
                  >
                    <span
                      className={cn(
                        'grid size-8 shrink-0 place-items-center rounded-full border font-serif text-[0.95rem] leading-none transition-colors',
                        !answered && 'border-ink/20 text-ink-soft group-hover:border-ink/45 group-hover:text-ink',
                        showCorrect && 'border-gold bg-gold text-forest-950',
                        showWrong && 'border-paper/50 bg-paper/15 text-paper',
                        answered && !showCorrect && !showWrong && 'border-ink/12 text-ink/35',
                      )}
                    >
                      {showCorrect ? (
                        <Check className="size-4" strokeWidth={2.4} aria-hidden />
                      ) : showWrong ? (
                        <X className="size-4" strokeWidth={2.4} aria-hidden />
                      ) : (
                        OPTION_LETTERS[index] ?? index + 1
                      )}
                    </span>
                    <span className="flex-1 font-serif text-[1.08rem] leading-tight font-medium sm:text-[1.16rem] lg:text-[1.34rem]">{option}</span>
                    {showCorrect && answered ? (
                      <span className="hidden text-[0.58rem] font-sans font-bold tracking-[0.16em] text-gold uppercase sm:block">
                        Correct
                      </span>
                    ) : null}
                    {showWrong ? (
                      <span className="hidden text-[0.58rem] font-sans font-bold tracking-[0.16em] text-paper/70 uppercase sm:block">
                        Your pick
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>

            {answered ? (
              <div className="fade-in mt-5 border-t border-ink/10 pt-4 sm:mt-6 sm:pt-5">
                <div role="status" aria-live="polite" className="flex items-start gap-3">
                  <span
                    className={cn(
                      'mt-0.5 grid size-6 shrink-0 place-items-center rounded-full lg:size-7',
                      isRight ? 'bg-ink text-gold' : 'bg-berry text-paper',
                    )}
                  >
                    {isRight ? (
                      <Check className="size-4" strokeWidth={2.4} aria-hidden />
                    ) : (
                      <span className="font-serif text-lg leading-none" aria-hidden>
                        !
                      </span>
                    )}
                  </span>
                  <div>
                    <p className="font-serif text-[1.2rem] leading-tight font-semibold text-ink lg:text-[1.35rem]">
                      {isRight ? 'Exactly right.' : 'Not quite — but now you know.'}
                    </p>
                    {question.note ? <p className="mt-1 text-[0.86rem] leading-relaxed text-ink-soft lg:mt-1.5 lg:text-[0.93rem]">{question.note}</p> : null}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 lg:mt-6">
                  <p className="text-[0.68rem] font-semibold tracking-[0.15em] text-ink-soft/80 uppercase">
                    {isRight ? 'One candle brighter' : 'A little wiser than a moment ago'}
                  </p>
                  <button
                    ref={nextButtonRef}
                    type="button"
                    onClick={goNext}
                    className="inline-flex min-h-11 scroll-mb-28 items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[0.68rem] font-bold tracking-[0.18em] text-paper uppercase transition-all hover:-translate-y-0.5 hover:bg-forest-700 md:scroll-mb-0 lg:min-h-12 lg:px-6 lg:py-3"
                  >
                    {isLast ? 'See my score' : 'Next question'}
                    <ArrowRight className="size-4" aria-hidden />
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-4 flex items-center gap-2 text-[0.82rem] leading-relaxed text-ink-soft lg:mt-6">
                <Sparkles className="size-3.5 shrink-0 text-gold" aria-hidden />
                Choose the answer you think fits best, {name}. Take your time.
              </p>
            )}
          </div>

          <p className="mt-4 text-center text-[0.62rem] font-medium tracking-[0.2em] text-ivory/35 uppercase">
            {category?.kicker} · {category?.description}
          </p>
        </div>
      </section>
    )
  }

  /* ----------------------------- Result phase ---------------------------- */
  const percent = total > 0 ? Math.round((score / total) * 100) : 0
  const tier =
    percent >= 80
      ? { title: quizCopy.highTitle, body: quizCopy.highBody, tone: 'Keeper of the flame' }
      : percent >= 50
        ? { title: quizCopy.midTitle, body: quizCopy.midBody, tone: 'Star collector' }
        : { title: quizCopy.lowTitle, body: quizCopy.lowBody, tone: 'Fresh page' }
  const best = visitor?.progress.quizBest

  return (
    <section className="relative isolate overflow-hidden bg-forest-900 pt-28 pb-24 sm:pt-36">
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_8%,rgba(215,179,108,0.16),transparent_50%)]"
      />
      <AmbientField stars={18} embers={10} seed={97} className="absolute inset-0 -z-10" />
      <Confetti count={64} seed={score * 7 + total} />

      <div className="relative z-10 mx-auto w-full max-w-4xl px-5 text-center sm:px-8">
        <p className="reveal eyebrow inline-flex items-center gap-3 text-gold/90">
          <span aria-hidden className="h-px w-8 bg-gold/60" />
          The final tally
          <span aria-hidden className="h-px w-8 bg-gold/60" />
        </p>
        <h1
          className="reveal mt-5 font-serif text-[clamp(3rem,7vw,5.6rem)] leading-[0.9] font-light tracking-[-0.02em] text-balance"
          style={{ '--reveal-delay': '100ms' } as React.CSSProperties}
        >
          <span className="gold-text font-medium italic">
            <PersonalizedText template={tier.title} vars={vars} nameClassName="text-ivory not-italic" />
          </span>
        </h1>
        <p
          className="reveal mx-auto mt-6 max-w-2xl text-[1.02rem] leading-relaxed text-ivory/72 text-pretty sm:text-[1.08rem]"
          style={{ '--reveal-delay': '200ms' } as React.CSSProperties}
        >
          {personalize(tier.body, vars)}
        </p>

        <div
          className="reveal mt-10 flex flex-col items-center justify-center gap-8 sm:flex-row sm:items-stretch"
          style={{ '--reveal-delay': '300ms' } as React.CSSProperties}
        >
          <div className="flex shrink-0 flex-col items-center justify-center gap-4">
            <div
              className="grid size-44 place-items-center rounded-full p-[3px] shadow-[0_25px_60px_-25px_rgba(0,0,0,0.8)] sm:size-52"
              style={{
                background: `conic-gradient(var(--gold) ${percent * 3.6}deg, rgba(245,239,226,0.12) ${percent * 3.6}deg)`,
              }}
              role="img"
              aria-label={`You answered ${score} of ${total} questions correctly, ${percent} percent.`}
            >
              <div className="grid size-full place-items-center rounded-full border border-ivory/10 bg-forest-900">
                <div>
                  <p className="font-serif text-[3.6rem] leading-none font-light text-ivory sm:text-[4.2rem]">{score}</p>
                  <p className="mt-1 text-[0.62rem] font-semibold tracking-[0.22em] text-ivory/45 uppercase">
                    out of {total}
                  </p>
                </div>
              </div>
            </div>
            <p className="text-[0.62rem] font-semibold tracking-[0.2em] text-gold/80 uppercase">{tier.tone}</p>
          </div>

          <div className="w-full max-w-md rounded-[1.75rem] border border-ivory/10 bg-forest-800/70 p-6 text-left shadow-[0_25px_60px_-35px_rgba(0,0,0,0.8)] sm:p-7">
            <p className="eyebrow text-[0.58rem] text-ivory/40">Chapter by chapter</p>
            <ul className="mt-4 space-y-4">
              {categoryScores.map((item) => {
                const ratio = item.total > 0 ? item.correct / item.total : 0
                return (
                  <li key={item.id}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-serif text-[1.25rem] leading-tight text-ivory">{item.name}</span>
                      <span className="shrink-0 text-[0.7rem] font-semibold tracking-[0.12em] text-gold/85 uppercase">
                        {item.total > 0 ? `${item.correct} / ${item.total}` : '—'}
                      </span>
                    </div>
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-ivory/10">
                      <div className="h-full rounded-full bg-gold transition-all duration-700" style={{ width: `${ratio * 100}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>

        <div
          className="reveal mt-10 flex flex-wrap items-center justify-center gap-3"
          style={{ '--reveal-delay': '400ms' } as React.CSSProperties}
        >
          <Link href="/film" className="btn-gold">
            Watch the memory film
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <button type="button" className="btn-quiet" onClick={restart}>
            <RotateCcw className="size-3.5" aria-hidden />
            Try again
          </button>
        </div>
        {best && (best.score !== score || best.total !== total) ? (
          <p className="mt-5 text-[0.68rem] font-medium tracking-[0.16em] text-ivory/38 uppercase">
            Your best today: {best.score} of {best.total}
          </p>
        ) : null}
      </div>
    </section>
  )
}
