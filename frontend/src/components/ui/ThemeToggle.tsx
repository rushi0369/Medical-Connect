import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../../context/themeStore'

interface ThemeToggleProps {
  compact?: boolean
  className?: string
}

export function ThemeToggle({ compact = false, className = '' }: ThemeToggleProps) {
  const { isDark, setTheme, toggleTheme } = useTheme()

  if (compact) {
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to Day Mode' : 'Switch to Night Mode'}
        title={isDark ? 'Switch to Day Mode' : 'Switch to Night Mode'}
        className={`flex size-9 items-center justify-center rounded-control border border-border bg-surface text-text-secondary transition-colors duration-150 hover:bg-surface-muted hover:text-text ${className}`}
      >
        {isDark ? <Sun className="size-4 text-warning" /> : <Moon className="size-4" />}
      </button>
    )
  }

  return (
    <div
      role="group"
      aria-label="Theme mode"
      className={`inline-flex items-center rounded-full border border-border bg-surface-muted p-0.5 ${className}`}
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-label="Day Mode"
        aria-pressed={!isDark}
        title="Day Mode (Light)"
        className={`flex size-7 items-center justify-center rounded-full transition-all duration-150 ${
          !isDark ? 'bg-surface text-primary shadow-card' : 'text-text-muted hover:text-text'
        }`}
      >
        <Sun className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-label="Night Mode"
        aria-pressed={isDark}
        title="Night Mode (Dark)"
        className={`flex size-7 items-center justify-center rounded-full transition-all duration-150 ${
          isDark ? 'bg-primary text-white shadow-card' : 'text-text-muted hover:text-text'
        }`}
      >
        <Moon className="size-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}
