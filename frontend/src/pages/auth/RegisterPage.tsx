import { zodResolver } from '@hookform/resolvers/zod'
import axios from 'axios'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, MapPin, Phone, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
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
  'h-11 w-full rounded-xl border border-border-strong bg-surface pr-4 pl-10 text-base text-text transition-all duration-150 placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/20 aria-invalid:border-danger md:text-sm'

const plainInputClasses =
  'h-11 w-full rounded-xl border border-border-strong bg-surface px-3.5 text-base text-text transition-all duration-150 placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-3 focus:ring-primary/20 aria-invalid:border-danger md:text-sm'

function getPasswordStrength(pw: string): { score: number; label: string; color: string } {
  if (!pw) return { score: 0, label: '', color: 'bg-border' }
  let score = 0
  if (pw.length >= 8) score += 1
  if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) score += 1
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score += 1
  if (score === 1) return { score: 1, label: 'Weak', color: 'bg-danger' }
  if (score === 2) return { score: 2, label: 'Good', color: 'bg-warning' }
  return { score: 3, label: 'Strong', color: 'bg-success' }
}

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
    control,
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

  const watchedPassword = useWatch({ control, name: 'password', defaultValue: '' })
  const passwordStrength = getPasswordStrength(watchedPassword)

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
    <div className="animate-auth-fade-up rounded-2xl border border-border bg-surface p-6 shadow-card sm:p-8">
      <div className={isShaking ? 'animate-auth-shake' : ''}>
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[1.75rem]">
            Create account
          </h1>
          <p className="mt-1 text-sm text-text-muted">Register as a CK Medical customer in 2 quick steps.</p>

          <div className="mt-4 inline-flex items-center gap-1 rounded-xl border border-border bg-surface-muted p-1 text-xs font-medium text-text-secondary">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`rounded-lg px-3.5 py-1.5 transition-all duration-150 ${
                step === 1
                  ? 'bg-primary font-semibold text-white shadow-card'
                  : 'hover:text-text'
              }`}
            >
              1. Account
            </button>
            <button
              type="button"
              onClick={handleNextStep}
              className={`rounded-lg px-3.5 py-1.5 transition-all duration-150 ${
                step === 2
                  ? 'bg-primary font-semibold text-white shadow-card'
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
                <div className="flex items-center justify-between gap-2 pt-1.5">
                  <p className="text-[11px] text-text-muted">{PASSWORD_HINT}</p>
                  {passwordStrength.score > 0 && (
                    <span className="text-[11px] font-semibold text-text-secondary">
                      {passwordStrength.label}
                    </span>
                  )}
                </div>
                {passwordStrength.score > 0 && (
                  <div className="mt-1 grid grid-cols-3 gap-1">
                    {[1, 2, 3].map((lvl) => (
                      <span
                        key={lvl}
                        className={`h-1 rounded-full transition-colors ${
                          passwordStrength.score >= lvl ? passwordStrength.color : 'bg-border'
                        }`}
                      />
                    ))}
                  </div>
                )}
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
                  className="group flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary font-heading text-sm font-semibold text-white shadow-card transition-all duration-150 hover:bg-primary-dark active:scale-[0.98]"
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
                  className="w-full rounded-xl sm:flex-1"
                >
                  {isSubmitting ? 'Creating...' : 'Create Account'}
                </PrimaryButton>
              </div>
            </>
          )}
        </form>

        <p className="mt-6 border-t border-border pt-5 text-center text-xs text-text-secondary">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-semibold text-primary underline underline-offset-2 transition-colors hover:text-primary-dark"
          >
            Sign In
          </Link>
        </p>
      </div>
    </div>
  )
}
