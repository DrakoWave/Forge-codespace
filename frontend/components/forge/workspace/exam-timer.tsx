'use client'

import { useEffect, useState } from 'react'
import { Timer } from 'lucide-react'
import { cn } from '@/lib/utils'

const DEFAULT_DURATION_MINUTES = 90

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const pad = (value: number) => String(value).padStart(2, '0')
  return hours > 0 ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`
}

export function ExamTimer({
  paperId,
  durationMinutes = DEFAULT_DURATION_MINUTES,
}: {
  paperId: string
  durationMinutes?: number
}) {
  const [remaining, setRemaining] = useState(durationMinutes * 60 * 1000)

  useEffect(() => {
    const key = `forge-exam-deadline:${paperId}`
    let deadline: number
    try {
      const stored = window.sessionStorage.getItem(key)
      const parsed = stored ? Number(stored) : Number.NaN
      if (Number.isFinite(parsed) && parsed > Date.now()) {
        deadline = parsed
      } else {
        deadline = Date.now() + durationMinutes * 60 * 1000
        window.sessionStorage.setItem(key, String(deadline))
      }
    } catch {
      deadline = Date.now() + durationMinutes * 60 * 1000
    }

    const tick = () => setRemaining(Math.max(0, deadline - Date.now()))
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [paperId, durationMinutes])

  const expired = remaining <= 0

  return (
    <div
      role="timer"
      aria-label="Lab exam time remaining"
      className={cn(
        'flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[12px] tabular-nums',
        expired ? 'border-error/40 bg-error/10 text-error-text' : 'border-border bg-surface text-text'
      )}
    >
      <Timer
        size={14}
        strokeWidth={1.5}
        aria-hidden="true"
        className={expired ? 'text-error' : 'text-pending'}
      />
      <span className="hidden text-[10px] uppercase tracking-wider text-muted sm:inline">Exam</span>
      <span>{formatRemaining(remaining)}</span>
    </div>
  )
}
