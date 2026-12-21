import { ArrowDown, ArrowUp, ChevronsLeft, ChevronsRight, ChevronsUpDown } from 'lucide-react'

interface NumberedPaginationProps {
  page: number
  totalPages: number
  totalItems: number
  visibleCount: number
  onPageChange: (page: number) => void
}

function getVisiblePages(current: number, total: number): number[] {
  if (total <= 5) return Array.from({ length: total }, (_, i) => i + 1)
  if (current <= 3) return [1, 2, 3, 4, 5]
  if (current >= total - 2) return [total - 4, total - 3, total - 2, total - 1, total]
  return [current - 2, current - 1, current, current + 1, current + 2]
}

/** Reference-style bottom bar: "Showing X from Y data" + « 1 2 3 » buttons. */
export function NumberedPagination({
  page,
  totalPages,
  totalItems,
  visibleCount,
  onPageChange,
}: NumberedPaginationProps) {
  const safeTotal = Math.max(1, totalPages)
  const pages = getVisiblePages(page, safeTotal)

  return (
    <div className="flex flex-col items-center justify-between gap-3 pt-4 sm:flex-row">
      <p className="text-xs font-medium text-text-muted tabular-nums">
        Showing <span className="font-semibold text-text">{visibleCount}</span> from{' '}
        <span className="font-semibold text-text">{totalItems}</span> data
      </p>

      <div className="flex items-center gap-1.5" role="navigation" aria-label="Pagination">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          aria-label="Previous page"
          className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface text-text-secondary transition-colors duration-150 hover:border-border-strong hover:bg-surface-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronsLeft className="size-4" aria-hidden="true" />
        </button>

        {pages.map((num) => {
          const isActive = num === page
          return (
            <button
              key={num}
              type="button"
              onClick={() => onPageChange(num)}
              aria-current={isActive ? 'page' : undefined}
              className={`inline-flex size-8 items-center justify-center rounded-lg font-heading text-xs font-semibold tabular-nums transition-colors duration-150 ${
                isActive
                  ? 'bg-primary-dark text-white shadow-card'
                  : 'border border-border bg-surface text-text-secondary hover:border-border-strong hover:bg-surface-muted hover:text-text'
              }`}
            >
              {num}
            </button>
          )
        })}

        <button
          type="button"
          onClick={() => onPageChange(Math.min(safeTotal, page + 1))}
          disabled={page >= safeTotal}
          aria-label="Next page"
          className="inline-flex size-8 items-center justify-center rounded-lg border border-border bg-surface text-text-secondary transition-colors duration-150 hover:border-border-strong hover:bg-surface-muted hover:text-text disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronsRight className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

interface SortableHeaderProps {
  label: string
  direction?: 'asc' | 'desc' | null
  onClick: () => void
  className?: string
}

/** Crisp sortable column header matching the Order Management floating-row table style. */
export function SortableHeader({ label, direction = null, onClick, className = '' }: SortableHeaderProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group inline-flex items-center gap-1.5 text-left font-heading text-xs font-semibold tracking-wide text-text transition-colors duration-150 hover:text-primary-dark ${className}`}
    >
      <span>{label}</span>
      {direction === 'asc' ? (
        <ArrowUp className="size-3.5 text-primary-dark" aria-hidden="true" />
      ) : direction === 'desc' ? (
        <ArrowDown className="size-3.5 text-primary-dark" aria-hidden="true" />
      ) : (
        <ChevronsUpDown
          className="size-3.5 text-text-muted/70 transition-colors group-hover:text-text-secondary"
          aria-hidden="true"
        />
      )}
    </button>
  )
}
