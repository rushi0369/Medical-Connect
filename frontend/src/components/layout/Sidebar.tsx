import { NavLink } from 'react-router'
import type { NavItem } from '../../routes/navigation'
import { BrandLogo } from '../common/BrandLogo'

export type SidebarTone = 'dark' | 'light'

const TONES = {
  dark: {
    shell: 'bg-primary',
    link: 'text-white/90 hover:bg-white/10 focus-visible:outline-white',
    active: 'bg-white text-primary font-semibold shadow-xs',
    disabled: 'text-white/55',
    tag: 'border-white/30 text-white/80',
    section: 'text-primary-light/80',
  },
  light: {
    shell: 'border-r border-border bg-surface',
    link: 'text-text-secondary hover:bg-primary-subtle/60 hover:text-text',
    active: 'bg-primary text-white font-semibold shadow-xs',
    disabled: 'text-text-muted',
    tag: 'border-border text-text-muted',
    section: 'text-text-muted',
  },
}

interface SidebarProps {
  items: NavItem[]
  tone: SidebarTone
  onNavigate?: () => void
}

export function Sidebar({ items, tone, onNavigate }: SidebarProps) {
  const styles = TONES[tone]

  return (
    <div className={`flex h-full flex-col ${styles.shell}`}>
      <div className="flex h-16 shrink-0 items-center border-b border-border/70 px-5">
        <BrandLogo isOnDark={tone === 'dark'} showTagline={false} />
      </div>
      <nav aria-label="Main menu" className="flex-1 overflow-y-auto px-3 py-4">
        <p className={`mb-2 px-3 text-[11px] font-semibold tracking-wider uppercase ${styles.section}`}>
          Menu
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
                    `relative flex min-h-11 items-center gap-3 rounded-control px-3.5 font-heading text-sm transition-all duration-150 ${
                      isActive ? styles.active : `${styles.link} font-medium`
                    }`
                  }
                >
                  <item.icon className="size-4.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </NavLink>
              ) : (
                <span
                  aria-disabled="true"
                  className={`flex min-h-11 cursor-not-allowed items-center gap-3 rounded-control px-3.5 text-sm ${styles.disabled}`}
                >
                  <item.icon className="size-4.5 shrink-0" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  <span className={`shrink-0 rounded border px-1.5 text-[0.6875rem] leading-5 ${styles.tag}`}>
                    Phase {item.phase}
                  </span>
                </span>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
