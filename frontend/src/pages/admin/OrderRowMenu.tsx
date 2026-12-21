import { CheckCircle2, Eye, MoreHorizontal, Trash2, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface OrderRowMenuProps {
  orderNumber: string
  canAccept: boolean
  canReject: boolean
  isBusy?: boolean
  onOpenChange?: (open: boolean) => void
  onAccept: () => void
  onReject: () => void
  onView: () => void
  onDelete: () => void
}

/** Floating popover action menu matching the clean Order Management reference UI. */
export function OrderRowMenu({
  orderNumber,
  canAccept,
  canReject,
  isBusy = false,
  onOpenChange,
  onAccept,
  onReject,
  onView,
  onDelete,
}: OrderRowMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  function setMenuOpen(next: boolean) {
    setIsOpen(next)
    onOpenChange?.(next)
  }

  useEffect(() => {
    if (!isOpen) return
    function handleOutside(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
        onOpenChange?.(false)
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        onOpenChange?.(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [isOpen, onOpenChange])

  function run(action: () => void) {
    setMenuOpen(false)
    action()
  }

  return (
    <div ref={containerRef} className="relative flex justify-end">
      <button
        type="button"
        disabled={isBusy}
        onClick={() => setMenuOpen(!isOpen)}
        aria-label={`Actions for order ${orderNumber}`}
        aria-expanded={isOpen}
        className={`inline-flex size-8 items-center justify-center rounded-lg transition-colors duration-150 disabled:opacity-50 ${
          isOpen ? 'bg-primary-subtle text-primary-dark' : 'text-text-secondary hover:bg-surface-muted hover:text-text'
        }`}
      >
        <MoreHorizontal className="size-4.5" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="animate-auth-fade-up absolute right-0 top-9 z-40 w-44 rounded-xl border border-border bg-surface p-1.5 shadow-overlay"
        >
          {canAccept && (
            <button
              type="button"
              role="menuitem"
              onClick={() => run(onAccept)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-success transition-colors hover:bg-primary-subtle"
            >
              <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
              <span>Accept Order</span>
            </button>
          )}
          {canReject && (
            <button
              type="button"
              role="menuitem"
              onClick={() => run(onReject)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-danger-text transition-colors hover:bg-danger-subtle"
            >
              <XCircle className="size-4 shrink-0" aria-hidden="true" />
              <span>Reject Order</span>
            </button>
          )}
          {(canAccept || canReject) && <div className="my-1 border-t border-border" />}
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onView)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-text transition-colors hover:bg-surface-muted"
          >
            <Eye className="size-4 shrink-0 text-primary-dark" aria-hidden="true" />
            <span>View &amp; Manage</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onDelete)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-danger-text transition-colors hover:bg-danger-subtle"
          >
            <Trash2 className="size-4 shrink-0" aria-hidden="true" />
            <span>Delete Order</span>
          </button>
        </div>
      )}
    </div>
  )
}
