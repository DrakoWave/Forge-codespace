'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Eye, EyeOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { Field, FormStatus, inputClass } from './field'

type FieldErrors = Partial<Record<'name' | 'password', string>>

export function LoginForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [success, setSuccess] = useState<string | null>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!success) return
    const timer = window.setTimeout(() => router.push('/papers'), 600)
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
    const nextErrors: FieldErrors = {}
    if (!name.trim()) nextErrors.name = 'Enter your name to continue.'
    if (!password) nextErrors.password = 'Enter your lab password.'
    setErrors(nextErrors)
    if (nextErrors.name) {
      nameRef.current?.focus()
      return
    }
    if (nextErrors.password) {
      passwordRef.current?.focus()
      return
    }
    setSuccess(`Signed in as ${name.trim()} (mock session).`)
  }

  return (
    <div>
      <p className="font-mono text-[11px] uppercase tracking-wider text-muted">welcome back</p>
      <h1 className="mt-2 text-[26px] font-semibold leading-tight tracking-tight text-text">Log in</h1>
      <p className="mt-2 text-[14px] leading-relaxed text-muted">
        Pick up where you left off. Your progress is saved per paper.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-7 flex flex-col gap-5">
        <Field id="name" label="Name" error={errors.name}>
          <input
            id="name"
            name="name"
            type="text"
            autoComplete="username"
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

        <Field id="password" label="Password" error={errors.password}>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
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

        {success && <FormStatus tone="ok" message={success} />}

        <Button type="submit" size="lg" className="mt-1 w-full">
          Log in
          <ArrowRight size={18} strokeWidth={1.5} />
        </Button>
      </form>

      <p className="mt-6 text-[13px] text-muted">
        New to FORGE?{' '}
        <Link href="/signup" className="font-medium text-accent-text underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>

      <p className="mt-8 border-t border-border pt-4 font-mono text-[11px] leading-relaxed text-muted">
        Frontend preview · mock data only · no credentials are checked
      </p>
    </div>
  )
}
