import { CircleAlert, CircleCheck } from 'lucide-react'
import type { ReactNode } from 'react'

interface FormAlertProps {
  tone?: 'error' | 'success'
  children: ReactNode
}

export function FormAlert({ tone = 'error', children }: FormAlertProps) {
  const isError = tone === 'error'
  const Icon = isError ? CircleAlert : CircleCheck

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-control border p-3.5 text-sm ${
        isError
          ? 'border-danger/25 bg-danger-subtle text-danger-text'
          : 'border-success/25 bg-success-subtle text-success'
      }`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 font-medium">{children}</div>
    </div>
  )
}
