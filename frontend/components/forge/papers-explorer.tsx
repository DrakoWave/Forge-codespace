'use client'

import Link from 'next/link'
import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderOpen,
  ListFilter,
  PanelLeftClose,
  X,
} from 'lucide-react'
import {
  LANGUAGES,
  PAPERS,
  paperStatus,
  papersByLanguage,
  type LanguageId,
} from '@/lib/papers'
import { cn } from '@/lib/utils'
import { LanguageIcon } from './language-icon'

const STATUS_DOT: Record<ReturnType<typeof paperStatus>, string> = {
  solved: 'bg-success',
  'in-progress': 'bg-pending',
  'not-started': 'bg-muted/40',
}

const STATUS_LABEL: Record<ReturnType<typeof paperStatus>, string> = {
  solved: 'Solved',
  'in-progress': 'In progress',
  'not-started': 'Not started',
}

type PapersExplorerProps = {
  activeLanguage: LanguageId | null
  collapsed: Partial<Record<LanguageId, boolean>>
  onToggle: (language: LanguageId) => void
  onFilter: (language: LanguageId) => void
  onClose: () => void
  closeIcon: 'collapse' | 'close'
  onNavigate?: () => void
  className?: string
}

export function PapersExplorer({
  activeLanguage,
  collapsed,
  onToggle,
  onFilter,
  onClose,
  closeIcon,
  onNavigate,
  className,
}: PapersExplorerProps) {
  const CloseIcon = closeIcon === 'collapse' ? PanelLeftClose : X

  return (
    <div className={cn('min-h-0 flex-col bg-panel', className)}>
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-border pl-3 pr-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">Explorer</span>
        <button
          type="button"
          onClick={onClose}
          aria-label={closeIcon === 'collapse' ? 'Collapse explorer' : 'Close explorer'}
          className="flex size-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-text focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal"
        >
          <CloseIcon size={16} strokeWidth={1.5} />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto py-1.5">
        <div className="flex items-center gap-1.5 px-3 pb-1 pt-1.5 font-mono text-[12px] text-text">
          <ChevronDown size={14} strokeWidth={1.5} aria-hidden="true" className="text-muted" />
          <span>papers</span>
        </div>

        {LANGUAGES.map((language) => {
          const papers = papersByLanguage(language.id)
          const expanded = !collapsed[language.id]
          const isFiltered = activeLanguage === language.id

          return (
            <div key={language.id}>
              <div className="flex items-center gap-0.5 px-2">
                <button
                  type="button"
                  onClick={() => onToggle(language.id)}
                  aria-expanded={expanded}
                  className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1.5 py-1.5 text-left text-[13px] text-text transition-colors hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal"
                >
                  <ChevronRight
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className={cn(
                      'shrink-0 text-muted transition-transform duration-150',
                      expanded && 'rotate-90'
                    )}
                  />
                  {expanded ? (
                    <FolderOpen size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-muted" />
                  ) : (
                    <Folder size={16} strokeWidth={1.5} aria-hidden="true" className="shrink-0 text-muted" />
                  )}
                  <span className="truncate font-medium">{language.label}</span>
                  <span className="ml-auto pl-2 font-mono text-[11px] text-muted">{papers.length}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onFilter(language.id)}
                  aria-label={`Show only ${language.label} papers`}
                  aria-pressed={isFiltered}
                  title={`Show only ${language.label} papers`}
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-teal',
                    isFiltered
                      ? 'bg-surface text-accent-text'
                      : 'text-muted hover:bg-surface hover:text-text'
                  )}
                >
                  <ListFilter size={14} strokeWidth={1.5} />
                </button>
              </div>

              {expanded && (
                <ul className="mb-1 ml-[19px] border-l border-border pl-1.5">
                  {papers.map((paper) => {
                    const status = paperStatus(paper)
                    return (
                      <li key={paper.id}>
                        <Link
                          href={`/papers/${paper.id}`}
                          onClick={onNavigate}
                          className="group flex items-center gap-2 rounded-md px-2 py-1.5 font-mono text-[12px] text-muted transition-colors hover:bg-surface/60 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal"
                        >
                          <LanguageIcon
                            language={paper.language}
                            size={14}
                            className="text-muted transition-colors group-hover:text-accent-text"
                          />
                          <span className="truncate">{paper.id}</span>
                          <span
                            aria-hidden="true"
                            className={cn('ml-auto size-1.5 shrink-0 rounded-full', STATUS_DOT[status])}
                          />
                          <span className="sr-only">{STATUS_LABEL[status]}</span>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex h-7 shrink-0 items-center justify-between border-t border-border px-3 font-mono text-[11px] text-muted">
        <span>{LANGUAGES.length} languages</span>
        <span>{PAPERS.length} papers</span>
      </div>
    </div>
  )
}
