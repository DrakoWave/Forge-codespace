import { EditorMock } from './editor-mock'
import { TopBar } from './top-bar'

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <TopBar variant="auth" homeHref="/login" />
      <div className="grid min-w-0 flex-1 grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)]">
        <div className="order-2 flex min-h-[300px] min-w-0 border-t border-border lg:order-1 lg:min-h-0 lg:border-r lg:border-t-0">
          <EditorMock />
        </div>
        <div className="dot-grid order-1 flex min-w-0 items-center lg:order-2">
          <div className="w-full min-w-0 max-w-[520px] px-6 py-10 sm:px-10 lg:px-12 lg:py-16">
            <div className="glass-card rounded-lg p-6 sm:p-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
