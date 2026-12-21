import { useRef, type ClipboardEvent, type KeyboardEvent } from 'react'

interface OtpInputProps {
  value: string
  onChange: (value: string) => void
  length?: number
  error?: string
  disabled?: boolean
  label?: string
}

/**
 * 6-digit underline OTP verification input matching the clean clinical verification layout.
 * Supports typing auto-advance, backspace rewind, arrow keys, full-code paste, and OS autofill.
 */
export function OtpInput({
  value,
  onChange,
  length = 6,
  error,
  disabled = false,
  label = 'Enter your OTP code here',
}: OtpInputProps) {
  const inputsRef = useRef<(HTMLInputElement | null)[]>([])
  const digits = Array.from({ length }, (_, index) => value[index] ?? '')

  function focusIndex(index: number) {
    const clamped = Math.max(0, Math.min(length - 1, index))
    inputsRef.current[clamped]?.focus()
    inputsRef.current[clamped]?.select()
  }

  function updateAt(index: number, raw: string) {
    const numeric = raw.replace(/\D/g, '')
    if (!numeric) {
      const next = [...digits]
      next[index] = ''
      onChange(next.join('').slice(0, length))
      return
    }

    const next = [...digits]
    let cursor = index
    for (const ch of numeric) {
      if (cursor >= length) break
      next[cursor] = ch
      cursor += 1
    }
    onChange(next.join('').slice(0, length))
    focusIndex(Math.min(cursor, length - 1))
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Backspace') {
      if (digits[index]) {
        const next = [...digits]
        next[index] = ''
        onChange(next.join(''))
      } else if (index > 0) {
        event.preventDefault()
        const next = [...digits]
        next[index - 1] = ''
        onChange(next.join(''))
        focusIndex(index - 1)
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault()
      focusIndex(index - 1)
    } else if (event.key === 'ArrowRight' && index < length - 1) {
      event.preventDefault()
      focusIndex(index + 1)
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, length)
    if (!pasted) return
    event.preventDefault()
    onChange(pasted)
    focusIndex(Math.min(pasted.length, length - 1))
  }

  return (
    <div>
      {label && (
        <p className="mb-4 text-sm font-medium text-text-muted">{label}</p>
      )}
      <div className="flex items-center justify-between gap-2.5 sm:gap-3.5" role="group" aria-label={label}>
        {digits.map((digit, index) => {
          const isFilled = Boolean(digit)
          return (
            <input
              key={index}
              ref={(el) => {
                inputsRef.current[index] = el
              }}
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              maxLength={length}
              value={digit}
              disabled={disabled}
              aria-label={`Digit ${index + 1} of ${length}`}
              aria-invalid={Boolean(error) || undefined}
              onChange={(event) => updateAt(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onPaste={handlePaste}
              onFocus={(event) => event.target.select()}
              className={`h-13 w-full min-w-0 border-0 border-b-2 bg-transparent text-center font-heading text-2xl font-bold tabular-nums transition-colors duration-150 focus:outline-none disabled:opacity-50 ${
                error
                  ? 'border-danger text-danger-text'
                  : isFilled
                  ? 'border-primary-dark text-text'
                  : 'border-border-strong/70 text-text focus:border-primary'
              }`}
            />
          )
        })}
      </div>
      {error && (
        <p role="alert" className="mt-2.5 text-xs font-medium text-danger-text">
          {error}
        </p>
      )}
    </div>
  )
}
