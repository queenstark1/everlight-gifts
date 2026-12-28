import Link from 'next/link'
import { Sparkles } from 'lucide-react'

import { cn } from '@/lib/utils'

export function BrandMark({
  name,
  href = '/',
  variant = 'light',
  tagline,
  className,
}: {
  name: string
  href?: string
  variant?: 'light' | 'ink'
  tagline?: string
  className?: string
}) {
  const isLight = variant === 'light'
  return (
    <Link
      href={href}
      aria-label={`${name} — back to the celebration`}
      className={cn('group inline-flex min-w-0 items-center gap-2.5', className)}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-7 shrink-0 place-items-center rounded-full border transition-colors',
          isLight ? 'border-gold/35 bg-gold/10 text-gold' : 'border-ink/10 bg-paper text-gold',
        )}
      >
        <Sparkles className="size-3.5 transition-transform duration-500 group-hover:rotate-45" strokeWidth={1.6} />
      </span>
      <span
        className={cn(
          'truncate font-serif text-[1.55rem] leading-none font-medium tracking-[0.01em]',
          isLight ? 'text-ivory' : 'text-ink',
        )}
      >
        {name}
      </span>
      {tagline ? (
        <span
          className={cn(
            'hidden truncate border-l pl-2.5 text-[0.58rem] font-semibold tracking-[0.22em] uppercase xl:inline-block',
            isLight ? 'border-ivory/20 text-ivory/50' : 'border-ink/15 text-ink-soft',
          )}
        >
          {tagline}
        </span>
      ) : null}
    </Link>
  )
}
