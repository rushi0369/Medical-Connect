import { zodResolver } from '@hookform/resolvers/zod'
import axios from 'axios'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, MapPin, Phone, User, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { z } from 'zod'
import { OutlineButton, PrimaryButton } from '../../components/ui/Button'
import { FormAlert } from '../../components/ui/FormAlert'
import { useAuth } from '../../hooks/useAuth'
import { applyFieldErrors, getErrorMessage } from '../../utils/apiError'
import {
  newPasswordField,
  optionalEmailField,
  PASSWORD_HINT,
  phoneField,
  requiredText,
} from '../../utils/validation'

const registerSchema = z
  .object({
    fullName: requiredText('Enter your full name.').min(2, 'Enter your full name.'),
    phone: phoneField,
    email: optionalEmailField,
    password: newPasswordField,
    confirmPassword: z.string().min(1, 'Type your password again.'),
    address: z.object({
      fullAddress: requiredText('Enter your full address.').min(5, 'Enter your full address.'),
      area: requiredText('Enter your area or locality.').min(2, 'Enter your area or locality.'),
      city: requiredText('Enter your city.').min(2, 'Enter your city.'),
      state: requiredText('Enter your state.').min(2, 'Enter your state.'),
      pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pincode.'),
      deliveryInstructions: z.string().trim().max(300, 'Please keep this under 300 characters.'),
    }),
  })
  .refine((values) => values.password === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'The two passwords do not match.',
  })

type RegisterValues = z.infer<typeof registerSchema>

const fieldInputClasses =
  'h-12 w-full rounded-xl border border-border-strong bg-surface pr-4 pl-11 text-base text-text transition-all duration-150 placeholder:text-text-muted focus:border-primary-dark focus:outline-none focus:ring-3 focus:ring-primary-medium/25 aria-invalid:border-danger md:text-sm'

const plainInputClasses =
  'h-12 w-full rounded-xl border border-border-strong bg-surface px-4 text-base text-text transition-all duration-150 placeholder:text-text-muted focus:border-primary-dark focus:outline-none focus:ring-3 focus:ring-primary-medium/25 aria-invalid:border-danger md:text-sm'

