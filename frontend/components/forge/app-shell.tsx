import { IconRail } from './icon-rail'
import { TopBar } from './top-bar'

export function AppShell({
  active = 'papers',
  exam = null,
  children,
}: {
  active?: string
  exam?: { paperId: string; durationMinutes?: number } | null
  children: React.ReactNode
}) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg">
      <TopBar variant="app" exam={exam} />
      <div className="flex min-h-0 flex-1">
        <IconRail active={active} />
        <main className="dot-grid min-w-0 flex-1 overflow-y-auto">{children}</main>
      </div>
    </div>
  )
}
