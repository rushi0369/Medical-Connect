import { CircleAlert, CircleCheck, CircleDot, Clock, Info, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

// Each state pairs a distinct icon with soft-tinted high-contrast colours.
const TONES: Record<StatusTone, { classes: string; icon: LucideIcon }> = {
  neutral: { classes: 'bg-surface-muted text-text-secondary', icon: CircleDot },
  success: { classes: 'bg-success-subtle text-success', icon: CircleCheck },
  warning: { classes: 'bg-warning-subtle text-warning', icon: Clock },
  danger: { classes: 'bg-danger-subtle text-danger-text', icon: CircleAlert },
  info: { classes: 'bg-info-subtle text-info', icon: Info },
}

export function StatusBadge({ tone = 'neutral', children }: { tone?: StatusTone; children: ReactNode }) {
  const { classes, icon: Icon } = TONES[tone]

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${classes}`}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {children}
    </span>
  )
}
