'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import type { BeforeMount, OnMount } from '@monaco-editor/react'
import { RotateCw, TriangleAlert } from 'lucide-react'
import type { LanguageId } from '@/lib/papers'
import { MONACO_LANGUAGES } from '@/lib/workspace'
import { Button } from '@/components/ui/button'
import { loadMonaco } from './load-monaco'
import { FORGE_DARK_THEME, FORGE_LIGHT_THEME } from './monaco-themes'
import { EditorSkeleton } from './workspace-skeleton'

const Editor = dynamic(() => import('@monaco-editor/react').then((mod) => mod.default), {
  ssr: false,
  loading: () => <EditorSkeleton />,
})

type CodeEditorProps = {
  language: LanguageId
  fileName: string
  path: string
  value: string
  onChange: (value: string) => void
  fontSize: number
  onCursorChange: (position: { line: number; column: number }) => void
}

export function CodeEditor({
  language,
  fileName,
  path,
  value,
  onChange,
  fontSize,
  onCursorChange,
}: CodeEditorProps) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [theme, setTheme] = useState<'forge-dark' | 'forge-light'>('forge-dark')
  const cursorSubRef = useRef<{ dispose: () => void } | null>(null)

  useEffect(() => {
    const readTheme = () =>
      setTheme(document.documentElement.dataset.theme === 'light' ? 'forge-light' : 'forge-dark')
    readTheme()
    const observer = new MutationObserver(readTheme)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    let cancelled = false
    let settled = false
    setStatus('loading')
    const timeout = window.setTimeout(() => {
      if (settled || cancelled) return
      settled = true
      setStatus('error')
    }, 15000)

    loadMonaco().then(
      () => {
        if (settled || cancelled) return
        settled = true
        window.clearTimeout(timeout)
        setStatus('ready')
      },
      () => {
        if (settled || cancelled) return
        settled = true
        window.clearTimeout(timeout)
        setStatus('error')
      }
    )

    return () => {
      cancelled = true
      window.clearTimeout(timeout)
    }
  }, [])

  useEffect(() => {
    return () => {
      cursorSubRef.current?.dispose()
      cursorSubRef.current = null
    }
  }, [])

  const handleBeforeMount = useCallback<BeforeMount>((monaco) => {
    monaco.editor.defineTheme('forge-dark', FORGE_DARK_THEME)
    monaco.editor.defineTheme('forge-light', FORGE_LIGHT_THEME)
  }, [])

  const handleMount = useCallback<OnMount>(
    (editor) => {
      cursorSubRef.current?.dispose()
      const position = editor.getPosition()
      if (position) onCursorChange({ line: position.lineNumber, column: position.column })
      cursorSubRef.current = editor.onDidChangeCursorPosition((event) => {
        onCursorChange({ line: event.position.lineNumber, column: event.position.column })
      })
    },
    [onCursorChange]
  )

  if (status === 'loading') {
    return <EditorSkeleton />
  }

  if (status === 'error') {
    return (
      <div
        role="alert"
        className="flex h-full flex-col items-center justify-center gap-3 bg-panel px-6 text-center"
      >
        <TriangleAlert size={20} strokeWidth={1.5} aria-hidden="true" className="text-error" />
        <div>
          <p className="text-[14px] font-medium text-text">Editor failed to load</p>
          <p className="mt-1 text-[13px] leading-relaxed text-muted">
            Monaco Editor could not be loaded. Check your connection and try again.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
          <RotateCw size={16} strokeWidth={1.5} />
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="h-full w-full focus-within:outline-2 focus-within:outline-offset-[-2px] focus-within:outline-teal">
      <Editor
        height="100%"
        path={path}
        language={MONACO_LANGUAGES[language]}
        value={value}
        theme={theme}
        beforeMount={handleBeforeMount}
        onMount={handleMount}
        onChange={(next) => onChange(next ?? '')}
        loading={<EditorSkeleton />}
        options={{
          fontSize,
          fontFamily: 'var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, monospace',
          fontLigatures: true,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          automaticLayout: true,
          tabSize: language === 'python' ? 4 : 2,
          insertSpaces: true,
          padding: { top: 12, bottom: 12 },
          renderLineHighlight: 'line',
          lineNumbersMinChars: 3,
          glyphMargin: false,
          folding: true,
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          cursorSmoothCaretAnimation: 'on',
          scrollbar: { verticalScrollbarSize: 10, horizontalScrollbarSize: 10, useShadows: false },
          overviewRulerLanes: 0,
          hideCursorInOverviewRuler: true,
          overviewRulerBorder: false,
          fixedOverflowWidgets: true,
          ariaLabel: `Code editor for ${fileName}`,
          wordWrap: 'off',
          bracketPairColorization: { enabled: false },
          guides: { indentation: true, bracketPairs: false },
        }}
      />
    </div>
  )
}
