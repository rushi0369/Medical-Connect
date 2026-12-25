import { LogOut, MapPin, Settings } from 'lucide-react'
import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { ROLE_LABEL, ROLE_PROFILE, type NavItem } from '../../routes/navigation'
import { getErrorMessage } from '../../utils/apiError'
import { initialsOf } from '../../utils/format'
import { BrandLogo } from '../common/BrandLogo'
import { ConfirmationDialog } from '../ui/ConfirmationDialog'

export type SidebarTone = 'dark' | 'light'

interface SidebarProps {
  items: NavItem[]
  tone: SidebarTone
  onNavigate?: () => void
}

export function Sidebar({ items, onNavigate }: SidebarProps) {
  const { user, logout } = useAuth()
  const showToast = useToast()
  const navigate = useNavigate()
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  async function handleLogout() {
    setIsLoggingOut(true)
    try {
      await logout()
      setIsConfirmOpen(false)
      onNavigate?.()
      navigate('/login', { replace: true })
    } catch (error) {
      showToast(getErrorMessage(error), 'error')
      setIsLoggingOut(false)
    }
  }

  return (
    <div className="flex h-full flex-col border-r border-border bg-surface">
      {/* Brand Header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
        <BrandLogo showTagline={false} />
        {user && (
          <span className="rounded-full border border-border bg-surface-muted px-2 py-0.5 text-[10px] font-semibold text-text-muted">
            {ROLE_LABEL[user.role]}
          </span>
        )}
      </div>

      {/* Store Workspace Pill */}
      <div className="px-3.5 pt-3.5">
        <div className="rounded-xl border border-border bg-background/80 px-3 py-2.5">
          <p className="text-[10px] font-semibold tracking-wider text-text-muted uppercase">
            Store Workspace
          </p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 truncate font-heading text-xs font-semibold text-text">
              <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              CK Medical — Kim
            </span>
            <span className="size-2 shrink-0 rounded-full bg-success" title="Online" />
          </div>
        </div>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Main menu" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[10px] font-semibold tracking-wider text-text-muted uppercase">
          Navigation
        </p>
        <ul className="space-y-1">
          {items.map((item) => (
            <li key={item.label}>
              {item.to ? (
                <NavLink
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    `relative flex min-h-10 items-center gap-3 rounded-xl px-3 font-heading text-[13px] transition-all duration-150 ${
                      isActive
                        ? 'bg-primary-subtle font-semibold text-primary'
                        : 'font-medium text-text-secondary hover:bg-surface-muted hover:text-text'
                    }`
                  }
                >
                  <item.icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ) : (
                <span
                  aria-disabled="true"
                  className="flex min-h-10 cursor-not-allowed items-center gap-3 rounded-xl px-3 text-[13px] text-text-muted"
                >
                  <item.icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  <span className="shrink-0 rounded border border-border px-1.5 text-[10px] leading-5 text-text-muted">
                    Phase {item.phase}
                  </span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>

      {/* Bottom Profile & Quick Actions Footer */}
      {user && (
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-border bg-background/70 p-2.5">
            <Link
              to={ROLE_PROFILE[user.role]}
              onClick={onNavigate}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg transition-colors hover:opacity-90"
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-subtle font-heading text-xs font-bold text-primary">
                {initialsOf(user.fullName)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-heading text-xs font-semibold text-text">
                  {user.fullName}
                </span>
                <span className="block truncate text-[11px] text-text-muted">
                  {ROLE_LABEL[user.role]}
                </span>
              </span>
            </Link>

            <Link
              to={ROLE_PROFILE[user.role]}
              onClick={onNavigate}
              aria-label="Settings"
              title="Settings"
              className="flex size-7 shrink-0 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
            >
              <Settings className="size-3.5" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setIsConfirmOpen(true)}
              aria-label="Log out"
              title="Log out"
              className="flex size-7 shrink-0 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-danger-subtle hover:text-danger-text"
            >
              <LogOut className="size-3.5" aria-hidden="true" />
            </button>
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
        </div>
      )}
    </div>
  )
}
