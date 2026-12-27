'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Lock } from 'lucide-react'
import type { Paper } from '@/lib/papers'
import type { QuestionDetail, SubmissionVerdict } from '@/lib/workspace'
import { cn } from '@/lib/utils'
import { TabBar, type TabItem } from './tab-bar'

type QuestionTab = 'description' | 'test-cases' | 'submissions'

const TABS: TabItem<QuestionTab>[] = [
  { id: 'description', label: 'Description' },
  { id: 'test-cases', label: 'Test cases' },
  { id: 'submissions', label: 'Submissions' },
]

const RESULT_META: Record<SubmissionVerdict, { label: string; dot: string; text: string }> = {
  accepted: { label: 'Accepted', dot: 'bg-success', text: 'text-success-text' },
  'wrong-answer': { label: 'Wrong answer', dot: 'bg-error', text: 'text-error-text' },
  'compile-error': { label: 'Compile error', dot: 'bg-error', text: 'text-error-text' },
  timeout: { label: 'Time limit', dot: 'bg-pending', text: 'text-text' },
}

const BREADCRUMB_LINK =
  'rounded-sm transition-colors hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal'

export function QuestionPane({ paper, question }: { paper: Paper; question: QuestionDetail }) {
  const [tab, setTab] = useState<QuestionTab>('description')

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-panel">
      <nav
        aria-label="Breadcrumb"
        className="shrink-0 border-b border-border px-3 py-2.5 font-mono text-[11px] text-muted"
      >
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <li>
            <Link href="/papers" className={BREADCRUMB_LINK}>
              papers
            </Link>
          </li>
          <li aria-hidden="true" className="text-border">
            /
          </li>
          <li>
            <Link href={`/papers?language=${paper.language}`} className={BREADCRUMB_LINK}>
              {paper.language}
            </Link>
          </li>
          <li aria-hidden="true" className="text-border">
            /
          </li>
          <li>
            <Link href={`/papers/${paper.id}`} className={BREADCRUMB_LINK}>
              {paper.id}
            </Link>
          </li>
          <li aria-hidden="true" className="text-border">
            /
          </li>
          <li aria-current="page" className="text-text">
            {question.id}
          </li>
        </ol>
      </nav>

      <TabBar tabs={TABS} value={tab} onChange={setTab} label="Question details" idPrefix="question" />

      <div
        role="tabpanel"
        id={`panel-question-${tab}`}
        aria-labelledby={`tab-question-${tab}`}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        {tab === 'description' && <DescriptionPanel question={question} />}
        {tab === 'test-cases' && <TestCasesPanel question={question} />}
        {tab === 'submissions' && <SubmissionsPanel question={question} />}
      </div>
    </div>
  )
}

function DescriptionPanel({ question }: { question: QuestionDetail }) {
  return (
    <div className="flex flex-col gap-5 p-3 sm:p-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-sm border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-muted">
            {question.marks} marks
          </span>
          <span className="font-mono text-[11px] text-muted">{question.id}</span>
        </div>
        <h2 className="mt-2 text-balance text-[18px] font-semibold leading-snug tracking-tight text-text">
          {question.title}
        </h2>
      </div>

      <div className="flex flex-col gap-2.5 text-[13px] leading-relaxed text-text">
        {question.statement.map((paragraph, index) => (
          <p key={index} className="text-pretty">
            {paragraph}
          </p>
        ))}
      </div>

      <section aria-labelledby="input-format-heading">
        <h3
          id="input-format-heading"
          className="font-mono text-[11px] uppercase tracking-wider text-muted"
        >
          Input format
        </h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-text">{question.inputFormat}</p>
      </section>

      <section aria-labelledby="output-format-heading">
        <h3
          id="output-format-heading"
          className="font-mono text-[11px] uppercase tracking-wider text-muted"
        >
          Output format
        </h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-text">{question.outputFormat}</p>
      </section>

      <section aria-labelledby="sample-heading">
        <h3 id="sample-heading" className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Sample
        </h3>
        <div className="glass-card mt-2 overflow-hidden rounded-md">
          <div className="border-b border-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
            input
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap break-words px-3 py-2 font-mono text-[12px] leading-relaxed text-text">
            {question.sample.input}
          </pre>
          <div className="border-y border-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-muted">
            output
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap break-words px-3 py-2 font-mono text-[12px] leading-relaxed text-text">
            {question.sample.output}
          </pre>
        </div>
      </section>
    </div>
  )
}

function TestCasesPanel({ question }: { question: QuestionDetail }) {
  return (
    <div className="flex flex-col gap-3 p-3 sm:p-4">
      <p className="font-mono text-[11px] text-muted">
        {question.testCases.length} visible · {question.hiddenCount} hidden
      </p>

      {question.testCases.map((testCase, index) => (
        <article key={testCase.id} className="glass-card overflow-hidden rounded-md">
          <header className="flex items-center justify-between gap-2 border-b border-border px-3 py-1.5">
            <h3 className="min-w-0 truncate font-mono text-[11px] text-text">{testCase.label}</h3>
            <span className="shrink-0 font-mono text-[10px] text-muted">case {index + 1}</span>
          </header>
          <div className="px-3 py-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted">input</p>
            <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words font-mono text-[12px] leading-relaxed text-text">
              {testCase.input || '—'}
            </pre>
          </div>
          <div className="border-t border-border px-3 py-2">
            <p className="font-mono text-[10px] uppercase tracking-wider text-muted">expected output</p>
            <pre className="mt-1 overflow-x-auto whitespace-pre-wrap break-words font-mono text-[12px] leading-relaxed text-text">
              {testCase.expected || '—'}
            </pre>
          </div>
        </article>
      ))}

      <div className="glass-card flex items-center gap-2 rounded-md border-dashed px-3 py-2.5 text-[12px] text-muted">
        <Lock size={14} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
        <span>{question.hiddenCount} hidden cases</span>
      </div>
    </div>
  )
}

function SubmissionsPanel({ question }: { question: QuestionDetail }) {
  return (
    <div className="p-3 sm:p-4">
      <div className="glass-card overflow-x-auto rounded-md">
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Your submissions for {question.title}</caption>
          <thead>
            <tr className="border-b border-border bg-rail/50">
              <th
                scope="col"
                className="px-2 py-2 font-mono text-[10px] font-medium uppercase tracking-wider text-muted"
              >
                Time
              </th>
              <th
                scope="col"
                className="px-2 py-2 font-mono text-[10px] font-medium uppercase tracking-wider text-muted"
              >
                Result
              </th>
              <th
                scope="col"
                className="px-2 py-2 text-right font-mono text-[10px] font-medium uppercase tracking-wider text-muted"
              >
                Passed
              </th>
            </tr>
          </thead>
          <tbody>
            {question.submissions.map((submission) => {
              const meta = RESULT_META[submission.result]
              return (
                <tr key={submission.id} className="border-b border-border last:border-b-0">
                  <td className="whitespace-nowrap px-2 py-2 font-mono text-[11px] text-muted">
                    {submission.at}
                  </td>
                  <td className="px-2 py-2">
                    <span className={cn('flex items-center gap-1.5 text-[12px]', meta.text)}>
                      <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', meta.dot)} />
                      {meta.label}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-2 py-2 text-right font-mono text-[11px] tabular-nums text-text">
                    {submission.passed}/{submission.total}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
