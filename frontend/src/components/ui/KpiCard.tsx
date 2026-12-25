import type { LucideIcon } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router'

export type KpiTone = 'primary' | 'success' | 'warning' | 'danger' | 'info'

interface KpiCardProps {
  label: string
  value: string | number
  fullValueTitle?: string
  deltaText?: string
  deltaTone?: 'positive' | 'negative' | 'neutral' | 'warning'
  hint?: string
  icon: LucideIcon
  tone?: KpiTone
  sparkline?: number[]
  to?: string
}

const ICON_TONES: Record<KpiTone, string> = {
  primary: 'bg-primary-subtle text-primary',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger-text',
  info: 'bg-info-subtle text-info',
}

const SPARK_COLORS: Record<KpiTone, string> = {
  primary: '#2563EB',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#F43F5E',
  info: '#3B82F6',
}

const DELTA_TONES = {
  positive: 'bg-success-subtle text-success',
  negative: 'bg-danger-subtle text-danger-text',
  warning: 'bg-warning-subtle text-warning',
  neutral: 'bg-surface-muted text-text-secondary',
}

const DEFAULT_SERIES: Record<KpiTone, number[]> = {
  primary: [24, 38, 32, 48, 42, 64, 72],
  success: [18, 28, 35, 30, 52, 58, 76],
  warning: [30, 26, 40, 34, 46, 38, 44],
  danger: [45, 38, 42, 30, 35, 28, 24],
  info: [20, 30, 25, 45, 50, 58, 66],
}

export function KpiCard({
  label,
  value,
  fullValueTitle,
  deltaText,
  deltaTone = 'neutral',
  hint,
  icon: Icon,
  tone = 'primary',
  sparkline,
  to,
}: KpiCardProps) {
  const gradientId = useId()
  const series = sparkline && sparkline.length >= 2 ? sparkline : DEFAULT_SERIES[tone]
  const strokeColor = SPARK_COLORS[tone]

  const min = Math.min(...series)
  const max = Math.max(...series)
  const span = max - min || 1
  const width = 96
  const height = 34
  const padY = 4

  const pts = series.map((v, i) => {
    const x = (i / (series.length - 1)) * width
    const y = height - padY - ((v - min) / span) * (height - padY * 2)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  const linePath = `M ${pts.join(' L ')}`
  const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`

  const content = (
    <div className="group flex h-full flex-col justify-between rounded-card border border-border bg-surface p-4 shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-card-hover sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className={`flex size-9 shrink-0 items-center justify-center rounded-xl ${ICON_TONES[tone]}`}>
          <Icon className="size-4.5" aria-hidden="true" />
        </div>
        {deltaText && (
          <span
            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${DELTA_TONES[deltaTone]}`}
          >
            {deltaText}
          </span>
        )}
      </div>

      <div className="mt-3.5 flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-text-muted">{label}</p>
          <p
            title={fullValueTitle ?? String(value)}
            className="mt-0.5 font-heading text-2xl leading-tight font-bold tracking-tight text-text tabular-nums"
          >
            {value}
          </p>
          {hint && <p className="mt-1 truncate text-[11px] text-text-muted">{hint}</p>}
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-9 w-22 shrink-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  )

  if (to) {
    return (
      <Link to={to} className="block h-full focus-visible:outline-none">
        {content}
      </Link>
    )
  }

  return content
}