export default function RegisterPage() {
  const { register: createAccount } = useAuth()
  const [step, setStep] = useState<1 | 2>(1)
  const [formError, setFormError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isShaking, setIsShaking] = useState(false)

  const {
    register,
    handleSubmit,
    trigger,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      password: '',
      confirmPassword: '',
      address: { fullAddress: '', area: '', city: '', state: '', pincode: '', deliveryInstructions: '' },
    },
  })

  useEffect(() => {
    if (!isShaking) return
    const timer = window.setTimeout(() => setIsShaking(false), 350)
    return () => window.clearTimeout(timer)
  }, [isShaking])

  function triggerShake() {
    setIsShaking(false)
    window.requestAnimationFrame(() => setIsShaking(true))
  }

  async function handleNextStep() {
    setFormError(null)
    const valid = await trigger(['fullName', 'phone', 'email', 'password', 'confirmPassword'])
    if (!valid) {
      triggerShake()
      return
    }
    setStep(2)
  }

  async function onSubmit({ confirmPassword: _confirmPassword, ...values }: RegisterValues) {
    setFormError(null)
    setIsShaking(false)
    try {
      await createAccount(values)
    } catch (error) {
      const handledFields = applyFieldErrors(error, setError)
      if (!handledFields) {
        setFormError(getErrorMessage(error))
      } else if (axios.isAxiosError(error)) {
        const fieldErrors = error.response?.data?.error?.details?.fieldErrors as Record<string, string[]> | undefined
        if (fieldErrors && Object.keys(fieldErrors).some((field) => !field.startsWith('address.'))) {
          setStep(1)
        }
      }
      triggerShake()
    }
  }

  function onInvalid() {
    triggerShake()
  }

  return (
    <div className="animate-auth-fade-up overflow-hidden rounded-[32px] border border-primary-light/70 bg-surface shadow-[0_24px_60px_-16px_rgba(15,42,29,0.22)]">
      <div className={`px-6 pt-8 pb-4 sm:px-8 ${isShaking ? 'animate-auth-shake' : ''}`}>
        <div className="text-center">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[1.75rem]">Hello</h1>
          <p className="mt-1 text-xs text-text-muted">Create your CK Medical account</p>

          <div className="mt-4 inline-flex items-center gap-1 rounded-full border border-border bg-background p-1 text-xs font-medium text-text-secondary">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`rounded-full px-3.5 py-1.5 transition-all duration-150 ${
                step === 1
                  ? 'bg-primary-dark font-semibold text-white shadow-xs'
                  : 'hover:text-text'
              }`}
            >
              1. Account
            </button>
            <button
              type="button"
              onClick={handleNextStep}
              className={`rounded-full px-3.5 py-1.5 transition-all duration-150 ${
                step === 2
                  ? 'bg-primary-dark font-semibold text-white shadow-xs'
                  : 'hover:text-text'
              }`}
            >
              2. Address
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="mt-5 space-y-3.5">
          {formError && <FormAlert>{formError}</FormAlert>}

          {step === 1 ? (
            <>
              <div>
                <div className="group relative transition-transform duration-150 focus-within:-translate-y-0.5">
                  <User
                    className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-primary-dark"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Full name"
                    placeholder="Full name"
                    autoComplete="name"
                    aria-invalid={Boolean(errors.fullName) || undefined}
                    className={fieldInputClasses}
                    {...register('fullName')}
                  />
                </div>
                {errors.fullName?.message && (
                  <p role="alert" className="mt-1 pl-1 text-xs font-medium text-danger-text">
                    {errors.fullName.message}
                  </p>
                )}
              </div>

              <div>
                <div className="group relative transition-transform duration-150 focus-within:-translate-y-0.5">
                  <Phone
                    className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-primary-dark"
                    aria-hidden="true"
                  />
                  <input
                    type="tel"
                    inputMode="tel"
                    aria-label="Mobile number"
                    placeholder="Mobile number (10 digits)"
                    autoComplete="tel"
                    aria-invalid={Boolean(errors.phone) || undefined}
                    className={fieldInputClasses}
                    {...register('phone')}
                  />
                </div>
                {errors.phone?.message && (
                  <p role="alert" className="mt-1 pl-1 text-xs font-medium text-danger-text">
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div>
                <div className="group relative transition-transform duration-150 focus-within:-translate-y-0.5">
                  <Mail
                    className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-primary-dark"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    aria-label="Email address"
                    placeholder="Email ID (optional, for refill alerts)"
                    autoComplete="email"
                    aria-invalid={Boolean(errors.email) || undefined}
                    className={fieldInputClasses}
                    {...register('email')}
                  />
                </div>
                {errors.email?.message && (
                  <p role="alert" className="mt-1 pl-1 text-xs font-medium text-danger-text">
                    {errors.email.message}
                  </p>
                )}
              </div>

              <div>
                <div className="group relative transition-transform duration-150 focus-within:-translate-y-0.5">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-primary-dark"
                    aria-hidden="true"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    aria-label="Password"
                    placeholder="Password"
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.password) || undefined}
                    className={`${fieldInputClasses} pr-11`}
                    {...register('password')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((current) => !current)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                <p className="mt-1 pl-1 text-[11px] text-text-muted">{PASSWORD_HINT}</p>
                {errors.password?.message && (
                  <p role="alert" className="mt-0.5 pl-1 text-xs font-medium text-danger-text">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <div>
                <div className="group relative transition-transform duration-150 focus-within:-translate-y-0.5">
                  <Lock
                    className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-primary-dark"
                    aria-hidden="true"
                  />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    aria-label="Confirm password"
                    placeholder="Confirm password"
                    autoComplete="new-password"
                    aria-invalid={Boolean(errors.confirmPassword) || undefined}
                    className={`${fieldInputClasses} pr-11`}
                    {...register('confirmPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((current) => !current)}
                    aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    aria-pressed={showConfirmPassword}
                    className="absolute top-1/2 right-2 flex size-9 -translate-y-1/2 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-surface-muted hover:text-text"
                  >
                    {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {errors.confirmPassword?.message && (
                  <p role="alert" className="mt-1 pl-1 text-xs font-medium text-danger-text">
                    {errors.confirmPassword.message}
                  </p>
                )}
              </div>

              <div className="pt-1.5">
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="group flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary-dark font-heading text-sm font-bold tracking-wider text-white uppercase shadow-[0_8px_20px_-6px_rgba(15,42,29,0.5)] transition-all duration-150 hover:bg-primary active:scale-[0.98]"
                >
                  <span>Next: Address</span>
                  <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <div className="group relative transition-transform duration-150 focus-within:-translate-y-0.5">
                  <MapPin
                    className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-text-muted transition-colors group-focus-within:text-primary-dark"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Full address"
                    placeholder="House / Flat no., Building, Street"
                    autoComplete="street-address"
                    aria-invalid={Boolean(errors.address?.fullAddress) || undefined}
                    className={fieldInputClasses}
                    {...register('address.fullAddress')}
                  />
                </div>
                {errors.address?.fullAddress?.message && (
                  <p role="alert" className="mt-1 pl-1 text-xs font-medium text-danger-text">
                    {errors.address.fullAddress.message}
                  </p>
                )}
              </div>

              <div>
                <input
                  type="text"
                  aria-label="Area or locality"
                  placeholder="Area or locality"
                  aria-invalid={Boolean(errors.address?.area) || undefined}
                  className={plainInputClasses}
                  {...register('address.area')}
                />
                {errors.address?.area?.message && (
                  <p role="alert" className="mt-1 pl-1 text-xs font-medium text-danger-text">
                    {errors.address.area.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input
                    type="text"
                    aria-label="City"
                    placeholder="City"
                    autoComplete="address-level2"
                    aria-invalid={Boolean(errors.address?.city) || undefined}
                    className={plainInputClasses}
                    {...register('address.city')}
                  />
                  {errors.address?.city?.message && (
                    <p role="alert" className="mt-1 pl-1 text-xs font-medium text-danger-text">
                      {errors.address.city.message}
                    </p>
                  )}
                </div>
                <div>
                  <input
                    type="text"
                    aria-label="State"
                    placeholder="State"
                    autoComplete="address-level1"
                    aria-invalid={Boolean(errors.address?.state) || undefined}
                    className={plainInputClasses}
                    {...register('address.state')}
                  />
                  {errors.address?.state?.message && (
                    <p role="alert" className="mt-1 pl-1 text-xs font-medium text-danger-text">
                      {errors.address.state.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    aria-label="Pincode"
                    placeholder="6-digit Pincode"
                    autoComplete="postal-code"
                    aria-invalid={Boolean(errors.address?.pincode) || undefined}
                    className={plainInputClasses}
                    {...register('address.pincode')}
                  />
                  {errors.address?.pincode?.message && (
                    <p role="alert" className="mt-1 pl-1 text-xs font-medium text-danger-text">
                      {errors.address.pincode.message}
                    </p>
                  )}
                </div>
                <div>
                  <input
                    type="text"
                    aria-label="Delivery instructions"
                    placeholder="Note (optional)"
                    className={plainInputClasses}
                    {...register('address.deliveryInstructions')}
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse items-center justify-center gap-2.5 pt-2 sm:flex-row">
                <OutlineButton
                  type="button"
                  icon={ArrowLeft}
                  onClick={() => setStep(1)}
                  className="w-full rounded-full sm:w-auto"
                >
                  Back
                </OutlineButton>
                <PrimaryButton
                  type="submit"
                  isLoading={isSubmitting}
                  className="w-full rounded-full bg-primary-dark font-bold tracking-wider uppercase shadow-[0_8px_20px_-6px_rgba(15,42,29,0.5)] hover:bg-primary sm:flex-1"
                >
                  {isSubmitting ? 'Creating...' : 'Create Account'}
                </PrimaryButton>
              </div>
            </>
          )}
        </form>

        <p className="mt-4 text-center text-xs text-text-secondary">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-bold text-primary underline underline-offset-2 transition-colors hover:text-primary-dark"
          >
            Login
          </Link>
        </p>
      </div>

      {/* Bottom Smooth Botanical Aurora & Layered Wave Footer (matches Login Option A) */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#0B1F15] via-[#1B3D2B] to-[#305036] pt-16 pb-6 text-center text-white">
        {/* Velvety drifting aurora glow orbs */}
        <div
          aria-hidden="true"
          className="animate-auth-aurora pointer-events-none absolute -bottom-12 -right-12 size-44 rounded-full bg-primary-medium/45 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-auth-aurora-alt pointer-events-none absolute -bottom-10 -left-14 size-44 rounded-full bg-primary-light/30 blur-3xl"
        />

        {/* Three-layer silky inverted S-curve waves from white form into aurora footer */}
        <svg
          viewBox="0 0 460 80"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="animate-auth-wave-slow pointer-events-none absolute -top-px -left-[8%] h-18 w-[116%]"
        >
          <path
            d="M0,54 C95,12 185,72 275,54 C355,38 410,68 460,56 L460,0 L0,0 Z"
            fill="#AEC3B0"
            fillOpacity="0.38"
          />
        </svg>

        <svg
          viewBox="0 0 460 80"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="animate-auth-wave pointer-events-none absolute -top-px -left-[8%] h-16 w-[116%]"
        >
          <path
            d="M0,42 C110,6 200,62 310,50 C385,42 425,58 460,46 L460,0 L0,0 Z"
            fill="#E3EED4"
            fillOpacity="0.58"
          />
        </svg>

        <svg
          viewBox="0 0 400 66"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-px h-13 w-full"
        >
          <path
            d="M0,38 C90,4 190,54 290,42 C345,36 378,28 400,20 L400,0 L0,0 Z"
            fill="#FFFFFF"
          />
        </svg>

        {/* Floating Glass Close / Back-to-Login Medallion */}
        <div className="relative z-10 -mt-12 flex justify-center">
          <div className="relative flex size-15 items-center justify-center">
            <span
              aria-hidden="true"
              className="animate-auth-pulse-ring absolute inset-1 rounded-full bg-primary-light/50"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full border border-white/40 bg-primary-subtle/35 backdrop-blur-sm"
            />
            <Link
              to="/login"
              aria-label="Back to login"
              title="Back to login"
              className="relative flex size-12 items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-white via-[#F6FAF4] to-[#E7F0E4] text-primary shadow-[0_10px_24px_-4px_rgba(15,42,29,0.25)] transition-transform duration-150 hover:scale-105"
            >
              <X className="size-5" strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Subtle brand pill footer */}
        <div className="relative z-10 mt-3.5 flex justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-0.5 text-[10px] font-medium tracking-wide text-primary-subtle/90 backdrop-blur-md">
            <span className="inline-flex size-1.5 rounded-full bg-[#B9E6BA]" aria-hidden="true" />
            CK Medical &bull; Verified Pharmacy
          </span>
        </div>
      </div>
    </div>
  )
}
