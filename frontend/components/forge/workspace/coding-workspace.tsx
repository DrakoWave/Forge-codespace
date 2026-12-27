'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Code2, FileText, Terminal } from 'lucide-react'
import type { Paper } from '@/lib/papers'
import { STARTER_TEMPLATES, type QuestionDetail } from '@/lib/workspace'
import { runCode, submitCode, type RunResult, type SubmitResult } from '@/lib/runner'
import { LanguageIcon } from '../language-icon'
import { ConsolePane, type ConsoleTab } from './console-pane'
import { EditorPane } from './editor-pane'
import { PaneResizer } from './pane-resizer'
import { QuestionPane } from './question-pane'
import { TabBar, type TabItem } from './tab-bar'

type MobileTab = 'question' | 'code' | 'console'

const MOBILE_TABS: TabItem<MobileTab>[] = [
  { id: 'question', label: 'Question', icon: FileText },
  { id: 'code', label: 'Code', icon: Code2 },
  { id: 'console', label: 'Console', icon: Terminal },
]

const MIN_LEFT = 200
const MIN_CONSOLE = 120
const MIN_EDITOR_WIDTH = 320
const MIN_EDITOR_HEIGHT = 160
const AUTOSAVE_MS = 800

const NAV_BUTTON =
  'inline-flex h-7 items-center gap-1 rounded-md border border-border border-b-2 border-b-muted/40 bg-surface px-2 text-[12px] font-medium text-text transition-[background-color,border-color,transform] duration-100 hover:bg-panel active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal'

function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onStoreChange)
      return () => mql.removeEventListener('change', onStoreChange)
    },
    [query]
  )
  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query])
  return useSyncExternalStore(subscribe, getSnapshot, () => false)
}

type CodingWorkspaceProps = {
  paper: Paper
  question: QuestionDetail
  prev: { id: string; title: string } | null
  next: { id: string; title: string } | null
}

