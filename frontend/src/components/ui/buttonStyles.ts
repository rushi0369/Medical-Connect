// Shared with links styled as buttons.
// Mobile touch targets stay >= 48px (min-h-12), desktop height is 40px (md:min-h-10).
export const buttonBaseClasses =
  'inline-flex min-h-12 md:min-h-10 items-center justify-center gap-2 rounded-control px-5 py-2.5 font-heading text-[15px] md:text-sm font-semibold transition-all duration-150 ease-[cubic-bezier(0.4,0,0.2,1)] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-medium/35 disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100'

export const primaryButtonClasses = `${buttonBaseClasses} bg-primary text-white hover:bg-primary-dark shadow-xs`

export const secondaryButtonClasses = `${buttonBaseClasses} border border-primary-dark/35 bg-primary-subtle text-primary hover:bg-primary-light/55`

export const outlineButtonClasses = `${buttonBaseClasses} border border-border-strong bg-surface text-text hover:bg-surface-muted`

export const dangerButtonClasses = `${buttonBaseClasses} bg-danger text-white hover:bg-danger-dark shadow-xs`
