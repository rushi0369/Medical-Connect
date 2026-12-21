import { Activity, ShieldCheck } from 'lucide-react'
import { Outlet, useLocation } from 'react-router'
import { BrandLogo } from '../components/common/BrandLogo'

/**
 * Single centered box layout shared by login, sign-up and password screens.
 * Uses the Botanical Deep Forest & Sage palette (#0F2A1D, #375534, #6B9071, #AEC3B0, #E3EED4).
 */
export default function AuthLayout() {
  const { pathname } = useLocation()
  const isCurvedCard = pathname === '/login' || pathname === '/register'

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-x-hidden bg-gradient-to-br from-background via-[#f4f7f3] to-primary-subtle/80 px-4 py-8 sm:py-10">
      {/* Ambient Botanical Aurora glows */}
      <div
        aria-hidden="true"
        className="animate-auth-float pointer-events-none fixed -top-28 -right-24 size-[26rem] rounded-full bg-primary-subtle/95 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="animate-auth-float-slow pointer-events-none fixed -bottom-32 -left-24 size-[30rem] rounded-full bg-primary-light/40 blur-3xl"
      />

      {/* Delicate concentric rings framing the centered card */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 flex items-center justify-center overflow-hidden">
        <span className="absolute size-[36rem] rounded-full border border-primary-light/30" />
        <span className="absolute size-[52rem] rounded-full border border-primary-light/20" />
        <span className="absolute size-[68rem] rounded-full border border-primary-light/12" />
      </div>

      {/* Minimal floating frosted corner pills (desktop only) */}
      {pathname === '/login' && (
        <>
          <div
            aria-hidden="true"
            className="animate-auth-float pointer-events-none fixed top-14 left-10 hidden items-center gap-2.5 rounded-2xl border border-border/80 bg-surface/85 px-4 py-2.5 shadow-card backdrop-blur-md lg:flex xl:left-20"
          >
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary-subtle text-primary-dark">
              <Activity className="size-4" />
            </span>
            <div>
              <p className="font-heading text-xs font-bold text-text">24/7 Rx Care</p>
              <p className="text-[10px] text-text-muted">Fast prescription review</p>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="animate-auth-float-slow pointer-events-none fixed right-10 bottom-14 hidden items-center gap-2.5 rounded-2xl border border-border/80 bg-surface/85 px-4 py-2.5 shadow-card backdrop-blur-md lg:flex xl:right-20"
          >
            <span className="flex size-8 items-center justify-center rounded-xl bg-primary-subtle text-success">
              <ShieldCheck className="size-4" />
            </span>
            <div>
              <p className="font-heading text-xs font-bold text-text">Auto-Refill Reminders</p>
              <p className="text-[10px] text-text-muted">Email &amp; WhatsApp alerts</p>
            </div>
          </div>
        </>
      )}

      <main className="relative z-10 w-full max-w-[26.5rem]">
        {!isCurvedCard && (
          <div className="animate-auth-fade-up mb-6 flex justify-center">
            <BrandLogo />
          </div>
        )}
        <Outlet />
      </main>
    </div>
  )
}