export function CodingWorkspace({ paper, question, prev, next }: CodingWorkspaceProps) {
  const starter = STARTER_TEMPLATES[paper.language]
  const draftKey = `forge-draft:${paper.id}:${question.id}`

  const [code, setCode] = useState(starter)
  const [stdin, setStdin] = useState('')
  const [saved, setSaved] = useState(true)
  const [fontSize, setFontSize] = useState(13)
  const [cursor, setCursor] = useState({ line: 1, column: 1 })
  const [busy, setBusy] = useState<'run' | 'submit' | null>(null)
  const busyRef = useRef<'run' | 'submit' | null>(null)
  const [runResult, setRunResult] = useState<RunResult | null>(null)
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('input')
  const [mobileTab, setMobileTab] = useState<MobileTab>('question')
  const isMobile = useMediaQuery('(max-width: 639px)')

  const [leftWidth, setLeftWidth] = useState(280)
  const [consoleHeight, setConsoleHeight] = useState(200)
  const desktopRef = useRef<HTMLDivElement>(null)
  const centerRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [centerHeight, setCenterHeight] = useState(0)

  // Load the saved draft after mount so server and client markup match.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(draftKey)
      if (!raw) return
      const draft = JSON.parse(raw) as { code?: unknown; stdin?: unknown }
      if (typeof draft.code === 'string') setCode(draft.code)
      if (typeof draft.stdin === 'string') setStdin(draft.stdin)
    } catch {
      // Ignore unreadable drafts.
    }
  }, [draftKey])

  // Autosave the draft shortly after the last edit.
  useEffect(() => {
    if (saved) return
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(draftKey, JSON.stringify({ code, stdin }))
        setSaved(true)
      } catch {
        // Storage can be unavailable; keep the Unsaved indicator.
      }
    }, AUTOSAVE_MS)
    return () => window.clearTimeout(timer)
  }, [saved, code, stdin, draftKey])

  const saveNow = useCallback(() => {
    try {
      window.localStorage.setItem(draftKey, JSON.stringify({ code, stdin }))
      setSaved(true)
    } catch {
      // Storage can be unavailable; keep the Unsaved indicator.
    }
  }, [draftKey, code, stdin])

  const handleCodeChange = useCallback((value: string) => {
    setCode(value)
    setSaved(false)
  }, [])

  const handleStdinChange = useCallback((value: string) => {
    setStdin(value)
    setSaved(false)
  }, [])

  const handleReset = useCallback(() => {
    setCode(starter)
    setSaved(false)
  }, [starter])

  const handleRun = useCallback(async () => {
    if (busyRef.current) return
    busyRef.current = 'run'
    setBusy('run')
    setConsoleTab('output')
    setMobileTab('console')
    try {
      const result = await runCode({ language: paper.language, code, stdin })
      setRunResult(result)
    } catch {
      setRunResult({
        status: 'runtime-error',
        message: 'The runner could not be reached. Try again.',
        timeMs: 0,
      })
    } finally {
      busyRef.current = null
      setBusy(null)
    }
  }, [paper.language, code, stdin])

  const handleSubmit = useCallback(async () => {
    if (busyRef.current) return
    busyRef.current = 'submit'
    setBusy('submit')
    setConsoleTab('test-results')
    setMobileTab('console')
    setSubmitError(null)
    try {
      const result = await submitCode({
        questionId: question.id,
        language: paper.language,
        code,
        tests: question.testCases.map(({ id, label, input, expected }) => ({ id, label, input, expected })),
        hiddenCount: question.hiddenCount,
      })
      setSubmitResult(result)
    } catch {
      setSubmitError('The judge could not be reached. Try again.')
    } finally {
      busyRef.current = null
      setBusy(null)
    }
  }, [paper.language, question, code])

  const runRef = useRef(handleRun)
  const saveRef = useRef(saveNow)
  useEffect(() => {
    runRef.current = handleRun
  }, [handleRun])
  useEffect(() => {
    saveRef.current = saveNow
  }, [saveNow])

  // Capture phase so Ctrl/Cmd+Enter and Ctrl/Cmd+S win over Monaco's own bindings.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing) return
      const key = event.key.toLowerCase()
      if (key === 'enter') {
        event.preventDefault()
        event.stopPropagation()
        void runRef.current()
      } else if (key === 's') {
        event.preventDefault()
        event.stopPropagation()
        saveRef.current()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [])

  // Size the panes to the viewport on first paint and keep them in bounds.
  useEffect(() => {
    setLeftWidth(Math.min(340, Math.max(250, Math.round(window.innerWidth * 0.38))))
  }, [])

  useEffect(() => {
    if (isMobile) return
    const desktop = desktopRef.current
    const center = centerRef.current
    if (!desktop || !center) return
    const update = () => {
      setContainerWidth(desktop.clientWidth)
      setCenterHeight(center.clientHeight)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(desktop)
    observer.observe(center)
    return () => observer.disconnect()
  }, [isMobile])

  const maxLeft = Math.max(MIN_LEFT, containerWidth - MIN_EDITOR_WIDTH)
  const maxConsole = Math.max(MIN_CONSOLE, centerHeight - MIN_EDITOR_HEIGHT)

  useEffect(() => {
    if (containerWidth > 0) {
      setLeftWidth((width) => Math.min(width, Math.max(MIN_LEFT, containerWidth - MIN_EDITOR_WIDTH)))
    }
  }, [containerWidth])

  useEffect(() => {
    if (centerHeight > 0) {
      setConsoleHeight((height) =>
        Math.min(height, Math.max(MIN_CONSOLE, centerHeight - MIN_EDITOR_HEIGHT))
      )
    }
  }, [centerHeight])

  const questionPane = <QuestionPane paper={paper} question={question} />
  const editorPane = (
    <EditorPane
      paper={paper}
      question={question}
      code={code}
      onCodeChange={handleCodeChange}
      fontSize={fontSize}
      onFontSizeChange={setFontSize}
      onReset={handleReset}
      onRun={handleRun}
      onSubmit={handleSubmit}
      busy={busy}
      cursor={cursor}
      onCursorChange={setCursor}
      saved={saved}
    />
  )
  const consolePane = (
    <ConsolePane
      tab={consoleTab}
      onTabChange={setConsoleTab}
      stdin={stdin}
      onStdinChange={handleStdinChange}
      runResult={runResult}
      submitResult={submitResult}
      submitError={submitError}
      busy={busy}
      hiddenCount={question.hiddenCount}
    />
  )

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-bg">
      <header className="flex h-11 shrink-0 items-center justify-between gap-3 border-b border-border bg-panel px-3">
        <div className="flex min-w-0 items-center gap-2">
          <LanguageIcon language={paper.language} size={16} className="text-muted" />
          <h1 className="truncate text-[13px] font-medium text-text">{question.title}</h1>
          <span className="hidden shrink-0 font-mono text-[11px] text-muted sm:inline">
            {question.marks} marks
          </span>
        </div>
        <nav aria-label="Question navigation" className="flex shrink-0 items-center gap-1.5">
          {prev ? (
            <Link
              href={`/papers/${paper.id}/q/${prev.id}`}
              aria-label={`Previous question: ${prev.title}`}
              className={NAV_BUTTON}
            >
              <ChevronLeft size={14} strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden sm:inline">Previous</span>
            </Link>
          ) : (
            <button type="button" disabled aria-label="Previous question" className={`${NAV_BUTTON} opacity-40`}>
              <ChevronLeft size={14} strokeWidth={1.5} aria-hidden="true" />
              <span className="hidden sm:inline">Previous</span>
            </button>
          )}
          {next ? (
            <Link
              href={`/papers/${paper.id}/q/${next.id}`}
              aria-label={`Next question: ${next.title}`}
              className={NAV_BUTTON}
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </Link>
          ) : (
            <button type="button" disabled aria-label="Next question" className={`${NAV_BUTTON} opacity-40`}>
              <span className="hidden sm:inline">Next</span>
              <ChevronRight size={14} strokeWidth={1.5} aria-hidden="true" />
            </button>
          )}
        </nav>
      </header>

      {isMobile ? (
        <>
          <TabBar
            tabs={MOBILE_TABS}
            value={mobileTab}
            onChange={setMobileTab}
            label="Workspace sections"
            idPrefix="mobile"
            size="md"
          />
          <div
            role="tabpanel"
            id={`panel-mobile-${mobileTab}`}
            aria-labelledby={`tab-mobile-${mobileTab}`}
            className="flex min-h-0 flex-1 flex-col bg-panel"
          >
            {mobileTab === 'question' && questionPane}
            {mobileTab === 'code' && editorPane}
            {mobileTab === 'console' && consolePane}
          </div>
        </>
      ) : (
        <div ref={desktopRef} className="flex min-h-0 flex-1">
          <div style={{ width: leftWidth }} className="flex min-h-0 shrink-0 flex-col bg-panel">
            {questionPane}
          </div>
          <PaneResizer
            orientation="vertical"
            value={leftWidth}
            min={MIN_LEFT}
            max={maxLeft}
            onChange={setLeftWidth}
            label="Resize question pane"
          />
          <div ref={centerRef} className="flex min-h-0 min-w-0 flex-1 flex-col">
            <div className="flex min-h-0 flex-1 flex-col bg-panel">{editorPane}</div>
            <PaneResizer
              orientation="horizontal"
              value={consoleHeight}
              min={MIN_CONSOLE}
              max={maxConsole}
              onChange={setConsoleHeight}
              label="Resize console pane"
            />
            <div style={{ height: consoleHeight }} className="flex min-h-0 shrink-0 flex-col bg-panel">
              {consolePane}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
