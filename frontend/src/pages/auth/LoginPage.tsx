import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react'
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
    <div
      className={`animate-auth-fade-up rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8 ${
        isShaking ? 'animate-auth-shake' : ''
      }`}
    >
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-subtle px-3 py-1 text-[11px] font-semibold text-primary">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          Verified Pharmacy Portal
        </span>
        <h1 className="mt-3 font-heading text-2xl font-bold tracking-tight text-text sm:text-[1.75rem]">
          Welcome back
        </h1>
        <p className="mt-1 text-sm text-text-muted">
          Sign in to your CK Medical account (Customer, Rider, or Store Admin).
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="mt-6 space-y-4">
        {searchParams.get('reset') === 'done' && !formError && (
          <FormAlert tone="success">Your password has been reset. You can now log in.</FormAlert>
        )}
        {formError && <FormAlert>{formError}</FormAlert>}

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
            Email or mobile number
          </label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Email or mobile number"
              placeholder="e.g. 9876543210 or name@example.com"
              autoComplete="username"
              aria-invalid={Boolean(errors.identifier) || undefined}
              className="h-11 w-full rounded-xl border border-border-strong bg-surface pr-4 pl-10 text-base text-text transition-all duration-150 placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/20 aria-invalid:border-danger md:text-sm"
              {...register('identifier')}
            />
          </div>
          {errors.identifier?.message && (
            <p role="alert" className="mt-1 text-xs font-medium text-danger-text">
              {errors.identifier.message}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold text-text-secondary">
            Password
          </label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              type={isPasswordVisible ? 'text' : 'password'}
              aria-label="Password"
              placeholder="Enter your password"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password) || undefined}
              className="h-11 w-full rounded-xl border border-border-strong bg-surface pr-11 pl-10 text-base text-text transition-all duration-150 placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/20 aria-invalid:border-danger md:text-sm"
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setIsPasswordVisible((current) => !current)}
              aria-label={isPasswordVisible ? 'Hide password' : 'Show password'}
              aria-pressed={isPasswordVisible}
              className="absolute top-1/2 right-2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
            >
              {isPasswordVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {errors.password?.message && (
            <p role="alert" className="mt-1 text-xs font-medium text-danger-text">
              {errors.password.message}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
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
          className="group flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-heading text-sm font-semibold text-white shadow-card transition-all duration-150 hover:bg-primary-dark active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65"
        >
          <span>{isSubmitting ? 'Signing in...' : 'Sign In'}</span>
          {!isSubmitting && (
            <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" />
          )}
        </button>
      </form>

      <p className="mt-6 border-t border-border pt-5 text-center text-xs text-text-secondary">
        New customer?{' '}
        <Link
          to="/register"
          className="font-semibold text-primary underline underline-offset-2 transition-colors hover:text-primary-dark"
        >
          Create an account
        </Link>
      </p>
    </div>
  )
}
