import { loader } from '@monaco-editor/react'
import type * as Monaco from 'monaco-editor'

const MONACO_VERSION = '0.55.1'
const VS_PATH = `https://cdn.jsdelivr.net/npm/monaco-editor@${MONACO_VERSION}/min/vs`

type AmdRequire = {
  config: (config: { paths: Record<string, string> }) => void
  (deps: string[], onLoad: (loaded: unknown) => void, onError: (error: unknown) => void): void
}

declare global {
  interface Window {
    monaco?: typeof Monaco
  }
}

function getAmdRequire(): AmdRequire | undefined {
  return (window as unknown as { require?: AmdRequire }).require
}

let pending: Promise<typeof Monaco> | null = null

/**
 * Loads Monaco from the CDN with a retryable path. @monaco-editor/react's own
 * loader caches a rejected promise forever, so a failed load could never be
 * retried; here a failed attempt clears the pending promise and the next call
 * injects a fresh loader script and hands the resolved instance to the library
 * through loader.config({ monaco }).
 */
export function loadMonaco(): Promise<typeof Monaco> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Monaco Editor can only load in the browser'))
  }

  if (window.monaco?.editor) {
    loader.config({ monaco: window.monaco })
    return Promise.resolve(window.monaco)
  }

  if (pending) return pending

  pending = new Promise<typeof Monaco>((resolve, reject) => {
    const finish = (monaco: typeof Monaco) => {
      window.monaco = monaco
      loader.config({ monaco })
      resolve(monaco)
    }

    const fail = (error: Error) => {
      pending = null
      reject(error)
    }

    const loadEditor = () => {
      const amdRequire = getAmdRequire()
      if (!amdRequire) {
        fail(new Error('Monaco AMD loader is unavailable'))
        return
      }
      amdRequire.config({ paths: { vs: VS_PATH } })
      amdRequire(
        ['vs/editor/editor.main'],
        (loaded) => {
          const monaco = (loaded as { m?: typeof Monaco }).m ?? (loaded as typeof Monaco)
          finish(monaco)
        },
        (error) => {
          fail(error instanceof Error ? error : new Error('Failed to load Monaco Editor'))
        }
      )
    }

    if (getAmdRequire()) {
      loadEditor()
      return
    }

    const existing = document.querySelector<HTMLScriptElement>('script[data-forge-monaco-loader]')
    if (existing) {
      existing.addEventListener('load', loadEditor, { once: true })
      existing.addEventListener(
        'error',
        () => fail(new Error('Failed to load the Monaco loader script')),
        { once: true }
      )
      return
    }

    const script = document.createElement('script')
    script.src = `${VS_PATH}/loader.js`
    script.async = true
    script.dataset.forgeMonacoLoader = 'true'
    script.onload = () => loadEditor()
    script.onerror = () => {
      script.remove()
      fail(new Error('Failed to load the Monaco loader script'))
    }
    document.head.appendChild(script)
  })

  return pending
}
