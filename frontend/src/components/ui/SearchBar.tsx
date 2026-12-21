import { Search, X } from 'lucide-react'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder?: string
  className?: string
}

export function SearchBar({ value, onChange, label, placeholder, className = '' }: SearchBarProps) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute top-3.5 md:top-2.5 left-3.5 size-5 text-text-muted" aria-hidden="true" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        placeholder={placeholder}
        className="h-12 md:h-10 w-full rounded-control border border-border-strong bg-surface pr-10 pl-10 text-base md:text-[0.9375rem] text-text transition-colors duration-150 focus:border-primary focus:outline-none focus:ring-[3px] focus:ring-primary/35 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute top-1.5 md:top-0.5 right-1 flex size-9 items-center justify-center rounded-control text-text-muted transition-colors duration-150 hover:bg-surface-muted hover:text-text"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
