'use client'

import { useId } from 'react'

import { cn } from '@/lib/utils'

type BaseProps = {
  label: string
  hint?: string
  className?: string
}

export function TextField({
  label,
  hint,
  className,
  inputClassName,
  id,
  ...props
}: BaseProps & React.ComponentProps<'input'> & { inputClassName?: string }) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const hintId = hint ? `${fieldId}-hint` : undefined
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="field-label">
        {label}
      </label>
      <input
        {...props}
        id={fieldId}
        aria-describedby={[props['aria-describedby'], hintId].filter(Boolean).join(' ') || undefined}
        className={cn('field', inputClassName)}
      />
      {hint ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function TextAreaField({
  label,
  hint,
  className,
  inputClassName,
  id,
  rows = 4,
  ...props
}: BaseProps & React.ComponentProps<'textarea'> & { inputClassName?: string }) {
  const autoId = useId()
  const fieldId = id ?? autoId
  const hintId = hint ? `${fieldId}-hint` : undefined
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="field-label">
        {label}
      </label>
      <textarea
        {...props}
        id={fieldId}
        rows={rows}
        aria-describedby={[props['aria-describedby'], hintId].filter(Boolean).join(' ') || undefined}
        className={cn('field', inputClassName)}
      />
      {hint ? (
        <p id={hintId} className="field-hint">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export function ToggleField({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description?: string
}) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-border bg-muted/45 px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-ink">{label}</p>
        {description ? <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{description}</p> : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          'relative mt-0.5 h-6 w-11 shrink-0 rounded-full border transition-colors',
          checked ? 'border-primary bg-primary' : 'border-border bg-card',
        )}
      >
        <span
          className={cn(
            'absolute top-[2px] left-[2px] size-[1.1rem] rounded-full shadow-sm transition-transform',
            checked ? 'translate-x-5 bg-primary-foreground' : 'bg-muted-foreground',
          )}
        />
      </button>
    </div>
  )
}
