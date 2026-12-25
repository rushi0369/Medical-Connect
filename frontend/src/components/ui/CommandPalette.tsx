import { ArrowRight, Search, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import type { NavItem } from '../../routes/navigation'

interface CommandPaletteProps {
  isOpen: boolean
  onClose: () => void
  items: NavItem[]
}

export function CommandPalette({ isOpen, onClose, items }: CommandPaletteProps) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const routes = useMemo(() => items.filter((item) => Boolean(item.to)), [items])
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return routes
    return routes.filter((item) => item.label.toLowerCase().includes(q))
  }, [query, routes])

  useEffect(() => {
    if (!isOpen) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20)
    return () => window.clearTimeout(timer)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  function goTo(path: string) {
    setQuery('')
    onClose()
    navigate(path)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-20 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-popover text-text shadow-overlay"
      >
        <div className="flex items-center gap-2.5 border-b border-border px-4 py-3">
          <Search className="size-4 text-text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to page or section..."
            className="w-full bg-transparent text-sm text-text placeholder:text-text-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick search"
            className="flex size-7 items-center justify-center rounded-lg text-text-muted hover:bg-surface-muted hover:text-text"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-text-muted">No matching pages found.</p>
          ) : (
            <ul className="space-y-1">
              {filtered.map((item) => (
                <li key={item.to}>
                  <button
                    type="button"
                    onClick={() => goTo(item.to!)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-text transition-colors hover:bg-primary-subtle hover:text-primary"
                  >
                    <span className="flex items-center gap-2.5">
                      <item.icon className="size-4 text-text-muted" aria-hidden="true" />
                      {item.label}
                    </span>
                    <ArrowRight className="size-3.5 text-text-muted" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-border bg-surface-muted/60 px-4 py-2 text-[11px] text-text-muted">
          <span>Click any item to open</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  )
}
