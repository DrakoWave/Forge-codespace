export function PapersListSkeleton() {
  return (
    <div className="flex h-full min-h-0" role="status" aria-live="polite">
      <span className="sr-only">Loading papers</span>
      <div
        aria-hidden="true"
        className="hidden w-[264px] shrink-0 flex-col border-r border-border bg-panel lg:flex"
      >
        <div className="flex h-10 shrink-0 items-center justify-between border-b border-border pl-3 pr-1.5">
          <span className="h-3 w-16 animate-pulse rounded-sm bg-surface" />
          <span className="size-7 animate-pulse rounded-md bg-surface" />
        </div>
        <div className="flex flex-col gap-2 p-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="flex items-center gap-2">
              <span className="size-4 shrink-0 animate-pulse rounded-sm bg-surface" />
              <span className="h-3 flex-1 animate-pulse rounded-sm bg-surface" />
              <span className="h-3 w-4 shrink-0 animate-pulse rounded-sm bg-surface" />
            </div>
          ))}
        </div>
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div aria-hidden="true" className="flex h-10 shrink-0 items-stretch border-b border-border bg-rail">
          <div className="flex w-10 shrink-0 items-center justify-center border-r border-border">
            <span className="size-4 animate-pulse rounded-sm bg-surface" />
          </div>
          <div className="flex items-center gap-2 px-3">
            <span className="h-3 w-16 animate-pulse rounded-sm bg-surface" />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col gap-4 px-3 pb-5 pt-5 sm:flex-row sm:items-end sm:justify-between sm:px-6 sm:pb-6 sm:pt-7">
            <div className="min-w-0">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">papers / index</p>
              <h1 className="mt-1.5 text-[22px] font-semibold leading-tight tracking-tight text-text sm:text-[26px]">
                Papers
              </h1>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                Lab papers and question sets for the active semester.
              </p>
            </div>
            <div aria-hidden="true" className="w-full sm:w-60 sm:shrink-0">
              <div className="flex items-baseline justify-between">
                <span className="h-3 w-24 animate-pulse rounded-sm bg-surface" />
                <span className="h-3 w-12 animate-pulse rounded-sm bg-surface" />
              </div>
              <div className="mt-2 h-1.5 animate-pulse rounded-full bg-surface" />
            </div>
          </div>

          <div aria-hidden="true" className="flex flex-col gap-2.5 px-3 pb-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span className="h-8 w-full animate-pulse rounded-md bg-surface sm:w-64" />
            <span className="h-3 w-24 animate-pulse rounded-sm bg-surface" />
          </div>

          <div aria-hidden="true" className="px-3 pb-8 sm:px-6">
            <ul className="glass-card divide-y divide-border overflow-hidden rounded-lg">
              {Array.from({ length: 6 }).map((_, index) => (
                <li key={index} className="flex gap-3 px-3 py-3.5 sm:px-4">
                  <span className="mt-0.5 size-[18px] shrink-0 animate-pulse rounded-sm bg-surface md:mt-0" />
                  <div className="min-w-0 flex-1">
                    <span className="block h-[18px] w-2/3 animate-pulse rounded-sm bg-surface" />
                    <div className="mt-1.5 flex items-center gap-2">
                      <span className="h-[18px] w-14 animate-pulse rounded-sm bg-surface" />
                      <span className="h-3 w-20 animate-pulse rounded-sm bg-surface" />
                    </div>
                    <div className="mt-2.5 flex items-center gap-2.5 md:hidden">
                      <span className="h-1 flex-1 animate-pulse rounded-full bg-surface" />
                      <span className="h-3 w-16 shrink-0 animate-pulse rounded-sm bg-surface" />
                    </div>
                  </div>
                  <div className="hidden w-40 shrink-0 md:block">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="h-3 w-16 animate-pulse rounded-sm bg-surface" />
                      <span className="h-3 w-8 animate-pulse rounded-sm bg-surface" />
                    </div>
                    <div className="mt-2 h-1 animate-pulse rounded-full bg-surface" />
                  </div>
                  <span className="mt-0.5 hidden size-4 shrink-0 animate-pulse rounded-sm bg-surface md:mt-0 md:block" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export function PaperDetailSkeleton() {
  return (
    <div
      className="mx-auto w-full max-w-[920px] px-3 py-5 sm:px-6 sm:py-8"
      role="status"
      aria-live="polite"
    >
      <span className="sr-only">Loading paper</span>
      <div aria-hidden="true">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="h-3 w-12 animate-pulse rounded-sm bg-surface" />
          <span className="h-3 w-2 animate-pulse rounded-sm bg-surface" />
          <span className="h-3 w-10 animate-pulse rounded-sm bg-surface" />
          <span className="h-3 w-2 animate-pulse rounded-sm bg-surface" />
          <span className="h-3 w-24 animate-pulse rounded-sm bg-surface" />
        </div>

        <div className="mt-5 flex flex-col gap-5 sm:mt-6 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
          <div className="min-w-0 flex-1">
            <span className="block h-8 w-3/4 animate-pulse rounded-sm bg-surface" />
            <div className="mt-3 flex flex-wrap items-center gap-2.5">
              <span className="h-5 w-20 animate-pulse rounded-sm bg-surface" />
              <span className="h-3 w-20 animate-pulse rounded-sm bg-surface" />
              <span className="h-3 w-14 animate-pulse rounded-sm bg-surface" />
            </div>
          </div>
          <div className="w-full sm:w-64 sm:shrink-0">
            <div className="flex items-baseline justify-between">
              <span className="h-3 w-24 animate-pulse rounded-sm bg-surface" />
              <span className="h-3 w-8 animate-pulse rounded-sm bg-surface" />
            </div>
            <div className="mt-2 h-1.5 animate-pulse rounded-full bg-surface" />
          </div>
        </div>

        <div className="glass-card mt-6 overflow-hidden rounded-lg sm:mt-8">
          <div className="flex h-10 items-center gap-4 border-b border-border bg-rail px-4">
            <span className="h-3 w-4 animate-pulse rounded-sm bg-surface" />
            <span className="h-3 w-16 animate-pulse rounded-sm bg-surface" />
            <span className="ml-auto hidden h-3 w-10 animate-pulse rounded-sm bg-surface sm:block" />
            <span className="hidden h-3 w-14 animate-pulse rounded-sm bg-surface sm:block" />
          </div>
          <ul className="divide-y divide-border">
            {Array.from({ length: 6 }).map((_, index) => (
              <li key={index} className="flex items-start gap-4 px-4 py-3">
                <span className="h-3 w-5 shrink-0 animate-pulse rounded-sm bg-surface" />
                <span className="h-4 flex-1 animate-pulse rounded-sm bg-surface" />
                <span className="hidden h-3 w-6 shrink-0 animate-pulse rounded-sm bg-surface sm:block" />
                <span className="hidden h-3 w-16 shrink-0 animate-pulse rounded-sm bg-surface sm:block" />
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4">
          <span className="h-3 w-16 animate-pulse rounded-sm bg-surface" />
          <span className="h-3 w-20 animate-pulse rounded-sm bg-surface" />
          <span className="h-3 w-20 animate-pulse rounded-sm bg-surface" />
        </div>
      </div>
    </div>
  )
}
