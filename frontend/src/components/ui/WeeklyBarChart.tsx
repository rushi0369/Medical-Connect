import type { WeeklyOrderPoint } from '../../types/dashboard'

interface WeeklyBarChartProps {
  data: WeeklyOrderPoint[]
}

const FALLBACK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

/** Rounded pill bar chart styled in the Botanical Deep Forest & Sage palette. */
export function WeeklyBarChart({ data }: WeeklyBarChartProps) {
  const points =
    data.length > 0
      ? data
      : FALLBACK_DAYS.map((day) => ({ date: day, day, count: 0 }))

  const maxCount = Math.max(...points.map((p) => p.count), 1)
  const peakIndex = points.reduce(
    (best, point, index) => (point.count > points[best].count ? index : best),
    0,
  )
  const hasAnyOrders = points.some((p) => p.count > 0)

  return (
    <div className="flex h-44 items-end justify-between gap-2 pt-7 sm:gap-3">
      {points.map((point, index) => {
        const ratio = hasAnyOrders ? point.count / maxCount : 0
        const heightPercent = point.count > 0 ? Math.max(22, Math.round(ratio * 100)) : 16
        const isPeak = hasAnyOrders && index === peakIndex

        return (
          <div key={point.date} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
            <div className="relative flex h-full w-full max-w-10 items-end">
              {isPeak && (
                <span className="absolute -top-7 left-1/2 -translate-x-1/2 rounded-md bg-primary px-1.5 py-0.5 font-heading text-[11px] font-bold text-white tabular-nums shadow-xs">
                  {point.count}
                </span>
              )}
              {!isPeak && point.count > 0 && (
                <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded bg-surface-muted px-1.5 py-0.5 text-[10px] font-semibold text-text opacity-0 tabular-nums transition-opacity duration-150 group-hover:opacity-100">
                  {point.count}
                </span>
              )}
              <div
                style={{ height: `${heightPercent}%` }}
                className={`w-full rounded-full transition-all duration-300 ${
                  isPeak
                    ? 'bg-primary shadow-xs'
                    : point.count > 0
                    ? 'bg-primary-medium hover:bg-primary-dark'
                    : 'bg-primary-light/45'
                }`}
                title={`${point.day}: ${point.count} ${point.count === 1 ? 'order' : 'orders'}`}
              />
            </div>
            <span
              className={`text-xs font-medium ${isPeak ? 'font-bold text-primary' : 'text-text-muted'}`}
            >
              {point.day}
            </span>
          </div>
        )
      })}
    </div>
  )
}
