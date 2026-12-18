import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { IconButton } from './Button'

interface ModalProps {
  isOpen: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  // Hides the close button and ignores Esc, for a step that must be acknowledged.
  isDismissible?: boolean
}

/** Built on the browser's own dialog, which handles focus trapping and Esc correctly. */
export function Modal({ isOpen, title, onClose, children, footer, isDismissible = true }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isOpen && !dialog.open) dialog.showModal()
    if (!isOpen && dialog.open) dialog.close()
  }, [isOpen])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="modal-title"
      onCancel={(event) => {
        event.preventDefault()
        if (isDismissible) onClose()
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-1.5rem)] max-w-md overflow-hidden rounded-card border border-border bg-surface p-0 text-text shadow-overlay backdrop:bg-text/50 open:flex open:flex-col sm:w-[calc(100%-2rem)]"
    >
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <h2 id="modal-title" className="min-w-0 truncate text-lg font-semibold text-text">
          {title}
        </h2>
        {isDismissible && <IconButton icon={X} label="Close" onClick={onClose} />}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 text-sm sm:px-5">{children}</div>
      {footer && <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-border px-4 py-3 sm:px-5">{footer}</div>}
    </dialog>
  )
}
