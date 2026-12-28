import type { CSSProperties } from 'react'

type AmbientFieldProps = {
  embers?: number
  snow?: number
  stars?: number
  seed?: number
  className?: string
}

function seeded(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 4294967296
  }
}

function range(random: () => number, min: number, max: number) {
  return min + random() * (max - min)
}

function custom(properties: Record<string, string | number | undefined>): CSSProperties {
  return properties as CSSProperties
}

export function AmbientField({ embers = 14, snow = 0, stars = 18, seed = 2027, className = '' }: AmbientFieldProps) {
  const random = seeded(seed + embers * 31 + snow * 17 + stars * 13)

  const starsLayer = Array.from({ length: stars }, (_, index) => {
    const size = range(random, 1.5, 3.2)
    return (
      <span
        key={`star-${index}`}
        className="absolute rounded-full bg-gold-light animate-twinkle"
        style={custom({
          left: `${range(random, 2, 98)}%`,
          top: `${range(random, 3, 92)}%`,
          width: `${size}px`,
          height: `${size}px`,
          '--twinkle-duration': `${range(random, 2.8, 6.5).toFixed(2)}s`,
          '--twinkle-delay': `${range(random, -6, 0).toFixed(2)}s`,
          boxShadow: '0 0 8px rgba(240,217,168,0.65)',
        })}
      />
    )
  })

  const emberLayer = Array.from({ length: embers }, (_, index) => {
    const size = range(random, 2.5, 6)
    const duration = range(random, 16, 30)
    return (
      <span
        key={`ember-${index}`}
        className="absolute rounded-full"
        style={custom({
          left: `${range(random, 2, 98)}%`,
          bottom: `${range(random, -10, 12)}%`,
          width: `${size}px`,
          height: `${size}px`,
          background: 'radial-gradient(circle, rgba(247,230,190,0.95) 0%, rgba(215,179,108,0.55) 42%, rgba(215,179,108,0) 72%)',
          '--drift-x': `${range(random, -70, 70).toFixed(0)}px`,
          '--ember-opacity': range(random, 0.28, 0.75).toFixed(2),
          animation: `ember-rise ${duration.toFixed(1)}s linear ${range(random, -duration, 0).toFixed(1)}s infinite`,
        })}
      />
    )
  })

  const snowLayer = Array.from({ length: snow }, (_, index) => {
    const size = range(random, 2, 4.6)
    const duration = range(random, 18, 38)
    return (
      <span
        key={`snow-${index}`}
        className="absolute rounded-full bg-ivory"
        style={custom({
          left: `${range(random, -2, 100)}%`,
          top: '-8vh',
          width: `${size}px`,
          height: `${size}px`,
          filter: size > 3.6 ? 'blur(0.6px)' : undefined,
          '--drift-x': `${range(random, -60, 60).toFixed(0)}px`,
          '--snow-opacity': range(random, 0.18, 0.6).toFixed(2),
          animation: `snow-fall ${duration.toFixed(1)}s linear ${range(random, -duration, 0).toFixed(1)}s infinite`,
        })}
      />
    )
  })

  return (
    <div aria-hidden className={`ambient-layer pointer-events-none overflow-hidden ${className}`}>
      {starsLayer}
      {emberLayer}
      {snowLayer}
    </div>
  )
}
