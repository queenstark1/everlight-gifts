'use client'

import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'

import { cn } from '@/lib/utils'

export function ConfirmButton({
  onConfirm,
  label = 'Delete',
  confirmLabel = 'Tap again to confirm',
  className,
  icon = true,
}: {
  onConfirm: () => Promise<void> | void
  label?: string
  confirmLabel?: string
  className?: string
  icon?: boolean
}) {
  const [armed, setArmed] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  async function handleClick() {
    if (!armed) {
      setArmed(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setArmed(false), 4500)
      return
    }
    if (timer.current) clearTimeout(timer.current)
    setArmed(false)
    await onConfirm()
  }

  return (
    <button
      type="button"
      onClick={() => void handleClick()}
      className={cn('btn-danger', className)}
      aria-label={armed ? confirmLabel : label}
    >
      {icon ? <Trash2 className="size-3.5" aria-hidden /> : null}
      <span>{armed ? confirmLabel : label}</span>
    </button>
  )
}
