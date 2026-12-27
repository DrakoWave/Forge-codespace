import { Coffee, Database, FileCode, FileCode2, SquareTerminal, type LucideIcon } from 'lucide-react'
import type { LanguageId } from '@/lib/papers'
import { cn } from '@/lib/utils'

const ICONS: Record<LanguageId, LucideIcon> = {
  bash: SquareTerminal,
  c: FileCode,
  python: FileCode2,
  java: Coffee,
  sql: Database,
}

export function LanguageIcon({
  language,
  size = 18,
  className,
}: {
  language: LanguageId
  size?: number
  className?: string
}) {
  const Icon = ICONS[language]
  return <Icon size={size} strokeWidth={1.5} aria-hidden="true" className={cn('shrink-0', className)} />
}
