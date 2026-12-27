import Link from 'next/link'
import { ChevronRight, FileQuestion } from 'lucide-react'
import {
  languageLabel,
  paperMarks,
  paperPercent,
  questionStatus,
  type Paper,
  type QuestionStatus,
} from '@/lib/papers'
import { cn } from '@/lib/utils'
import { LanguageIcon } from './language-icon'

const STATUS_META: Record<QuestionStatus, { label: string; dot: string; text: string }> = {
  solved: { label: 'Solved', dot: 'bg-success', text: 'text-text' },
  'in-progress': { label: 'In progress', dot: 'bg-pending', text: 'text-text' },
  'not-started': { label: 'Not started', dot: 'bg-muted/40', text: 'text-muted' },
}

export function PaperDetail({ paper }: { paper: Paper }) {
  const total = paper.questions.length
  const marks = paperMarks(paper)
  const percent = paperPercent(paper)
  const isComplete = total > 0 && paper.solved >= total
  const statuses = paper.questions.map((_, index) => questionStatus(index, paper.solved, total))
  const counts = {
    solved: statuses.filter((status) => status === 'solved').length,
    'in-progress': statuses.filter((status) => status === 'in-progress').length,
    'not-started': statuses.filter((status) => status === 'not-started').length,
  }

  return (
    <div className="mx-auto w-full max-w-[920px] px-3 py-5 sm:px-6 sm:py-8">
      <nav aria-label="Breadcrumb" className="font-mono text-[12px] text-muted">
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link
              href="/papers"
              className="rounded-sm transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
            >
              papers
            </Link>
          </li>
          <li aria-hidden="true" className="text-border">
            /
          </li>
          <li>
            <Link
              href={`/papers?language=${paper.language}`}
              className="rounded-sm transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
            >
              {paper.language}
            </Link>
          </li>
          <li aria-hidden="true" className="text-border">
            /
          </li>
          <li aria-current="page" className="text-text">
            {paper.id}
          </li>
        </ol>
      </nav>

      <div className="mt-5 flex flex-col gap-5 sm:mt-6 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
        <div className="min-w-0">
          <h1 className="text-balance text-[24px] font-semibold leading-tight tracking-tight text-text sm:text-[30px]">
            {paper.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="flex items-center gap-1.5 rounded-sm border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-muted">
              <LanguageIcon language={paper.language} size={12} />
              {languageLabel(paper.language)}
            </span>
            <span className="font-mono text-[11px] text-muted">{total} questions</span>
            <span aria-hidden="true" className="text-border">
              ·
            </span>
            <span className="font-mono text-[11px] text-muted">{marks} marks</span>
          </div>
        </div>

        {total > 0 && (
          <div className="w-full sm:w-64 sm:shrink-0">
            <div className="flex items-baseline justify-between font-mono text-[11px]">
              <span className="text-muted">
                <span className={isComplete ? 'text-success-text' : 'text-text'}>{paper.solved}</span> / {total}{' '}
                solved
              </span>
              <span className="text-muted">{percent}%</span>
            </div>
            <div
              role="progressbar"
              aria-label={`${paper.title} progress`}
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={paper.solved}
              className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface"
            >
              <div
                className={cn('h-full rounded-full', isComplete ? 'bg-success' : 'bg-accent')}
                style={{ width: `${percent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {total === 0 ? (
        <div className="glass-card mt-6 flex flex-col items-center justify-center gap-3 rounded-lg px-6 py-12 text-center sm:mt-8">
          <FileQuestion size={20} strokeWidth={1.5} aria-hidden="true" className="text-muted" />
          <p className="font-mono text-[12px] text-muted">no questions in this paper</p>
        </div>
      ) : (
      <div className="glass-card mt-6 overflow-hidden rounded-lg sm:mt-8">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Questions in {paper.title}</caption>
          <thead>
            <tr className="border-b border-border bg-rail/50">
              <th
                scope="col"
                className="w-10 px-3 py-2.5 font-mono text-[11px] font-medium uppercase tracking-wider text-muted sm:w-14 sm:px-4"
              >
                #
              </th>
              <th
                scope="col"
                className="px-2 py-2.5 font-mono text-[11px] font-medium uppercase tracking-wider text-muted sm:px-3"
              >
                Question
              </th>
              <th
                scope="col"
                className="hidden w-20 px-3 py-2.5 text-right font-mono text-[11px] font-medium uppercase tracking-wider text-muted sm:table-cell"
              >
                Marks
              </th>
              <th
                scope="col"
                className="hidden w-32 px-4 py-2.5 font-mono text-[11px] font-medium uppercase tracking-wider text-muted sm:table-cell"
              >
                Status
              </th>
            </tr>
          </thead>
          <tbody>
            {paper.questions.map((question, index) => {
              const status = statuses[index]
              const meta = STATUS_META[status]
              return (
                <tr
                  key={index}
                  className="group relative border-b border-border last:border-b-0 hover:bg-surface/50 focus-within:bg-surface/50"
                >
                  <td className="relative px-3 py-3 align-top font-mono text-[12px] tabular-nums text-muted sm:px-4">
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-0.5 bg-accent opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                    />
                    {String(index + 1).padStart(2, '0')}
                  </td>
                  <td className="px-2 py-3 align-top sm:px-3">
                    <Link
                      href={`/papers/${paper.id}/q/q${index + 1}`}
                      className="flex items-start gap-1.5 rounded-sm text-pretty text-[14px] leading-snug text-text after:absolute after:inset-0 after:content-[''] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
                    >
                      <span>{question.title}</span>
                      <ChevronRight
                        size={14}
                        strokeWidth={1.5}
                        aria-hidden="true"
                        className="mt-0.5 shrink-0 text-muted/50 transition-all group-hover:translate-x-0.5 group-hover:text-text"
                      />
                    </Link>
                    <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 sm:hidden">
                      <span className="font-mono text-[11px] text-muted">{question.marks} marks</span>
                      <span className={cn('flex items-center gap-1.5 text-[12px]', meta.text)}>
                        <span
                          aria-hidden="true"
                          className={cn('size-1.5 shrink-0 rounded-full', meta.dot)}
                        />
                        {meta.label}
                      </span>
                    </span>
                  </td>
                  <td className="hidden px-3 py-3 text-right align-top font-mono text-[12px] tabular-nums text-muted sm:table-cell">
                    {question.marks}
                  </td>
                  <td className="hidden px-4 py-3 align-top sm:table-cell">
                    <span className={cn('flex items-center gap-2 text-[12px]', meta.text)}>
                      <span
                        aria-hidden="true"
                        className={cn('size-1.5 shrink-0 rounded-full', meta.dot)}
                      />
                      {meta.label}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      )}

      {total > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 font-mono text-[11px] text-muted">
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
            {counts.solved} solved
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-pending" />
            {counts['in-progress']} in progress
          </span>
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-muted/40" />
            {counts['not-started']} not started
          </span>
        </div>
      )}
    </div>
  )
}
