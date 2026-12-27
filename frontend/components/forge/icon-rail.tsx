import Link from 'next/link'
import { CalendarCheck, ChartColumn, Files, Send } from 'lucide-react'
import { cn } from '@/lib/utils'

const ITEMS = [
  { id: 'papers', label: 'Papers', icon: Files, href: '/papers' },
  { id: 'submissions', label: 'Submissions', icon: Send, href: null },
  { id: 'marks', label: 'Marks', icon: ChartColumn, href: null },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, href: null },
] as const

export function IconRail({ active = 'papers' }: { active?: string }) {
  return (
    <nav
      aria-label="Primary"
      className="flex w-14 shrink-0 flex-col items-center gap-1 border-r border-border bg-rail py-3"
    >
      {ITEMS.map((item) => {
        const Icon = item.icon
        const isActive = item.id === active
        const itemClass = cn(
          'group relative flex size-10 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal',
          isActive ? 'bg-surface text-text' : 'text-muted hover:bg-surface/60 hover:text-text'
        )
        const content = (
          <>
            <Icon size={18} strokeWidth={1.5} />
            <span className="sr-only">{item.label}</span>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-full top-1/2 z-40 ml-2 -translate-y-1/2 whitespace-nowrap rounded-md border border-border bg-panel px-2 py-1 text-[12px] text-text opacity-0 shadow-md transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              {item.label}
            </span>
          </>
        )

        if (item.href) {
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={itemClass}
            >
              {content}
            </Link>
          )
        }

        return (
          <button
            key={item.id}
            type="button"
            aria-disabled="true"
            title={`${item.label} — coming soon`}
            className={cn(itemClass, 'cursor-default')}
          >
            {content}
          </button>
        )
      })}
    </nav>
  )
}
