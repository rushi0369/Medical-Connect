import { Outlet } from 'react-router'
import { BrandLogo } from '../components/common/BrandLogo'
import { ThemeToggle } from '../components/ui/ThemeToggle'

/**
 * Centered single-box Day & Night authentication layout.
 */
export default function AuthLayout() {
  return (
    <div className="relative flex min-h-dvh flex-col justify-between overflow-x-hidden bg-background px-4 py-6 text-text sm:px-6 sm:py-8">
      {/* Subtle ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 -right-24 size-96 rounded-full bg-primary/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 -left-24 size-96 rounded-full bg-primary/10 blur-3xl"
      />

      <header className="relative z-10 mx-auto flex w-full max-w-[27rem] items-center justify-between gap-3">
        <BrandLogo showTagline={false} />
        <ThemeToggle />
      </header>

      <main className="relative z-10 mx-auto my-auto w-full max-w-[27rem] py-6">
        <Outlet />
      </main>

      <footer className="relative z-10 mx-auto flex w-full max-w-[27rem] items-center justify-between text-xs text-text-muted">
        <span>CK Medical &bull; Kim, Gujarat</span>
        <span>Encrypted Session &amp; OTP</span>
      </footer>
    </div>
  )
}
