interface LoadingStateProps {
  label?: string
  fullPage?: boolean
}

function SkeletonCard() {
  return (
    <div className="rounded-card border border-border bg-surface p-5 shadow-card">
      <div className="flex items-center gap-3">
        <div className="skeleton-shimmer size-10 shrink-0 rounded-control" />
        <div className="flex-1 space-y-2">
          <div className="skeleton-shimmer h-3.5 w-2/5 rounded-md" />
          <div className="skeleton-shimmer h-5 w-1/3 rounded-md" />
        </div>
      </div>
      <div className="mt-4 space-y-2">
        <div className="skeleton-shimmer h-3 w-full rounded-md" />
        <div className="skeleton-shimmer h-3 w-4/5 rounded-md" />
      </div>
    </div>
  )
}

export function LoadingState({ label = 'Loading...', fullPage = false }: LoadingStateProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className={
        fullPage
          ? 'mx-auto flex min-h-dvh w-full max-w-5xl flex-col justify-center gap-4 px-4 py-8'
          : 'space-y-4 py-2'
      }
    >
      <span className="sr-only">{label}</span>
      <div className="grid gap-4 sm:grid-cols-2">
        <SkeletonCard />
        <SkeletonCard />
      </div>
      {fullPage && <SkeletonCard />}
    </div>
  )
}
