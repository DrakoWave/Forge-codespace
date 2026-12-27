'use client'

import { useRef } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export type TabItem<T extends string> = {
  id: T
  label: string
  icon?: LucideIcon
  badge?: string
}

type TabBarProps<T extends string> = {
  tabs: readonly TabItem<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  idPrefix: string
  className?: string
  size?: 'sm' | 'md'
}

export function TabBar<T extends string>({
  tabs,
  value,
  onChange,
  label,
  idPrefix,
  className,
  size = 'sm',
}: TabBarProps<T>) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})

  function handleKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = tabs.length - 1
    if (nextIndex === null) return
    event.preventDefault()
    const nextTab = tabs[nextIndex]
    onChange(nextTab.id)
    refs.current[nextTab.id]?.focus()
  }

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'flex shrink-0 items-stretch overflow-x-auto border-b border-border bg-rail',
        className
      )}
    >
      {tabs.map((tab, index) => {
        const Icon = tab.icon
        const selected = tab.id === value
        return (
          <button
            key={tab.id}
            ref={(element) => {
              refs.current[tab.id] = element
            }}
            type="button"
            role="tab"
            id={`tab-${idPrefix}-${tab.id}`}
            aria-selected={selected}
            aria-controls={selected ? `panel-${idPrefix}-${tab.id}` : undefined}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => handleKeyDown(event, index)}
            className={cn(
              'relative flex shrink-0 items-center gap-1.5 whitespace-nowrap font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal',
              size === 'sm' ? 'h-9 px-2 text-[12px]' : 'h-10 px-3 text-[13px]',
              selected ? 'text-text' : 'text-muted hover:text-text'
            )}
          >
            {selected && <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-accent" />}
            {Icon && (
              <Icon
                size={14}
                strokeWidth={1.5}
                aria-hidden="true"
                className={selected ? 'text-accent-text' : 'text-muted'}
              />
            )}
            <span>{tab.label}</span>
            {tab.badge && (
              <span className="rounded-sm border border-border bg-surface px-1 font-mono text-[10px] tabular-nums text-muted">
                {tab.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
