import { cn } from '@/lib/utils'

export const inputClass =
  'h-10 w-full rounded-md border border-border bg-panel px-3 text-sm text-text placeholder:text-muted/60 outline-none transition-colors focus-visible:border-teal focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal/25'

export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string
  label: string
  hint?: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-text">
          {label}
        </label>
        {hint && <span className="font-mono text-[11px] text-muted">{hint}</span>}
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-[12px] leading-snug text-error-text">
          {error}
        </p>
      )}
    </div>
  )
}

export function FormStatus({
  tone,
  message,
}: {
  tone: 'error' | 'ok'
  message: string
}) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex items-center gap-2 text-[13px]',
        tone === 'error' ? 'text-error-text' : 'text-success-text'
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-1.5 shrink-0 rounded-full', tone === 'error' ? 'bg-error' : 'bg-success')}
      />
      {message}
    </p>
  )
}
