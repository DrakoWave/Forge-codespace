import type { LanguageId } from './papers'

/**
 * Execution seam. The workspace only talks to runCode() and submitCode();
 * replace the stub bodies with calls to the judge API without touching the UI.
 *
 * Stub triggers, so every console state can be exercised:
 * - code containing COMPILE_ERROR, #error or "syntax error" -> compile error
 * - code containing `while true`, `while (1)`, `for (;;)` or `sleep 999` -> timeout
 * - code still containing TODO -> empty output / failing tests
 * - code containing PASS_ALL or ACCEPTED -> all tests pass
 */

export type RunRequest = {
  language: LanguageId
  code: string
  stdin: string
}

export type RunResult =
  | { status: 'ok'; stdout: string; stderr: string; timeMs: number }
  | { status: 'compile-error'; message: string; timeMs: number }
  | { status: 'timeout'; timeMs: number }
  | { status: 'runtime-error'; message: string; timeMs: number }

export type SubmitTest = {
  id: string
  label: string
  input: string
  expected: string
}

export type SubmitRequest = {
  questionId: string
  language: LanguageId
  code: string
  tests: SubmitTest[]
  hiddenCount: number
}

export type TestOutcome = {
  id: string
  label: string
  status: 'passed' | 'failed' | 'error' | 'timeout'
  expected: string
  actual: string
  timeMs: number
}

export type SubmitResult = {
  verdict: 'accepted' | 'wrong-answer' | 'compile-error' | 'timeout'
  passed: number
  total: number
  timeMs: number
  tests: TestOutcome[]
  hidden: { passed: number; total: number }
  compileError?: string
}

const COMPILE_ERROR = /COMPILE_ERROR|#error|syntax error/i
const TIMEOUT = /while\s*(?:true|\(1\)|1\b)|for\s*\(\s*;\s*;\s*\)|sleep\s+999|TIMEOUT/i
const FORCE_ACCEPTED = /PASS_ALL|ACCEPTED/

const CANNED_STDOUT: Record<LanguageId, string> = {
  bash: 'moved: report.pdf -> documents/\nmoved: photo.png -> images/\nmoved: notes.txt -> documents/\nmoved: backup.zip -> archives/\n',
  c: '2.00 3.00\n',
  python: 'live is lab forge\n',
  java: '21CS042 Aarav 88\n',
  sql: 'Aarav | DBMS | 92\nMeera | DBMS | 88\nKabir | OS | 81\n',
}

const COMPILE_MESSAGES: Record<LanguageId, string> = {
  bash: "main.sh: line 7: syntax error near unexpected token `done'",
  c: "main.c: In function 'main':\nmain.c:6:5: error: expected ';' before 'return'",
  python: "  File \"main.py\", line 4\n    print(result\n          ^\nSyntaxError: '(' was never closed",
  java: "Main.java:5: error: ';' expected\n        System.out.println(result)\n                                  ^",
  sql: 'ERROR: syntax error at or near "FORM" (line 1)',
}

function wait(ms: number) {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms)
  })
}

function stubDelay() {
  return 600 + Math.floor(Math.random() * 300)
}

function wrongOutput(expected: string) {
  const lines = expected.split('\n')
  if (lines.length > 1) return lines.slice(0, -1).join('\n')
  return `${expected} `
}

export async function runCode({ language, code }: RunRequest): Promise<RunResult> {
  const timeMs = stubDelay()
  await wait(timeMs)

  if (COMPILE_ERROR.test(code)) {
    return { status: 'compile-error', message: COMPILE_MESSAGES[language], timeMs }
  }
  if (TIMEOUT.test(code)) {
    return { status: 'timeout', timeMs: 2000 }
  }
  if (code.includes('TODO')) {
    return { status: 'ok', stdout: '', stderr: '', timeMs }
  }
  return { status: 'ok', stdout: CANNED_STDOUT[language], stderr: '', timeMs }
}

export async function submitCode({ language, code, tests, hiddenCount }: SubmitRequest): Promise<SubmitResult> {
  const timeMs = stubDelay()
  await wait(timeMs)
  const total = tests.length + hiddenCount

  if (COMPILE_ERROR.test(code)) {
    return {
      verdict: 'compile-error',
      passed: 0,
      total,
      timeMs,
      tests: tests.map((test) => ({
        id: test.id,
        label: test.label,
        status: 'error',
        expected: test.expected,
        actual: '',
        timeMs: 0,
      })),
      hidden: { passed: 0, total: hiddenCount },
      compileError: COMPILE_MESSAGES[language],
    }
  }

  if (TIMEOUT.test(code)) {
    return {
      verdict: 'timeout',
      passed: 0,
      total,
      timeMs: 2000,
      tests: tests.map((test) => ({
        id: test.id,
        label: test.label,
        status: 'timeout',
        expected: test.expected,
        actual: '',
        timeMs: 2000,
      })),
      hidden: { passed: 0, total: hiddenCount },
    }
  }

  if (code.includes('TODO')) {
    return {
      verdict: 'wrong-answer',
      passed: 0,
      total,
      timeMs,
      tests: tests.map((test, index) => ({
        id: test.id,
        label: test.label,
        status: 'failed',
        expected: test.expected,
        actual: '',
        timeMs: 36 + index * 11,
      })),
      hidden: { passed: 0, total: hiddenCount },
    }
  }

  const forceAccepted = FORCE_ACCEPTED.test(code)
  const outcomes: TestOutcome[] = tests.map((test, index) => {
    const passed = forceAccepted || index < tests.length - 1
    return {
      id: test.id,
      label: test.label,
      status: passed ? 'passed' : 'failed',
      expected: test.expected,
      actual: passed ? test.expected : wrongOutput(test.expected),
      timeMs: 38 + index * 14,
    }
  })
  const visiblePassed = outcomes.filter((outcome) => outcome.status === 'passed').length
  const passed = visiblePassed + hiddenCount

  return {
    verdict: passed === total ? 'accepted' : 'wrong-answer',
    passed,
    total,
    timeMs,
    tests: outcomes,
    hidden: { passed: hiddenCount, total: hiddenCount },
  }
}
