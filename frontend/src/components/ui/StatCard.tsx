import type { LucideIcon } from 'lucide-react'

const ICON_TONES = {
  neutral: 'bg-primary-subtle text-primary',
  success: 'bg-success-subtle text-success',
  warning: 'bg-warning-subtle text-warning',
  danger: 'bg-danger-subtle text-danger-text',
  info: 'bg-info-subtle text-info',
}

interface StatCardProps {
  icon: LucideIcon
  label: string
  value: string | number
  hint?: string
  tone?: keyof typeof ICON_TONES
  variant?: 'default' | 'hero'
  // Stacks the icon above the text, for narrow two-column phone layouts.
  isStacked?: boolean
}

export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  tone = 'neutral',
  variant = 'default',
  isStacked = false,
}: StatCardProps) {
  if (variant === 'hero') {
    return (
      <div
        className={`flex h-full flex-col justify-between gap-4 rounded-card bg-gradient-to-br from-primary via-primary-dark to-primary-medium p-5 text-white shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:shadow-card-hover`}
      >
        <div className="flex items-start justify-between gap-3">
          <p className="font-heading text-sm font-semibold text-white/90">{label}</p>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white">
            <Icon className="size-4.5" aria-hidden="true" />
          </span>
        </div>
        <div>
          <p className="font-heading text-3xl leading-none font-bold text-white tabular-nums">{value}</p>
          {hint && (
            <span className="mt-3 inline-flex items-center rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-primary-subtle">
              {hint}
            </span>
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      className={`flex h-full gap-3 rounded-card border border-border bg-surface p-4 shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:shadow-card-hover sm:p-5 ${
        isStacked ? 'flex-col' : 'flex-col justify-between'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="font-heading text-sm font-semibold text-text-secondary">{label}</p>
        <span className={`flex size-9 shrink-0 items-center justify-center rounded-full ${ICON_TONES[tone]}`}>
          <Icon className="size-4.5" aria-hidden="true" />
        </span>
      </div>
      <div>
        <p className="font-heading text-3xl leading-none font-bold text-text tabular-nums">{value}</p>
        {hint && (
          <span className="mt-3 inline-flex items-center rounded-full bg-primary-subtle px-2.5 py-0.5 text-[11px] font-medium text-text-secondary">
            {hint}
          </span>
        )}
      </div>
    </div>
  )
}
