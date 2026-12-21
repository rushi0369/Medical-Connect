/** Smooth SVG checkmark draw animation for order / booking confirmations. */
export function AnimatedCheckmark({ className = 'size-6 text-success' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9.5" className="opacity-25" />
      <path d="M8.5 12.5l2.5 2.5 4.8-5.2" className="animate-checkmark-path" />
    </svg>
  )
}
