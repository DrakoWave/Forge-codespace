'use client'

import { useCallback, useRef, useState } from 'react'
import { cn } from '@/lib/utils'

type PaneResizerProps = {
  orientation: 'vertical' | 'horizontal'
  value: number
  min: number
  max: number
  onChange: (value: number) => void
  label: string
}

export function PaneResizer({ orientation, value, min, max, onChange, label }: PaneResizerProps) {
  const vertical = orientation === 'vertical'
  const dragRef = useRef<{ start: number; startValue: number } | null>(null)
  const [dragging, setDragging] = useState(false)

  const clamp = useCallback((next: number) => Math.min(max, Math.max(min, next)), [min, max])

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = { start: vertical ? event.clientX : event.clientY, startValue: value }
    setDragging(true)
    document.body.style.cursor = vertical ? 'col-resize' : 'row-resize'
    document.body.style.userSelect = 'none'
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current
    if (!drag) return
    const current = vertical ? event.clientX : event.clientY
    const delta = current - drag.start
    onChange(clamp(vertical ? drag.startValue + delta : drag.startValue - delta))
  }

  function endDrag(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return
    dragRef.current = null
    setDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    document.body.style.cursor = ''
    document.body.style.userSelect = ''
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const step = event.shiftKey ? 48 : 16
    let next: number | null = null
    if (vertical) {
      if (event.key === 'ArrowLeft') next = value - step
      else if (event.key === 'ArrowRight') next = value + step
    } else {
      if (event.key === 'ArrowUp') next = value + step
      else if (event.key === 'ArrowDown') next = value - step
    }
    if (event.key === 'Home') next = min
    if (event.key === 'End') next = max
    if (next === null) return
    event.preventDefault()
    onChange(clamp(next))
  }

  return (
    <div
      role="separator"
      aria-orientation={orientation}
      aria-label={label}
      aria-valuenow={Math.round(value)}
      aria-valuemin={min}
      aria-valuemax={max}
      tabIndex={0}
      data-dragging={dragging ? 'true' : 'false'}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={handleKeyDown}
      className={cn(
        'group relative z-10 shrink-0 touch-none bg-border outline-none transition-colors hover:bg-accent focus-visible:bg-accent data-[dragging=true]:bg-accent',
        vertical ? 'w-px cursor-col-resize' : 'h-px cursor-row-resize'
      )}
    >
      <span
        aria-hidden="true"
        className={cn('absolute', vertical ? 'inset-y-0 -left-1 -right-1' : 'inset-x-0 -top-1 -bottom-1')}
      />
    </div>
  )
}
