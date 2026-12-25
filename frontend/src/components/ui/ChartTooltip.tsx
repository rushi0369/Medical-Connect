interface TooltipPayloadItem {
  name?: string
  value?: number | string
  color?: string
}

interface ChartTooltipProps {
  active?: boolean
  payload?: TooltipPayloadItem[]
  label?: string
  valueFormatter?: (value: number | string, name?: string) => string
}

export function ChartTooltip({ active, payload, label, valueFormatter }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  return (
    <div className="rounded-xl border border-border bg-popover/95 px-3 py-2 text-xs text-text shadow-overlay backdrop-blur-md">
      {label && <p className="mb-1 font-heading font-semibold text-text">{label}</p>}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div key={`${entry.name ?? 'item'}-${idx}`} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-text-secondary">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: entry.color || 'var(--sd-primary)' }}
                aria-hidden="true"
              />
              {entry.name}
            </span>
            <span className="font-heading font-bold text-text tabular-nums">
              {valueFormatter && entry.value !== undefined
                ? valueFormatter(entry.value, entry.name)
                : entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
