import { Bike, Download, Eye, MessageCircle, MoreHorizontal, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface InvoiceRowMenuProps {
  invoiceLabel: string
  canDispatch: boolean
  isAwaitingApproval: boolean
  onOpenChange?: (open: boolean) => void
  onDispatch: () => void
  onWhatsApp: () => void
  onDownloadPdf: () => void
  onViewOrder: () => void
  onDelete: () => void
}

/** Floating popover action menu matching OrderRowMenu, CustomerRowMenu & RiderRowMenu. */
export function InvoiceRowMenu({
  invoiceLabel,
  canDispatch,
  isAwaitingApproval,
  onOpenChange,
  onDispatch,
  onWhatsApp,
  onDownloadPdf,
  onViewOrder,
  onDelete,
}: InvoiceRowMenuProps) {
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
        aria-label={`Actions for ${invoiceLabel}`}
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
          className="animate-auth-fade-up absolute right-0 top-9 z-40 w-52 rounded-xl border border-border bg-surface p-1.5 shadow-overlay"
        >
          {canDispatch && (
            <button
              type="button"
              role="menuitem"
              onClick={() => run(onDispatch)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-success transition-colors hover:bg-primary-subtle"
            >
              <Bike className="size-4 shrink-0" aria-hidden="true" />
              <span>{isAwaitingApproval ? 'Approve & Assign Rider' : 'Assign Rider'}</span>
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onWhatsApp)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-text transition-colors hover:bg-primary-subtle"
          >
            <MessageCircle className="size-4 shrink-0 text-[#1da851]" aria-hidden="true" />
            <span>Send on WhatsApp</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onDownloadPdf)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-text transition-colors hover:bg-surface-muted"
          >
            <Download className="size-4 shrink-0 text-primary-dark" aria-hidden="true" />
            <span>Download PDF</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onViewOrder)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-text transition-colors hover:bg-surface-muted"
          >
            <Eye className="size-4 shrink-0 text-primary-dark" aria-hidden="true" />
            <span>View Order</span>
          </button>
          <div className="my-1 border-t border-border" />
          <button
            type="button"
            role="menuitem"
            onClick={() => run(onDelete)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-danger-text transition-colors hover:bg-danger-subtle"
          >
            <Trash2 className="size-4 shrink-0" aria-hidden="true" />
            <span>Delete Invoice</span>
          </button>
        </div>
      )}
    </div>
  )
}
