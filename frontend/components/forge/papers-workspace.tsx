'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronRight, Files, FolderTree, PanelLeftOpen, SearchX, X } from 'lucide-react'
import {
  languageLabel,
  paperPercent,
  paperStatus,
  type LanguageId,
  type Paper,
} from '@/lib/papers'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { LanguageIcon } from './language-icon'
import { PapersExplorer } from './papers-explorer'

type StatusFilter = 'all' | 'in-progress' | 'solved' | 'not-started'

const STATUS_FILTERS: { id: StatusFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'in-progress', label: 'In progress' },
  { id: 'solved', label: 'Solved' },
  { id: 'not-started', label: 'Not started' },
]

function PaperRow({ paper }: { paper: Paper }) {
  const total = paper.questions.length
  const percent = paperPercent(paper)
  const status = paperStatus(paper)
  const isComplete = status === 'solved'
  const isStarted = paper.solved > 0
  const barClass = isComplete ? 'bg-success' : 'bg-accent'
  const countClass = isComplete ? 'text-success-text' : isStarted ? 'text-text' : 'text-muted'

  return (
    <Link
      href={`/papers/${paper.id}`}
      aria-label={`${paper.title} — ${paper.solved} of ${total} solved`}
      className="group relative flex gap-3 px-3 py-3.5 transition-colors hover:bg-surface/50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal sm:px-4"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-0.5 bg-accent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      />
      <LanguageIcon
        language={paper.language}
        className="mt-0.5 text-muted transition-colors group-hover:text-accent-text md:mt-0"
      />
      <div className="min-w-0 flex-1">
        <h2 className="text-pretty text-[14px] font-medium leading-snug text-text">{paper.title}</h2>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="rounded-sm border border-border bg-surface px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-muted">
            {languageLabel(paper.language)}
          </span>
          <span className="font-mono text-[11px] text-muted">{total} questions</span>
        </div>
        <div className="mt-2.5 flex items-center gap-2.5 md:hidden">
          <div
            role="progressbar"
            aria-label={`${paper.title} progress`}
            aria-valuemin={0}
            aria-valuemax={Math.max(total, 1)}
            aria-valuenow={paper.solved}
            className="h-1 flex-1 overflow-hidden rounded-full bg-surface"
          >
            <div className={cn('h-full rounded-full', barClass)} style={{ width: `${percent}%` }} />
          </div>
          <span className={cn('shrink-0 font-mono text-[11px]', countClass)}>
            {paper.solved}/{total} solved
          </span>
        </div>
      </div>
      <div className="hidden w-40 shrink-0 md:block">
        <div className="flex items-baseline justify-between gap-2 font-mono text-[11px]">
          <span className={countClass}>
            {paper.solved}/{total} solved
          </span>
          <span className="text-muted">{percent}%</span>
        </div>
        <div
          role="progressbar"
          aria-label={`${paper.title} progress`}
          aria-valuemin={0}
          aria-valuemax={Math.max(total, 1)}
          aria-valuenow={paper.solved}
          className="mt-2 h-1 overflow-hidden rounded-full bg-surface"
        >
          <div className={cn('h-full rounded-full', barClass)} style={{ width: `${percent}%` }} />
        </div>
      </div>
      <ChevronRight
        size={16}
        strokeWidth={1.5}
        aria-hidden="true"
        className="mt-0.5 hidden shrink-0 text-muted/50 transition-all group-hover:translate-x-0.5 group-hover:text-text md:mt-0 md:block"
      />
    </Link>
  )
}

