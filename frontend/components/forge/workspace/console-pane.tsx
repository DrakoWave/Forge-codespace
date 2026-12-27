'use client'

import { useEffect, useState } from 'react'
import { ChevronDown, Clock, Keyboard, ListChecks, Lock, Terminal, TriangleAlert } from 'lucide-react'
import type { RunResult, SubmitResult, TestOutcome } from '@/lib/runner'
import { cn } from '@/lib/utils'
import { TabBar, type TabItem } from './tab-bar'

export type ConsoleTab = 'input' | 'output' | 'test-results'

type ConsolePaneProps = {
  tab: ConsoleTab
  onTabChange: (tab: ConsoleTab) => void
  stdin: string
  onStdinChange: (value: string) => void
  runResult: RunResult | null
  submitResult: SubmitResult | null
  submitError: string | null
  busy: 'run' | 'submit' | null
  hiddenCount: number
}

const VERDICT_META: Record<SubmitResult['verdict'], { label: string; dot: string; text: string }> = {
  accepted: { label: 'Accepted', dot: 'bg-success', text: 'text-success-text' },
  'wrong-answer': { label: 'Wrong answer', dot: 'bg-error', text: 'text-error-text' },
  'compile-error': { label: 'Compile error', dot: 'bg-error', text: 'text-error-text' },
  timeout: { label: 'Time limit exceeded', dot: 'bg-pending', text: 'text-text' },
}

const OUTCOME_META: Record<TestOutcome['status'], { label: string; dot: string; text: string }> = {
  passed: { label: 'Passed', dot: 'bg-success', text: 'text-success-text' },
  failed: { label: 'Failed', dot: 'bg-error', text: 'text-error-text' },
  error: { label: 'Not run', dot: 'bg-muted/40', text: 'text-muted' },
  timeout: { label: 'Timed out', dot: 'bg-pending', text: 'text-text' },
}

function formatMs(ms: number) {
  if (ms < 1000) return `${Math.round(ms)} ms`
  return `${(ms / 1000).toFixed(2)} s`
}

function Spinner({ label }: { label: string }) {
  return (
    <div className="flex h-full items-center justify-center gap-2 p-6 font-mono text-[12px] text-muted" role="status">
      <span
        aria-hidden="true"
        className="size-3 animate-spin rounded-full border-2 border-border border-t-accent"
      />
      {label}
    </div>
  )
}

export function ConsolePane({
  tab,
  onTabChange,
  stdin,
  onStdinChange,
  runResult,
  submitResult,
  submitError,
  busy,
  hiddenCount,
}: ConsolePaneProps) {
  const tabs: TabItem<ConsoleTab>[] = [
    { id: 'input', label: 'Input', icon: Keyboard },
    { id: 'output', label: 'Output', icon: Terminal },
    {
      id: 'test-results',
      label: 'Test results',
      icon: ListChecks,
      badge: submitResult ? `${submitResult.passed}/${submitResult.total}` : undefined,
    },
  ]

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-panel">
      <TabBar tabs={tabs} value={tab} onChange={onTabChange} label="Console" idPrefix="console" />
      <div
        role="tabpanel"
        id={`panel-console-${tab}`}
        aria-labelledby={`tab-console-${tab}`}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        {tab === 'input' && <InputPanel stdin={stdin} onStdinChange={onStdinChange} />}
        {tab === 'output' && <OutputPanel runResult={runResult} busy={busy} />}
        {tab === 'test-results' && (
          <TestResultsPanel
            submitResult={submitResult}
            submitError={submitError}
            hiddenCount={hiddenCount}
            busy={busy}
          />
        )}
      </div>
    </div>
  )
}

function InputPanel({ stdin, onStdinChange }: { stdin: string; onStdinChange: (value: string) => void }) {
  return (
    <div className="flex h-full min-h-0 flex-col gap-2 p-3">
      <label htmlFor="stdin-input" className="font-mono text-[11px] uppercase tracking-wider text-muted">
        Standard input
      </label>
      <textarea
        id="stdin-input"
        value={stdin}
        onChange={(event) => onStdinChange(event.target.value)}
        spellCheck={false}
        placeholder="Type input for your program…"
        className="min-h-0 flex-1 resize-none rounded-md border border-border bg-rail p-3 font-mono text-[12px] leading-relaxed text-text placeholder:text-muted/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal"
      />
      <p className="font-mono text-[11px] text-muted">Passed to your program on Run.</p>
    </div>
  )
}

