'use client'

import { FileCode2, Folder, Loader2, Minus, Play, Plus, RotateCcw, Send } from 'lucide-react'
import { languageLabel, type Paper } from '@/lib/papers'
import { FILE_NAMES, STARTER_TEMPLATES, type QuestionDetail } from '@/lib/workspace'
import { cn } from '@/lib/utils'
import { LanguageIcon } from '../language-icon'
import { CodeEditor } from './code-editor'

const MIN_FONT = 11
const MAX_FONT = 20

const KEYCAP =
  'inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-b-2 px-2.5 text-[12px] font-medium transition-[background-color,border-color,transform] duration-100 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal'

type EditorPaneProps = {
  paper: Paper
  question: QuestionDetail
  code: string
  onCodeChange: (value: string) => void
  fontSize: number
  onFontSizeChange: (size: number) => void
  onReset: () => void
  onRun: () => void
  onSubmit: () => void
  busy: 'run' | 'submit' | null
  cursor: { line: number; column: number }
  onCursorChange: (position: { line: number; column: number }) => void
  saved: boolean
}

function KeycapButton({
  primary = false,
  className,
  children,
  ...props
}: React.ComponentProps<'button'> & { primary?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        KEYCAP,
        primary
          ? 'border-accent border-b-accent-edge bg-accent text-accent-foreground hover:bg-accent-hover'
          : 'border-border border-b-muted/40 bg-surface text-text hover:bg-panel',
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}

export function EditorPane({
  paper,
  question,
  code,
  onCodeChange,
  fontSize,
  onFontSizeChange,
  onReset,
  onRun,
  onSubmit,
  busy,
  cursor,
  onCursorChange,
  saved,
}: EditorPaneProps) {
  const fileName = FILE_NAMES[paper.language]
  const starter = STARTER_TEMPLATES[paper.language]

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-panel">
      <div className="flex h-10 shrink-0 items-stretch border-b border-border bg-rail">
        <div className="flex w-10 shrink-0 items-center justify-center border-r border-border text-muted">
          <FileCode2 size={16} strokeWidth={1.5} aria-hidden="true" />
        </div>
        <div className="relative flex items-center gap-2 border-r border-border bg-panel px-3 text-text">
          <span aria-hidden="true" className="absolute inset-x-0 top-0 h-0.5 bg-accent" />
          <LanguageIcon language={paper.language} size={14} className="text-accent-text" />
          <span className="font-mono text-[12px]">{fileName}</span>
        </div>
        <div className="ml-auto flex items-center px-3 font-mono text-[11px] text-muted">{question.id}</div>
      </div>

      <div className="flex h-8 shrink-0 items-center gap-1.5 overflow-hidden whitespace-nowrap border-b border-border px-3 font-mono text-[12px] text-muted">
        <Folder size={14} strokeWidth={1.5} aria-hidden="true" />
        <span>papers</span>
        <span className="text-border">/</span>
        <span>{paper.id}</span>
        <span className="text-border">/</span>
        <span>{question.id}</span>
        <span className="text-border">/</span>
        <span className="text-text">{fileName}</span>
      </div>

      <div className="flex min-h-11 shrink-0 flex-wrap items-center gap-2 border-b border-border bg-panel px-2 py-1.5">
        <span className="flex shrink-0 items-center gap-1.5 rounded-sm border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-muted">
          <LanguageIcon language={paper.language} size={12} />
          {languageLabel(paper.language)}
        </span>

        <button
          type="button"
          onClick={onReset}
          disabled={busy !== null || code === starter}
          className={cn(KEYCAP, 'border-border border-b-muted/40 bg-surface text-text hover:bg-panel')}
        >
          <RotateCcw size={13} strokeWidth={1.5} aria-hidden="true" />
          Reset code
        </button>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              aria-label="Decrease font size"
              onClick={() => onFontSizeChange(Math.max(MIN_FONT, fontSize - 1))}
              disabled={fontSize <= MIN_FONT}
              className={cn(
                KEYCAP,
                'w-7 justify-center border-border border-b-muted/40 bg-surface px-0 text-text hover:bg-panel'
              )}
            >
              <Minus size={13} strokeWidth={1.5} aria-hidden="true" />
            </button>
            <span className="w-6 text-center font-mono text-[11px] tabular-nums text-muted" aria-hidden="true">
              {fontSize}
            </span>
            <button
              type="button"
              aria-label="Increase font size"
              onClick={() => onFontSizeChange(Math.min(MAX_FONT, fontSize + 1))}
              disabled={fontSize >= MAX_FONT}
              className={cn(
                KEYCAP,
                'w-7 justify-center border-border border-b-muted/40 bg-surface px-0 text-text hover:bg-panel'
              )}
            >
              <Plus size={13} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <KeycapButton onClick={onRun} disabled={busy !== null} aria-busy={busy === 'run'}>
            {busy === 'run' ? (
              <Loader2 size={13} strokeWidth={1.5} aria-hidden="true" className="animate-spin" />
            ) : (
              <Play size={13} strokeWidth={1.5} aria-hidden="true" />
            )}
            {busy === 'run' ? 'Running' : 'Run'}
          </KeycapButton>

          <KeycapButton primary onClick={onSubmit} disabled={busy !== null} aria-busy={busy === 'submit'}>
            {busy === 'submit' ? (
              <Loader2 size={13} strokeWidth={1.5} aria-hidden="true" className="animate-spin" />
            ) : (
              <Send size={13} strokeWidth={1.5} aria-hidden="true" />
            )}
            {busy === 'submit' ? 'Submitting' : 'Submit'}
          </KeycapButton>
        </div>
      </div>

      <div className="min-h-0 flex-1">
        <CodeEditor
          language={paper.language}
          fileName={fileName}
          path={`${paper.id}/${question.id}/${fileName}`}
          value={code}
          onChange={onCodeChange}
          fontSize={fontSize}
          onCursorChange={onCursorChange}
        />
      </div>

      <div className="flex h-7 shrink-0 items-center justify-between gap-2 overflow-hidden whitespace-nowrap border-t border-border bg-rail px-3 font-mono text-[11px] text-muted">
        <span>{languageLabel(paper.language).toLowerCase()} · UTF-8 · LF</span>
        <span className="flex items-center gap-2">
          <span>
            Ln {cursor.line}, Col {cursor.column}
          </span>
          <span aria-hidden="true" className="text-border">
            ·
          </span>
          <span className={cn('flex items-center gap-1.5', saved ? 'text-success-text' : 'text-text')}>
            <span
              aria-hidden="true"
              className={cn('size-1.5 rounded-full', saved ? 'bg-success' : 'bg-pending')}
            />
            {saved ? 'Saved' : 'Unsaved'}
          </span>
        </span>
      </div>
    </div>
  )
}