export function PapersWorkspace({
  papers,
  initialLanguage,
}: {
  papers: Paper[]
  initialLanguage: LanguageId | null
}) {
  const router = useRouter()
  const [status, setStatus] = useState<StatusFilter>('all')
  const [collapsed, setCollapsed] = useState<Partial<Record<LanguageId, boolean>>>({})
  const [explorerOpen, setExplorerOpen] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const drawerRef = useRef<HTMLDivElement>(null)
  const drawerTriggerRef = useRef<HTMLButtonElement>(null)

  const activeLanguage = initialLanguage

  const totalQuestions = useMemo(
    () => papers.reduce((sum, paper) => sum + paper.questions.length, 0),
    [papers]
  )
  const totalSolved = useMemo(() => papers.reduce((sum, paper) => sum + paper.solved, 0), [papers])

  const visiblePapers = useMemo(
    () =>
      papers.filter((paper) => {
        if (activeLanguage && paper.language !== activeLanguage) return false
        if (status === 'all') return true
        return paperStatus(paper) === status
      }),
    [papers, activeLanguage, status]
  )

  function toggleLanguage(language: LanguageId) {
    setCollapsed((previous) => ({ ...previous, [language]: !previous[language] }))
  }

  function filterLanguage(language: LanguageId) {
    setCollapsed((previous) => ({ ...previous, [language]: false }))
    setDrawerOpen(false)
    router.push(`/papers?language=${language}`, { scroll: false })
  }

  useEffect(() => {
    const query = window.matchMedia('(min-width: 1024px)')
    const onChange = (event: MediaQueryListEvent) => {
      if (event.matches) setDrawerOpen(false)
    }
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!drawerOpen) return
    const drawer = drawerRef.current
    if (!drawer) return
    const trigger = drawerTriggerRef.current

    const getFocusable = () =>
      Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null)

    getFocusable()[0]?.focus()

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setDrawerOpen(false)
        return
      }
      if (event.key !== 'Tab') return
      const items = getFocusable()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      if (trigger && trigger.offsetParent !== null) trigger.focus()
    }
  }, [drawerOpen])

  return (
    <div className="flex h-full min-h-0">
      {explorerOpen && (
        <PapersExplorer
          className="hidden w-[264px] shrink-0 border-r border-border lg:flex"
          activeLanguage={activeLanguage}
          collapsed={collapsed}
          onToggle={toggleLanguage}
          onFilter={filterLanguage}
          onClose={() => setExplorerOpen(false)}
          closeIcon="collapse"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col" inert={drawerOpen ? true : undefined}>
        <div className="flex h-10 shrink-0 items-stretch border-b border-border bg-rail">
          <div className="flex w-10 shrink-0 items-center justify-center border-r border-border text-muted">
            <FolderTree size={16} strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div className="flex min-w-0 flex-1 items-stretch overflow-x-auto">
            <Link
              href="/papers"
              scroll={false}
              aria-label="All papers"
              aria-current={!activeLanguage ? 'page' : undefined}
              className={cn(
                'relative flex shrink-0 items-center gap-2 border-r border-border px-3 text-[13px] transition-colors',
                !activeLanguage ? 'bg-panel text-text' : 'text-muted hover:text-text'
              )}
            >
              {!activeLanguage && (
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-accent" />
              )}
              <Files
                size={14}
                strokeWidth={1.5}
                aria-hidden="true"
                className={!activeLanguage ? 'text-accent-text' : 'text-muted'}
              />
              <span className={cn(!activeLanguage ? 'inline' : 'hidden sm:inline')}>All papers</span>
            </Link>
            {activeLanguage && (
              <div className="relative flex shrink-0 items-center gap-2 border-r border-border bg-panel px-3 text-text">
                <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-accent" />
                <LanguageIcon language={activeLanguage} size={14} className="text-accent-text" />
                <span className="font-mono text-[12px]">{activeLanguage}</span>
                <Link
                  href="/papers"
                  scroll={false}
                  aria-label={`Close ${languageLabel(activeLanguage)} tab`}
                  className="ml-0.5 flex size-5 items-center justify-center rounded-sm text-muted transition-colors hover:bg-surface hover:text-text focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal"
                >
                  <X size={12} strokeWidth={1.5} />
                </Link>
              </div>
            )}
          </div>
          <div className="flex shrink-0 items-center border-l border-border px-1.5 lg:hidden">
            <button
              ref={drawerTriggerRef}
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open papers explorer"
              aria-expanded={drawerOpen}
              className="flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-text focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal"
            >
              <PanelLeftOpen size={16} strokeWidth={1.5} />
            </button>
          </div>
          {!explorerOpen && (
            <div className="hidden shrink-0 items-center border-l border-border px-1.5 lg:flex">
              <button
                type="button"
                onClick={() => setExplorerOpen(true)}
                aria-label="Show papers explorer"
                className="flex size-8 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-text focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal"
              >
                <PanelLeftOpen size={16} strokeWidth={1.5} />
              </button>
            </div>
          )}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col gap-4 px-3 pb-5 pt-5 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:pb-6 sm:pt-7">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">papers / index</p>
              <h1 className="mt-1.5 text-[22px] font-semibold leading-tight tracking-tight text-text sm:text-[26px]">
                Papers
              </h1>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                Lab papers and question sets for the active semester.
              </p>
            </div>
            <div className="w-full sm:w-60 sm:shrink-0">
              <div className="flex items-baseline justify-between font-mono text-[11px] text-muted">
                <span>Overall progress</span>
                <span className="text-text">
                  {totalSolved} / {totalQuestions}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Overall solved questions"
                aria-valuemin={0}
          aria-valuemax={Math.max(totalQuestions, 1)}
          aria-valuenow={totalSolved}
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300"
            style={{ width: `${totalQuestions === 0 ? 0 : (totalSolved / totalQuestions) * 100}%` }}
          />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 px-3 pb-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <fieldset className="flex w-full min-w-0 rounded-md border border-border bg-rail p-0.5 sm:inline-flex sm:w-auto">
              <legend className="sr-only">Filter papers by status</legend>
              {STATUS_FILTERS.map((filter) => (
                <label key={filter.id} className="relative flex flex-1 cursor-pointer sm:flex-none">
                  <input
                    type="radio"
                    name="paper-status"
                    value={filter.id}
                    checked={status === filter.id}
                    onChange={() => setStatus(filter.id)}
                    className="peer sr-only"
                  />
                  <span className="flex h-7 flex-1 items-center justify-center whitespace-nowrap rounded-sm px-1 text-[11px] font-medium text-muted transition-colors hover:text-text peer-checked:bg-panel peer-checked:text-text peer-focus-visible:outline-2 peer-focus-visible:outline-offset-[-2px] peer-focus-visible:outline-teal dark:peer-checked:bg-surface sm:h-8 sm:flex-none sm:px-2.5 sm:text-[12px]">
                    {filter.label}
                  </span>
                </label>
              ))}
            </fieldset>
            <p className="font-mono text-[11px] text-muted" aria-live="polite">
              {visiblePapers.length} of {papers.length} papers
            </p>
          </div>

          <div className="px-3 pb-8 sm:px-6">
            {visiblePapers.length === 0 ? (
              <div className="glass-card flex flex-col items-center justify-center gap-3 rounded-lg px-6 py-12 text-center">
                <SearchX size={20} strokeWidth={1.5} aria-hidden="true" className="text-muted" />
                <p className="font-mono text-[12px] text-muted">no papers match this filter</p>
                <Button variant="outline" size="sm" onClick={() => setStatus('all')}>
                  Clear filter
                </Button>
              </div>
            ) : (
              <ul className="glass-card divide-y divide-border overflow-hidden rounded-lg">
                {visiblePapers.map((paper) => (
                  <li key={paper.id}>
                    <PaperRow paper={paper} />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 touch-none bg-black/60"
          />
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Papers explorer"
            className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col border-r border-border bg-panel shadow-xl shadow-black/30"
          >
            <PapersExplorer
              className="flex h-full"
              activeLanguage={activeLanguage}
              collapsed={collapsed}
              onToggle={toggleLanguage}
              onFilter={filterLanguage}
              onClose={() => setDrawerOpen(false)}
              closeIcon="close"
              onNavigate={() => setDrawerOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
