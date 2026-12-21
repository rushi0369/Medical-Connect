import { BellRing, Eye, KeyRound, MoreHorizontal, Pencil, Phone, Power, PowerOff, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface CustomerRowMenuProps {
  customerName: string
  phone?: string
  isActive: boolean
  isResettingPassword?: boolean
  onOpenChange?: (open: boolean) => void
  onSendRefill?: () => void
  onViewHistory: () => void
  onEdit: () => void
  onResetPassword: () => void
  onToggleActive: () => void
  onDelete: () => void
}

/** Floating popover action menu matching the clean Order Management reference UI. */
export function CustomerRowMenu({
  customerName,
  phone,
  isActive,
  isResettingPassword = false,
  onOpenChange,
  onSendRefill,
  onViewHistory,
  onEdit,
  onResetPassword,
  onToggleActive,
  onDelete,
}: CustomerRowMenuProps) {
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
        onClick={() => setMenuOpen(!isOpen)}
        aria-label={`Actions for ${customerName}`}
        aria-expanded={isOpen}
        className={`inline-flex size-8 items-center justify-center rounded-lg transition-colors duration-150 ${
          isOpen ? 'bg-primary-subtle text-primary-dark' : 'text-text-secondary hover:bg-surface-muted hover:text-text'
        }`}
      >
        <MoreHorizontal className="size-4.5" aria-hidden="true" />
      </button>

      {isOpen && (
        <div
          role="menu"
          className="animate-auth-fade-up absolute right-0 top-9 z-40 w-48 rounded-xl border border-border bg-surface p-1.5 shadow-overlay"
        >
          {onSendRefill && (
            <button
              type="button"
              role="menuitem"
              onClick={() => run(onSendRefill)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-success transition-colors hover:bg-primary-subtle"
            >
              <BellRing className="size-4 shrink-0" aria-hidden="true" />
              <span>Send Refill Reminder</span>
            </button>
          )}
          {phone && (
            <a
              role="menuitem"
              href={`tel:${phone}`}
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-text transition-colors hover:bg-surface-muted"
            >
              <Phone className="size-4 shrink-0 text-primary-dark" aria-hidden="true" />
              <span>Call Customer</span>
            </a>
          )}
          {(onSendRefill || phone) && <div className="my-1 border-t border-border" />}
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onViewHistory)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-text transition-colors hover:bg-surface-muted"
          >
            <Eye className="size-4 shrink-0 text-primary-dark" aria-hidden="true" />
            <span>View History</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onEdit)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-text transition-colors hover:bg-surface-muted"
          >
            <Pencil className="size-4 shrink-0 text-primary-dark" aria-hidden="true" />
            <span>Edit Details</span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={isResettingPassword}
            onClick={() => run(onResetPassword)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-text transition-colors hover:bg-warning-subtle disabled:opacity-50"
          >
            <KeyRound className="size-4 shrink-0 text-warning" aria-hidden="true" />
            <span>Reset Password</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onToggleActive)}
            className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
              isActive
                ? 'text-warning hover:bg-warning-subtle'
                : 'text-success hover:bg-primary-subtle'
            }`}
          >
            {isActive ? (
              <PowerOff className="size-4 shrink-0" aria-hidden="true" />
            ) : (
              <Power className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span>{isActive ? 'Set Inactive' : 'Set Active'}</span>
          </button>
          <div className="my-1 border-t border-border" />
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onDelete)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-danger-text transition-colors hover:bg-danger-subtle"
          >
            <Trash2 className="size-4 shrink-0" aria-hidden="true" />
            <span>Delete Customer</span>
          </button>
        </div>
      )}
    </div>
  )
}
