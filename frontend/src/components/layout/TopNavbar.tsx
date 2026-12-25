import { LogOut, Menu, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { ROLE_LABEL, ROLE_PROFILE } from '../../routes/navigation'
import { getErrorMessage } from '../../utils/apiError'
import { initialsOf } from '../../utils/format'
import { BrandLogo } from '../common/BrandLogo'
import { NotificationBell } from '../common/NotificationBell'
import { IconButton } from '../ui/Button'
import { ConfirmationDialog } from '../ui/ConfirmationDialog'
import { ThemeToggle } from '../ui/ThemeToggle'

interface TopNavbarProps {
  onOpenMenu?: () => void
  onOpenCommandPalette?: () => void
  alwaysShowLogo?: boolean
}

export function TopNavbar({ onOpenMenu, onOpenCommandPalette, alwaysShowLogo = false }: TopNavbarProps) {
  const { user, logout } = useAuth()
  const showToast = useToast()
  const navigate = useNavigate()
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  if (!user) return null

  async function handleLogout() {
    setIsLoggingOut(true)
    try {
      await logout()
      setIsConfirmOpen(false)
      navigate('/login', { replace: true })
    } catch (error) {
      showToast(getErrorMessage(error), 'error')
      setIsLoggingOut(false)
    }
  }

  const primaryCta =
    user.role === 'CUSTOMER'
      ? { label: 'Request Medicines', to: '/customer/requests/new' }
      : user.role === 'ADMIN'
      ? { label: 'Order Queue', to: '/admin/orders' }
      : { label: 'Assigned Queue', to: '/rider/deliveries' }

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-surface/85 px-3 backdrop-blur-md sm:px-5 lg:px-6">
      {onOpenMenu && <IconButton icon={Menu} label="Open menu" onClick={onOpenMenu} className="lg:hidden" />}

      <div className={alwaysShowLogo ? 'min-w-0 truncate' : 'min-w-0 truncate lg:hidden'}>
        <BrandLogo showTagline={false} />
      </div>

      {/* Live Sync Pill */}
      <span className="hidden items-center gap-1.5 rounded-full bg-success-subtle px-2.5 py-1 text-[11px] font-semibold text-success sm:inline-flex">
        <span className="size-1.5 animate-pulse rounded-full bg-success" aria-hidden="true" />
        Live Sync
      </span>

      {/* Quick Search / Command Palette Trigger */}
      {onOpenCommandPalette && (
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="ml-auto hidden h-9 w-56 items-center justify-between gap-2 rounded-xl border border-border bg-background/80 px-3 text-xs text-text-muted transition-colors hover:border-border-strong hover:text-text md:flex lg:w-64"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">Quick jump...</span>
          </span>
          <kbd className="rounded border border-border bg-surface px-1.5 py-0.5 font-sans text-[10px] font-semibold text-text-muted">
            Ctrl+K
          </kbd>
        </button>
      )}

      <div className={`${onOpenCommandPalette ? '' : 'ml-auto'} flex items-center gap-1.5 sm:gap-2`}>
        <Link
          to={primaryCta.to}
          className="hidden h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 font-heading text-xs font-semibold text-white shadow-card transition-all duration-150 hover:bg-primary-dark active:scale-[0.98] sm:inline-flex"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>{primaryCta.label}</span>
        </Link>

        <ThemeToggle />

        <NotificationBell />

        <Link
          to={ROLE_PROFILE[user.role]}
          aria-label={`${user.fullName}, open profile`}
          className="hidden items-center gap-2 rounded-xl p-1 transition-colors duration-150 hover:bg-surface-muted md:flex"
        >
          <span
            aria-hidden="true"
            className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-subtle font-heading text-xs font-bold text-primary"
          >
            {initialsOf(user.fullName)}
          </span>
          <span className="max-w-32 min-w-0 pr-1">
            <span className="block truncate font-heading text-xs font-semibold text-text">{user.fullName}</span>
            <span className="block text-[10px] text-text-muted">{ROLE_LABEL[user.role]}</span>
          </span>
        </Link>

        <IconButton
          icon={LogOut}
          label="Log out"
          onClick={() => setIsConfirmOpen(true)}
          disabled={isLoggingOut}
        />
      </div>

      <ConfirmationDialog
        isOpen={isConfirmOpen}
        title="Are you sure you want to log out?"
        confirmLabel="Log out"
        isDestructive
        isLoading={isLoggingOut}
        onConfirm={handleLogout}
        onCancel={() => {
          if (!isLoggingOut) setIsConfirmOpen(false)
        }}
      >
        You will be signed out of your {ROLE_LABEL[user.role].toLowerCase()} account ({user.fullName}) and returned to the login page.
      </ConfirmationDialog>
    </header>
  )
}
