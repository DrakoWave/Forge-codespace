import { cn } from '@/lib/utils'

export function ForgeMark({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <path d="M2 6h20v3.2h-4.2l-1.6 5H7.8l-1.6-5H2V6Z" fill="var(--teal)" />
      <rect x="7" y="14.2" width="10" height="2.4" rx="0.6" fill="var(--teal)" />
      <rect x="5" y="17.8" width="14" height="2.6" rx="0.8" fill="var(--teal)" />
    </svg>
  )
}

export function ForgeLogo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <ForgeMark />
      <span className="text-[15px] font-semibold leading-none tracking-[0.22em] text-text">
        FORGE
      </span>
    </span>
  )
}
