import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Cross, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useSearchParams } from 'react-router'
import { z } from 'zod'
import { FormAlert } from '../../components/ui/FormAlert'
import { FormCheckbox } from '../../components/ui/FormCheckbox'
import { useAuth } from '../../hooks/useAuth'
import { getErrorMessage } from '../../utils/apiError'
import { requiredText } from '../../utils/validation'

const loginSchema = z.object({
  identifier: requiredText('Enter your email or mobile number.'),
  password: z.string().min(1, 'Enter your password.'),
  rememberMe: z.boolean(),
})

type LoginValues = z.infer<typeof loginSchema>

export default function LoginPage() {
  const { login } = useAuth()
  const [searchParams] = useSearchParams()
  const [formError, setFormError] = useState<string | null>(null)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [isShaking, setIsShaking] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { identifier: '', password: '', rememberMe: false },
  })

  useEffect(() => {
    if (!isShaking) return
    const timer = window.setTimeout(() => setIsShaking(false), 350)
    return () => window.clearTimeout(timer)
  }, [isShaking])

  async function onSubmit(values: LoginValues) {
    setFormError(null)
    setIsShaking(false)
    try {
      await login(values)
    } catch (error) {
      setFormError(getErrorMessage(error))
      setIsShaking(true)
    }
  }

  function onInvalid() {
    setIsShaking(false)
    window.requestAnimationFrame(() => setIsShaking(true))
  }

  return (
    <div className="animate-auth-fade-up overflow-hidden rounded-[32px] border border-primary-light/70 bg-surface shadow-[0_24px_60px_-16px_rgba(15,42,29,0.22)]">
      {/* Top Smooth Botanical Aurora Hero Banner */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0B1F15] via-[#1B3D2B] to-[#305036] px-6 pt-8 pb-24 text-center text-white">
        {/* Velvety drifting aurora glow orbs */}
        <div
          aria-hidden="true"
          className="animate-auth-aurora pointer-events-none absolute -top-14 -right-12 size-56 rounded-full bg-primary-medium/45 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-auth-aurora-alt pointer-events-none absolute -bottom-10 -left-16 size-52 rounded-full bg-primary-light/30 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 left-1/2 h-32 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-subtle/12 blur-3xl"
        />

        {/* Delicate top inner highlight sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary-subtle/35 to-transparent"
        />

        {/* Brand Lockup */}
        <div className="relative z-10 flex flex-col items-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-medium tracking-wide text-primary-subtle backdrop-blur-md">
            <span className="relative flex size-2">
              <span
                aria-hidden="true"
                className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#B9E6BA] opacity-70"
              />
              <span
                aria-hidden="true"
                className="relative inline-flex size-2 rounded-full bg-[#B9E6BA]"
              />
            </span>
            Verified Pharmacy
          </span>

          <p className="mt-4 font-heading text-[2rem] leading-tight font-bold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(15,42,29,0.3)]">
            CK Medical
          </p>
          <p className="mt-1.5 text-xs font-medium tracking-wide text-primary-subtle/85">
            Smart Pharmacy &bull; Doorstep Delivery
          </p>
        </div>

        {/* Three-layer silky S-curve wave transition into white form */}
        <svg
          viewBox="0 0 460 88"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="animate-auth-wave-slow pointer-events-none absolute -bottom-px -left-[8%] h-20 w-[116%]"
        >
          <path
            d="M0,26 C95,68 185,8 275,26 C355,42 410,12 460,24 L460,88 L0,88 Z"
            fill="#AEC3B0"
            fillOpacity="0.38"
          />
        </svg>

        <svg
          viewBox="0 0 460 88"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="animate-auth-wave pointer-events-none absolute -bottom-px -left-[8%] h-18 w-[116%]"
        >
          <path
            d="M0,38 C110,74 200,18 310,30 C385,38 425,22 460,34 L460,88 L0,88 Z"
            fill="#E3EED4"
            fillOpacity="0.58"
          />
        </svg>

        <svg
          viewBox="0 0 400 72"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-px h-14 w-full"
        >
          <path
            d="M0,30 C90,66 190,14 290,26 C345,32 378,40 400,48 L400,72 L0,72 Z"
            fill="#FFFFFF"
          />
        </svg>
      </div>

      {/* Floating Glass Medical Cross Medallion with Soft Pulse Halo */}
      <div className="relative z-10 -mt-16 flex justify-center">
        <div className="relative flex size-18 items-center justify-center">
          <span
            aria-hidden="true"
            className="animate-auth-pulse-ring absolute inset-1 rounded-full bg-primary-light/55"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border border-white/40 bg-primary-subtle/35 backdrop-blur-sm"
          />
          <span
            aria-hidden="true"
            className="relative flex size-14 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-white via-[#F6FAF4] to-[#E7F0E4] text-primary shadow-[0_10px_24px_-4px_rgba(15,42,29,0.2)] transition-transform duration-200 hover:scale-105"
          >
            <Cross className="size-6" strokeWidth={2.4} />
          </span>
        </div>
      </div>

      {/* Form Body */}
      <div className={`px-6 pt-3.5 pb-7 sm:px-8 ${isShaking ? 'animate-auth-shake' : ''}`}>
        <div className="text-center">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text">
            Welcome Back
          </h1>
          <p className="mt-1 text-xs text-text-muted">
            Sign in to your CK Medical account
          </p>

          {/* Subtle role compatibility chips */}
          <div className="mt-3 flex items-center justify-center gap-1.5" aria-label="Supported roles">
            {['Customer', 'Rider', 'Store Staff'].map((role) => (
              <span
                key={role}
                className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[10px] font-semibold text-text-secondary"
              >
                {role}
              </span>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="mt-5 space-y-3.5">
          {searchParams.get('reset') === 'done' && !formError && (
            <FormAlert tone="success">Your password has been reset. You can now log in.</FormAlert>
          )}
          {formError && <FormAlert>{formError}</FormAlert>}

          {/* Email or mobile input */}
          <div>
            <div className="group relative transition-transform duration-150 focus-within:-translate-y-0.5">
              <Mail
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-primary-dark"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Email or mobile number"
                placeholder="Email or mobile number"
                autoComplete="username"
                aria-invalid={Boolean(errors.identifier) || undefined}
                className="h-12 w-full rounded-xl border border-border-strong bg-surface pr-4 pl-11 text-base text-text transition-all duration-150 placeholder:text-text-muted focus:border-primary-dark focus:outline-none focus:ring-3 focus:ring-primary-medium/25 aria-invalid:border-danger md:text-sm"
                {...register('identifier')}
              />
            </div>
            {errors.identifier?.message && (
              <p role="alert" className="mt-1 pl-1 text-xs font-medium text-danger-text">
                {errors.identifier.message}
              </p>
            )}
          </div>

          {/* Password input */}
          <div>
            <div className="group relative transition-transform duration-150 focus-within:-translate-y-0.5">
              <Lock
                className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-primary-dark"
                aria-hidden="true"
              />
              <input
                type={isPasswordVisible ? 'text' : 'password'}
                aria-label="Password"
                placeholder="Password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password) || undefined}
                className="h-12 w-full rounded-xl border border-border-strong bg-surface pr-11 pl-11 text-base text-text transition-all duration-150 placeholder:text-text-muted focus:border-primary-dark focus:outline-none focus:ring-3 focus:ring-primary-medium/25 aria-invalid:border-danger md:text-sm"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setIsPasswordVisible((current) => !current)}
                aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
                aria-pressed={isPasswordVisible}
                className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
              >
                {isPasswordVisible ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {errors.password?.message && (
              <p role="alert" className="mt-1 pl-1 text-xs font-medium text-danger-text">
                {errors.password.message}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 pt-0.5">
            <FormCheckbox label="Remember me" {...register('rememberMe')} />
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-primary transition-colors hover:text-primary-dark"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="group relative mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary-dark font-heading text-sm font-bold tracking-wider text-white uppercase shadow-[0_8px_20px_-6px_rgba(15,42,29,0.5)] transition-all duration-150 hover:bg-primary active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65"
          >
            <span>{isSubmitting ? 'Signing in...' : 'Login'}</span>
            {!isSubmitting && (
              <ArrowRight
                className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-text-secondary">
          New customer?{' '}
          <Link
            to="/register"
            className="font-bold text-primary underline underline-offset-2 transition-colors hover:text-primary-dark"
          >
            Create an account
          </Link>
        </p>

        {/* Subtle security trust strip */}
        <div className="mt-5 flex items-center justify-center gap-4 border-t border-border pt-4 text-[11px] font-medium text-text-muted">
          <span className="inline-flex items-center gap-1">
            <Lock className="size-3.5 text-primary" aria-hidden="true" />
            Secure Login
          </span>
          <span className="h-3 w-px bg-border" aria-hidden="true" />
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
            Verified Pharmacy
          </span>
        </div>
      </div>
    </div>
  )
}