function OutputPanel({ runResult, busy }: { runResult: RunResult | null; busy: 'run' | 'submit' | null }) {
  if (busy === 'run') {
    return <Spinner label="Running your code…" />
  }

  if (!runResult) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <Terminal size={18} strokeWidth={1.5} aria-hidden="true" className="text-muted" />
        <p className="font-mono text-[12px] text-muted">Run your code to see output here.</p>
        <p className="font-mono text-[11px] text-muted/70">Ctrl/⌘ + Enter</p>
      </div>
    )
  }

  if (runResult.status === 'compile-error') {
    return (
      <div className="p-3">
        <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-error-text">
          <TriangleAlert size={13} strokeWidth={1.5} aria-hidden="true" className="text-error" />
          Compile error
        </div>
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-md border border-error/30 bg-error/5 p-3 font-mono text-[12px] leading-relaxed text-error-text">
          {runResult.message}
        </pre>
      </div>
    )
  }

  if (runResult.status === 'timeout') {
    return (
      <div className="p-3">
        <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-error-text">
          <Clock size={13} strokeWidth={1.5} aria-hidden="true" className="text-error" />
          Time limit exceeded
        </div>
        <p className="mt-2 rounded-md border border-error/30 bg-error/5 p-3 font-mono text-[12px] leading-relaxed text-error-text">
          Your program did not finish within 2.00 s and was stopped.
        </p>
      </div>
    )
  }

  if (runResult.status === 'runtime-error') {
    return (
      <div className="p-3">
        <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-error-text">
          <TriangleAlert size={13} strokeWidth={1.5} aria-hidden="true" className="text-error" />
          Runtime error
        </div>
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-md border border-error/30 bg-error/5 p-3 font-mono text-[12px] leading-relaxed text-error-text">
          {runResult.message}
        </pre>
      </div>
    )
  }

  return (
    <div className="p-3">
      <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-muted">
        <span className="uppercase tracking-wider">stdout</span>
        <span className="tabular-nums">{formatMs(runResult.timeMs)}</span>
      </div>
      <pre className="glass-card mt-2 overflow-x-auto whitespace-pre-wrap rounded-md p-3 font-mono text-[12px] leading-relaxed text-text">
        {runResult.stdout || <span className="text-muted">(no output)</span>}
      </pre>
      {runResult.stderr && (
        <pre className="mt-2 overflow-x-auto whitespace-pre-wrap rounded-md border border-error/30 bg-error/5 p-3 font-mono text-[12px] leading-relaxed text-error-text">
          {runResult.stderr}
        </pre>
      )}
    </div>
  )
}

function TestResultsPanel({
  submitResult,
  submitError,
  hiddenCount,
  busy,
}: {
  submitResult: SubmitResult | null
  submitError: string | null
  hiddenCount: number
  busy: 'run' | 'submit' | null
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})

  useEffect(() => {
    setExpanded({})
  }, [submitResult])

  if (busy === 'submit') {
    return <Spinner label="Running test cases…" />
  }

  if (submitError) {
    return (
      <div className="p-3">
        <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-error-text">
          <TriangleAlert size={13} strokeWidth={1.5} aria-hidden="true" className="text-error" />
          Submission failed
        </div>
        <p className="mt-2 rounded-md border border-error/30 bg-error/5 p-3 font-mono text-[12px] leading-relaxed text-error-text">
          {submitError}
        </p>
      </div>
    )
  }

  if (!submitResult) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <ListChecks size={18} strokeWidth={1.5} aria-hidden="true" className="text-muted" />
        <p className="font-mono text-[12px] text-muted">Submit your code to run the test cases.</p>
      </div>
    )
  }

  const verdict = VERDICT_META[submitResult.verdict]

  return (
    <div className="flex flex-col gap-3 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={cn('flex items-center gap-1.5 text-[13px] font-medium', verdict.text)}>
          <span aria-hidden="true" className={cn('size-2 rounded-full', verdict.dot)} />
          {verdict.label}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-muted">
          {submitResult.passed}/{submitResult.total} passed · {formatMs(submitResult.timeMs)}
        </span>
      </div>

      {submitResult.compileError && (
        <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-error/30 bg-error/5 p-3 font-mono text-[12px] leading-relaxed text-error-text">
          {submitResult.compileError}
        </pre>
      )}

      {submitResult.verdict === 'timeout' && (
        <p className="rounded-md border border-error/30 bg-error/5 p-3 font-mono text-[12px] leading-relaxed text-error-text">
          Your program did not finish within 2.00 s and was stopped.
        </p>
      )}

      {submitResult.tests.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {submitResult.tests.map((test, index) => {
            const meta = OUTCOME_META[test.status]
            const open = Boolean(expanded[test.id])
            const panelId = `test-panel-${test.id}`
            return (
              <li key={test.id} className="glass-card overflow-hidden rounded-md">
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={panelId}
                  onClick={() => setExpanded((previous) => ({ ...previous, [test.id]: !previous[test.id] }))}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left transition-colors hover:bg-surface/60 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-teal"
                >
                  <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', meta.dot)} />
                  <span className="min-w-0 flex-1 truncate text-[12px] text-text">
                    Test case {index + 1} · {test.label}
                  </span>
                  <span className={cn('shrink-0 text-[11px]', meta.text)}>{meta.label}</span>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted">
                    {formatMs(test.timeMs)}
                  </span>
                  <ChevronDown
                    size={14}
                    strokeWidth={1.5}
                    aria-hidden="true"
                    className={cn('shrink-0 text-muted transition-transform', open && 'rotate-180')}
                  />
                </button>
                {open && (
                  <div id={panelId} className="grid gap-px border-t border-border bg-border sm:grid-cols-2">
                    <div className="bg-rail p-3">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Expected</p>
                      <pre className="mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[12px] leading-relaxed text-text">
                        {test.expected || '(empty)'}
                      </pre>
                    </div>
                    <div className="bg-rail p-3">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Actual</p>
                      <pre
                        className={cn(
                          'mt-1.5 overflow-x-auto whitespace-pre-wrap font-mono text-[12px] leading-relaxed',
                          test.status === 'passed' ? 'text-text' : 'text-error-text'
                        )}
                      >
                        {test.actual || '(no output)'}
                      </pre>
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}

      <div className="glass-card flex items-center gap-2 rounded-md border-dashed px-3 py-2.5 text-[12px] text-muted">
        <Lock size={14} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />
        <span className="flex-1">{hiddenCount} hidden cases</span>
        <span className="font-mono text-[11px] tabular-nums text-muted">
          {submitResult.hidden.passed}/{submitResult.hidden.total} passed
        </span>
      </div>
    </div>
  )
}
