interface FulfillmentGaugeProps {
  percentage: number
  label?: string
}

/** Semi-circular completion arc gauge in Deep Forest & Sage Olive. */
export function FulfillmentGauge({ percentage, label = 'Delivered Rate' }: FulfillmentGaugeProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percentage)))
  const radius = 72
  const circumference = Math.PI * radius
  const dashOffset = circumference * (1 - clamped / 100)

  return (
    <div className="relative mx-auto flex w-48 flex-col items-center">
      <svg viewBox="0 0 180 100" className="h-28 w-48 overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="ck-gauge-forest" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0F2A1D" />
            <stop offset="55%" stopColor="#375534" />
            <stop offset="100%" stopColor="#6B9071" />
          </linearGradient>
        </defs>
        <path
          d="M 18 90 A 72 72 0 0 1 162 90"
          fill="none"
          stroke="#AEC3B0"
          strokeOpacity="0.45"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M 18 90 A 72 72 0 0 1 162 90"
          fill="none"
          stroke="url(#ck-gauge-forest)"
          strokeWidth="15"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-500 ease-out"
        />
      </svg>
      <div className="-mt-12 text-center">
        <p className="font-heading text-3xl leading-none font-bold text-text tabular-nums">{clamped}%</p>
        <p className="mt-1 text-xs font-medium text-text-muted">{label}</p>
      </div>
    </div>
  )
}
