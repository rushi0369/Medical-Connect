import { LayoutGrid, LayoutList } from 'lucide-react'
import type { ViewMode } from '../../hooks/useViewMode'

interface ViewModeToggleProps {
  value: ViewMode
  onChange: (mode: ViewMode) => void
  className?: string
}

/** Compact List / Grid view switcher styled in Botanical Deep Forest & Sage. */
export function ViewModeToggle({ value, onChange, className = '' }: ViewModeToggleProps) {
  return (
    <div
      role="group"
      aria-label="Layout view"
      className={`hidden md:inline-flex h-10 shrink-0 items-center gap-0.5 rounded-xl border border-border bg-surface p-1 shadow-xs ${className}`}
    >
      <button
        type="button"
        onClick={() => onChange('list')}
        aria-pressed={value === 'list'}
        title="List view"
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-heading text-xs font-semibold transition-colors duration-150 ${
          value === 'list'
            ? 'bg-primary-dark text-white shadow-xs'
            : 'text-text-secondary hover:bg-surface-muted hover:text-text'
        }`}
      >
        <LayoutList className="size-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">List</span>
      </button>
      <button
        type="button"
        onClick={() => onChange('grid')}
        aria-pressed={value === 'grid'}
        title="Grid view"
        className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 font-heading text-xs font-semibold transition-colors duration-150 ${
          value === 'grid'
            ? 'bg-primary-dark text-white shadow-xs'
            : 'text-text-secondary hover:bg-surface-muted hover:text-text'
        }`}
      >
        <LayoutGrid className="size-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Grid</span>
      </button>
    </div>
  )
}
