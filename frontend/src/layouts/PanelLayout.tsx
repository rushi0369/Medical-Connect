import { X } from 'lucide-react'
import { Suspense, useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router'
import { BottomNav } from '../components/layout/BottomNav'
import { Sidebar, type SidebarTone } from '../components/layout/Sidebar'
import { TopNavbar } from '../components/layout/TopNavbar'
import { IconButton } from '../components/ui/Button'
import { CommandPalette } from '../components/ui/CommandPalette'
import { LoadingState } from '../components/ui/LoadingState'
import type { NavItem } from '../routes/navigation'

interface PanelLayoutProps {
  navigation: NavItem[]
  // 'sidebar' for customer and admin. 'bottom' is the rider's phone-first layout.
  mode: 'sidebar' | 'bottom'
  tone: SidebarTone
}

export default function PanelLayout({ navigation, mode, tone }: PanelLayoutProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isPaletteOpen, setIsPaletteOpen] = useState(false)
  const menuDialog = useRef<HTMLDialogElement>(null)
  const isSidebarMode = mode === 'sidebar'

  useEffect(() => {
    const dialog = menuDialog.current
    if (!dialog) return
    if (isMenuOpen && !dialog.open) dialog.showModal()
    if (!isMenuOpen && dialog.open) dialog.close()
  }, [isMenuOpen])

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setIsPaletteOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className="min-h-dvh overflow-x-clip bg-background text-text lg:flex">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-control bg-primary px-4 py-2 font-heading text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to main content
      </a>

      {/* Desktop Sidebar (w-64 sticky SaaS sidebar) */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 lg:block">
        <Sidebar items={navigation} tone={tone} />
      </aside>

      {/* Mobile Drawer (for Customer and Admin on smaller screens) */}
      {isSidebarMode && (
        <dialog
          ref={menuDialog}
          aria-label="Menu"
          onCancel={(event) => {
            event.preventDefault()
            setIsMenuOpen(false)
          }}
          onClick={(event) => {
            if (event.target === menuDialog.current) setIsMenuOpen(false)
          }}
          className="animate-drawer-in m-0 h-dvh max-h-dvh w-68 max-w-[85vw] overflow-hidden bg-transparent p-0 backdrop:bg-black/45"
        >
          <div className="relative h-full">
            <Sidebar items={navigation} tone={tone} onNavigate={() => setIsMenuOpen(false)} />
            <IconButton
              icon={X}
              label="Close menu"
              onClick={() => setIsMenuOpen(false)}
              className="absolute top-3.5 right-3"
            />
          </div>
        </dialog>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar
          onOpenMenu={isSidebarMode ? () => setIsMenuOpen(true) : undefined}
          onOpenCommandPalette={() => setIsPaletteOpen(true)}
          alwaysShowLogo={false}
        />

        <main
          id="main-content"
          className={`min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7 ${
            mode === 'bottom' ? 'pb-24 lg:pb-8' : ''
          }`}
        >
          <div className="mx-auto w-full max-w-7xl">
            <Suspense fallback={<LoadingState />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation (only on mobile for Rider) */}
      {mode === 'bottom' && <BottomNav items={navigation} />}

      {/* Ctrl+K Command Palette */}
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        items={navigation}
      />
    </div>
  )
}
