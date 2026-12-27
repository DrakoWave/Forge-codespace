export function EditorSkeleton() {
  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-panel p-4" role="status" aria-live="polite">
      <span className="sr-only">Loading code editor</span>
      <div aria-hidden="true" className="flex flex-col gap-2.5">
        {[72, 48, 88, 60, 36, 80, 52, 64].map((width, index) => (
          <div key={index} className="flex items-center gap-3">
            <span className="h-3 w-5 shrink-0 animate-pulse rounded-sm bg-surface" />
            <span
              className="h-3 animate-pulse rounded-sm bg-surface"
              style={{ width: `${width}%`, marginLeft: index % 3 === 1 ? 16 : 0 }}
            />
          </div>
        ))}
      </div>
    </div>
  )
}

export function WorkspaceSkeleton() {
  return (
    <div className="flex h-full min-h-0 flex-col" role="status" aria-live="polite">
      <span className="sr-only">Loading workspace</span>
      <div
        aria-hidden="true"
        className="flex h-11 shrink-0 items-center justify-between border-b border-border bg-panel px-3"
      >
        <span className="h-3 w-48 animate-pulse rounded-sm bg-surface" />
        <span className="h-7 w-36 animate-pulse rounded-md bg-surface" />
      </div>
      <div aria-hidden="true" className="flex min-h-0 flex-1">
        <div className="hidden w-[280px] shrink-0 flex-col gap-3 border-r border-border bg-panel p-3 sm:flex">
          <span className="h-3 w-40 animate-pulse rounded-sm bg-surface" />
          <span className="h-9 w-full animate-pulse rounded-md bg-surface" />
          <span className="h-5 w-2/3 animate-pulse rounded-sm bg-surface" />
          <span className="h-3 w-full animate-pulse rounded-sm bg-surface" />
          <span className="h-3 w-5/6 animate-pulse rounded-sm bg-surface" />
          <span className="h-24 w-full animate-pulse rounded-md bg-surface" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col bg-panel">
            <div className="flex h-10 shrink-0 items-center gap-2 border-b border-border bg-rail px-3">
              <span className="h-3 w-20 animate-pulse rounded-sm bg-surface" />
            </div>
            <div className="flex h-8 shrink-0 items-center border-b border-border px-3">
              <span className="h-3 w-48 animate-pulse rounded-sm bg-surface" />
            </div>
            <div className="flex min-h-11 shrink-0 items-center gap-2 border-b border-border px-2 py-1.5">
              <span className="h-7 w-20 animate-pulse rounded-md bg-surface" />
              <span className="h-7 w-24 animate-pulse rounded-md bg-surface" />
              <span className="ml-auto h-7 w-40 animate-pulse rounded-md bg-surface" />
            </div>
            <div className="min-h-0 flex-1 p-4">
              <div className="flex flex-col gap-2.5">
                {[72, 48, 88, 60, 36, 80].map((width, index) => (
                  <span
                    key={index}
                    className="h-3 animate-pulse rounded-sm bg-surface"
                    style={{ width: `${width}%` }}
                  />
                ))}
              </div>
            </div>
          </div>
          <div className="h-px shrink-0 bg-border" />
          <div className="h-[200px] shrink-0 bg-panel p-3">
            <span className="h-3 w-24 animate-pulse rounded-sm bg-surface" />
          </div>
        </div>
      </div>
    </div>
  )
}
