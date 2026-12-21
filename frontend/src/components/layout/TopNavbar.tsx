import { LogOut, Menu } from 'lucide-react'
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

interface TopNavbarProps {
  // Shown below the desktop width, where the sidebar becomes a pop-out menu.
  onOpenMenu?: () => void
  alwaysShowLogo?: boolean
}

export function TopNavbar({ onOpenMenu, alwaysShowLogo = false }: TopNavbarProps) {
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

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-border bg-surface/95 px-2.5 backdrop-blur-xs sm:px-4 lg:px-6">
      {onOpenMenu && <IconButton icon={Menu} label="Open menu" onClick={onOpenMenu} className="lg:hidden" />}

      <div className={alwaysShowLogo ? 'min-w-0 truncate' : 'min-w-0 truncate lg:hidden'}>
        <BrandLogo showTagline={false} />
      </div>

      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <NotificationBell />

        <Link
          to={ROLE_PROFILE[user.role]}
          aria-label={`${user.fullName}, open profile`}
          className="flex items-center gap-2 rounded-control p-1 transition-colors duration-150 hover:bg-surface-muted"
        >
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle font-heading text-sm font-bold text-primary ring-1 ring-primary-light/60"
          >
            {initialsOf(user.fullName)}
          </span>
          <span className="hidden max-w-40 min-w-0 pr-1 md:block">
            <span className="block truncate font-heading text-sm font-semibold text-text">{user.fullName}</span>
            <span className="block text-xs text-text-muted">{ROLE_LABEL[user.role]}</span>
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
