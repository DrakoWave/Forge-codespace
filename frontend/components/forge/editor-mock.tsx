import { FileCode2, FileText, Folder } from 'lucide-react'
import { cn } from '@/lib/utils'

type TokenKind = 'plain' | 'kw' | 'str' | 'com' | 'fn' | 'var' | 'op' | 'flag'
type Token = { text: string; kind?: TokenKind }

const KIND_COLOR: Record<TokenKind, string | undefined> = {
  plain: undefined,
  kw: 'var(--code-keyword)',
  str: 'var(--code-string)',
  com: 'var(--code-comment)',
  fn: 'var(--code-fn)',
  var: 'var(--code-var)',
  op: 'var(--code-op)',
  flag: 'var(--code-string)',
}

const TABS = [
  { name: 'session.sh', icon: FileCode2, active: true },
  { name: 'README.md', icon: FileText, active: false },
  { name: 'env.example', icon: FileText, active: false },
]

const LINES: Token[][] = [
  [{ text: '#!/usr/bin/env bash', kind: 'com' }],
  [{ text: '# forge — lab session bootstrap', kind: 'com' }],
  [
    { text: 'set', kind: 'kw' },
    { text: ' ' },
    { text: '-euo', kind: 'flag' },
    { text: ' ' },
    { text: 'pipefail' },
  ],
  [],
  [
    { text: 'export', kind: 'kw' },
    { text: ' ' },
    { text: 'FORGE_SEMESTER', kind: 'var' },
    { text: '=' },
    { text: '"2026-ODD"', kind: 'str' },
  ],
  [
    { text: 'export', kind: 'kw' },
    { text: ' ' },
    { text: 'FORGE_ROLL', kind: 'var' },
    { text: '=' },
    { text: '"21CS042"', kind: 'str' },
  ],
  [],
  [
    { text: 'if', kind: 'kw' },
    { text: ' ' },
    { text: '[[', kind: 'op' },
    { text: ' ' },
    { text: '!', kind: 'op' },
    { text: ' ' },
    { text: '-d', kind: 'flag' },
    { text: ' ' },
    { text: '"$HOME/.forge"', kind: 'str' },
    { text: ' ' },
    { text: ']];', kind: 'op' },
    { text: ' ' },
    { text: 'then', kind: 'kw' },
  ],
  [
    { text: '  ' },
    { text: 'mkdir', kind: 'fn' },
    { text: ' ' },
    { text: '-p', kind: 'flag' },
    { text: ' ' },
    { text: '"$HOME/.forge"', kind: 'str' },
  ],
  [
    { text: '  ' },
    { text: 'echo', kind: 'fn' },
    { text: ' ' },
    { text: '"workspace initialised"', kind: 'str' },
  ],
  [{ text: 'fi', kind: 'kw' }],
  [],
  [
    { text: 'forge', kind: 'fn' },
    { text: ' ' },
    { text: 'login' },
    { text: ' ' },
    { text: '--semester', kind: 'flag' },
    { text: ' ' },
    { text: '"$FORGE_SEMESTER"', kind: 'str' },
  ],
]

export function EditorMock() {
  return (
    <div className="flex min-h-0 w-full min-w-0 flex-col overflow-hidden bg-panel">
      <div className="flex h-10 shrink-0 items-stretch overflow-x-auto border-b border-border bg-rail">
        {TABS.map((tab) => {
          const Icon = tab.icon
          return (
            <div
              key={tab.name}
              className={cn(
                'relative flex items-center gap-2 border-r border-border px-3',
                tab.active ? 'bg-panel text-text' : 'text-muted'
              )}
            >
              {tab.active && (
                <span className="absolute inset-x-0 top-0 h-0.5 bg-accent" aria-hidden="true" />
              )}
              <Icon
                size={14}
                strokeWidth={1.5}
                className={tab.active ? 'text-accent-text' : 'text-muted'}
              />
              <span className="font-mono text-[12px]">{tab.name}</span>
            </div>
          )
        })}
      </div>

      <div className="flex h-8 shrink-0 items-center gap-1.5 overflow-hidden whitespace-nowrap border-b border-border px-3 font-mono text-[12px] text-muted">
        <Folder size={14} strokeWidth={1.5} />
        <span>forge</span>
        <span className="text-border">/</span>
        <span>lab-01</span>
        <span className="text-border">/</span>
        <span className="text-text">session.sh</span>
      </div>

      <div className="min-h-0 min-w-0 flex-1 overflow-auto py-4 font-mono text-[13px] leading-6">
        {LINES.map((tokens, index) => (
          <div key={index} className="flex hover:bg-surface/50">
            <span className="w-11 shrink-0 select-none pr-4 text-right text-[12px] text-muted/60">
              {index + 1}
            </span>
            <code className="whitespace-pre pr-4">
              {tokens.length === 0
                ? '\u00A0'
                : tokens.map((token, tokenIndex) => (
                    <span
                      key={tokenIndex}
                      style={{ color: KIND_COLOR[token.kind ?? 'plain'] }}
                    >
                      {token.text}
                    </span>
                  ))}
            </code>
          </div>
        ))}
      </div>

      <div className="flex h-7 shrink-0 items-center justify-between gap-2 overflow-hidden whitespace-nowrap border-t border-border bg-rail px-3 font-mono text-[11px] text-muted">
        <span>bash · UTF-8 · LF</span>
        <span>Ln 13, Col 1</span>
      </div>
    </div>
  )
}
