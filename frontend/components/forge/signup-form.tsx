'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Field, FormStatus, inputClass } from './field'

const ROLL_PATTERN = /^[0-9]{2}[A-Z]{2}[0-9]{3}$/

const DEPARTMENTS = ['Computer Science', 'Electronics', 'Mechanical', 'Civil']
const SEMESTERS = ['Semester 5', 'Semester 6', 'Semester 7', 'Semester 8']

type FieldErrors = Partial<Record<'name' | 'roll' | 'password' | 'confirm', string>>

export function SignupForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [roll, setRoll] = useState('')
  const [department, setDepartment] = useState(DEPARTMENTS[0])
  const [semester, setSemester] = useState(SEMESTERS[1])
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [success, setSuccess] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const rollRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)
  const confirmRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!success) return
    const timer = window.setTimeout(() => router.push('/login'), 600)
    return () => window.clearTimeout(timer)
  }, [success, router])

  function clearError(field: keyof FieldErrors) {
    setErrors((previous) => {
      if (!previous[field]) return previous
      const next = { ...previous }
      delete next[field]
      return next
    })
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSuccess(null)
    const normalizedRoll = roll.trim().toUpperCase()
    const nextErrors: FieldErrors = {}
    if (!name.trim()) nextErrors.name = 'Enter your full name.'
    if (!ROLL_PATTERN.test(normalizedRoll)) nextErrors.roll = 'Roll number should look like 21CS042.'
    if (password.length < 8) nextErrors.password = 'Password needs at least 8 characters.'
    if (password !== confirm) nextErrors.confirm = 'Passwords do not match.'
    setErrors(nextErrors)
    if (nextErrors.name) {
      nameRef.current?.focus()
      return
    }
    if (nextErrors.roll) {
      rollRef.current?.focus()
      return
    }
    if (nextErrors.password) {
      passwordRef.current?.focus()
      return
    }
    if (nextErrors.confirm) {
      confirmRef.current?.focus()
      return
    }
    setSuccess(`Account created for ${normalizedRoll} (mock).`)
  }

  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-wider text-muted">new account</p>
      <h1 className="mt-2 text-[26px] font-semibold leading-tight tracking-tight text-text">Create account</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-muted">
        Set up your lab profile to track solved questions across papers.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-7 flex flex-col gap-5">
        <Field id="name" label="Full name" error={errors.name}>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            placeholder="Aarav Rao"
            value={name}
            onChange={(event) => {
              setName(event.target.value)
              clearError('name')
            }}
            ref={nameRef}
            aria-invalid={errors.name ? true : undefined}
            aria-describedby={errors.name ? 'name-error' : undefined}
            className={inputClass}
          />
        </Field>

        <Field id="roll" label="Roll number" hint="e.g. 21CS042" error={errors.roll}>
          <input
            id="roll"
            name="roll"
            type="text"
            autoComplete="off"
            placeholder="21CS042"
            value={roll}
            onChange={(event) => {
              setRoll(event.target.value.toUpperCase())
              clearError('roll')
            }}
            ref={rollRef}
            aria-invalid={errors.roll ? true : undefined}
            aria-describedby={errors.roll ? 'roll-error' : undefined}
            className={cn(inputClass, 'font-mono uppercase tracking-wide')}
          />
        </Field>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Field id="department" label="Department">
            <select
              id="department"
              name="department"
              value={department}
              onChange={(event) => setDepartment(event.target.value)}
              className={inputClass}
            >
              {DEPARTMENTS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>

          <Field id="semester" label="Semester">
            <select
              id="semester"
              name="semester"
              value={semester}
              onChange={(event) => setSemester(event.target.value)}
              className={inputClass}
            >
              {SEMESTERS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field id="password" label="Password" hint="8+ characters" error={errors.password}>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="••••••••"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                clearError('password')
              }}
              ref={passwordRef}
              aria-invalid={errors.password ? true : undefined}
              aria-describedby={errors.password ? 'password-error' : undefined}
              className={cn(inputClass, 'pr-10')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              aria-pressed={showPassword}
              className="absolute right-1 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
            >
              {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
            </button>
          </div>
        </Field>

        <Field id="confirm" label="Confirm password" error={errors.confirm}>
          <input
            id="confirm"
            name="confirm"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="••••••••"
            value={confirm}
            onChange={(event) => {
              setConfirm(event.target.value)
              clearError('confirm')
            }}
            ref={confirmRef}
            aria-invalid={errors.confirm ? true : undefined}
            aria-describedby={errors.confirm ? 'confirm-error' : undefined}
            className={inputClass}
          />
        </Field>

        {success && <FormStatus tone="ok" message={success} />}

        <Button type="submit" size="lg" className="mt-1 w-full">
          Create account
          <ArrowRight size={18} strokeWidth={1.5} />
        </Button>
      </form>

      <p className="mt-6 text-[13px] text-muted">
        Already have an account?{' '}
        <Link href="/login" className="font-medium text-accent-text underline-offset-4 hover:underline">
          Log in
        </Link>
      </p>

      <p className="mt-8 border-t border-border pt-4 font-mono text-[11px] leading-relaxed text-muted">
        Frontend preview · mock data only · no credentials are stored
      </p>
    </div>
  )
}
