import { ArrowRight, ExternalLink, MoreHorizontal, Phone } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

interface RiderDeliveryRowMenuProps {
  orderLabel: string
  phone?: string
  mapsUrl?: string
  onOpenChange?: (open: boolean) => void
  onOpenTask: () => void
}

/** Floating popover action menu matching Admin Panel row menus. */
export function RiderDeliveryRowMenu({
  orderLabel,
  phone,
  mapsUrl,
  onOpenChange,
  onOpenTask,
}: RiderDeliveryRowMenuProps) {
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

  return (
    <div ref={containerRef} className="relative flex justify-end">
      <button
        type="button"
        onClick={() => setMenuOpen(!isOpen)}
        aria-label={`Actions for order ${orderLabel}`}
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
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setMenuOpen(false)
              onOpenTask()
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold text-primary-dark transition-colors hover:bg-primary-subtle"
          >
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
            <span>Open Delivery Task</span>
          </button>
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
          {mapsUrl && (
            <a
              role="menuitem"
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => setMenuOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-text transition-colors hover:bg-surface-muted"
            >
              <ExternalLink className="size-4 shrink-0 text-primary-dark" aria-hidden="true" />
              <span>Open in Google Maps</span>
            </a>
          )}
        </div>
      )}
    </div>
  )
}
