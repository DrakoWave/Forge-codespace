'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, GraduationCap } from 'lucide-react'
import { cn } from '@/lib/utils'

const SEMESTERS = [
  { id: 's5-odd', label: 'Semester 5', term: '2026–27 Odd' },
  { id: 's4-even', label: 'Semester 4', term: '2025–26 Even' },
  { id: 's3-odd', label: 'Semester 3', term: '2025–26 Odd' },
]

export function SemesterSwitcher() {
  const [open, setOpen] = useState(false)
  const [current, setCurrent] = useState(SEMESTERS[0])
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (ref.current && !ref.current.contains(event.target as Node)) setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${current.label}, ${current.term}`}
        onClick={() => setOpen((value) => !value)}
        className="flex h-8 items-center gap-1.5 rounded-md border border-border bg-surface px-2 text-[13px] text-text transition-colors hover:border-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal sm:gap-2 sm:px-2.5"
      >
        <GraduationCap size={16} strokeWidth={1.5} className="hidden text-muted sm:block" />
        <span className="font-medium sm:hidden">Sem {current.label.replace('Semester ', '')}</span>
        <span className="hidden font-medium sm:inline">{current.label}</span>
        <span className="hidden font-mono text-[11px] text-muted sm:inline">{current.term}</span>
        <ChevronDown
          size={14}
          strokeWidth={1.5}
          className={cn('text-muted transition-transform', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Semester"
          className="fixed inset-x-2 top-[56px] z-50 rounded-lg border border-border bg-panel p-1 shadow-lg shadow-black/20 sm:absolute sm:inset-x-auto sm:left-0 sm:top-[calc(100%+6px)] sm:w-64"
        >
          <p className="px-2 pb-1 pt-1.5 font-mono text-[11px] uppercase tracking-wider text-muted">
            Active semester
          </p>
          {SEMESTERS.map((semester) => {
            const selected = semester.id === current.id
            return (
              <button
                key={semester.id}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setCurrent(semester)
                  setOpen(false)
                }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[13px] text-text hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal"
              >
                <span className="flex size-4 items-center justify-center">
                  {selected && <Check size={14} strokeWidth={1.5} className="text-accent-text" />}
                </span>
                <span className="flex-1">{semester.label}</span>
                <span className="font-mono text-[11px] text-muted">{semester.term}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
