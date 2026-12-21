import { useId, type ReactNode } from 'react'

export const controlClasses =
  'w-full rounded-control border border-border-strong bg-surface px-3.5 text-base md:text-[0.9375rem] text-text transition-colors duration-150 focus:border-primary-dark focus:outline-none focus:ring-[3px] focus:ring-primary-medium/30 aria-invalid:border-danger disabled:bg-surface-muted'

export interface FieldProps {
  label: string
  error?: string
  hint?: string
  isOptional?: boolean
}

interface FieldShellProps extends FieldProps {
  children: (ids: { id: string; describedBy: string | undefined; isInvalid: boolean }) => ReactNode
}

/** The label, hint and error shared by every form control, correctly linked for screen readers. */
export function FieldShell({ label, error, hint, isOptional = false, children }: FieldShellProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] leading-[1.4] font-medium text-text">
        {label}
        {isOptional && <span className="font-normal text-text-muted"> (optional)</span>}
      </label>
      {children({ id, describedBy, isInvalid: Boolean(error) })}
      {hint && (
        <p id={hintId} className="mt-1 text-xs text-text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-danger-text">
          {error}
        </p>
      )}
    </div>
  )
}
