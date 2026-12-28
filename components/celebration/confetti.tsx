import type { CSSProperties } from 'react'

const COLORS = ['#f0d9a8', '#d7b36c', '#f5efe2', '#b94b3e', '#c79c53']

function seeded(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function Confetti({ count = 64, seed = 11, className = '' }: { count?: number; seed?: number; className?: string }) {
  const random = seeded(seed)
  const pieces = Array.from({ length: count }, (_, index) => {
    const width = 5 + random() * 5
    const height = 8 + random() * 9
    const round = random() > 0.65
    return (
      <span
        key={index}
        className="absolute top-0 block"
        style={
          {
            left: `${random() * 100}%`,
            width: `${width.toFixed(1)}px`,
            height: `${height.toFixed(1)}px`,
            background: COLORS[index % COLORS.length],
            borderRadius: round ? '999px' : '2px',
            '--confetti-x': `${(random() * 160 - 80).toFixed(0)}px`,
            '--confetti-spin': `${(random() * 900 - 450).toFixed(0)}deg`,
            animation: `confetti-fall ${(3.1 + random() * 2.2).toFixed(2)}s cubic-bezier(0.17, 0.67, 0.42, 1) ${(random() * 0.9).toFixed(2)}s forwards`,
            opacity: 0,
          } as CSSProperties
        }
      />
    )
  })

  return (
    <div aria-hidden className={`pointer-events-none fixed inset-0 z-40 overflow-hidden ${className}`}>
      {pieces}
    </div>
  )
}
