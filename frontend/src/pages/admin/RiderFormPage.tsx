import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MessageCircle,
  Save,
  ShieldCheck,
  UserPlus,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router'
import { z } from 'zod'
import { ErrorState } from '../../components/ui/ErrorState'
import { FormAlert } from '../../components/ui/FormAlert'
import { LoadingState } from '../../components/ui/LoadingState'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useToast } from '../../hooks/useToast'
import { createRider, fetchRider, updateRider } from '../../services/rider.service'
import type { Rider } from '../../types/user'
import { applyFieldErrors, getErrorMessage } from '../../utils/apiError'
import { optionalEmailField, phoneField, requiredText } from '../../utils/validation'
import { TemporaryPasswordDialog } from './TemporaryPasswordDialog'

const riderSchema = z.object({
  fullName: requiredText("Enter the rider's full name.").min(2, "Enter the rider's full name."),
  phone: phoneField,
  email: optionalEmailField,
  vehicleNumber: z.string().trim().max(20, 'That vehicle number is too long.'),
  notes: z.string().trim().max(500, 'Please keep notes under 500 characters.'),
})

type RiderValues = z.infer<typeof riderSchema>

const RIDERS_PATH = '/admin/riders'

const INPUT_BASE =
  'h-11 w-full rounded-[10px] border border-border-strong bg-surface px-3.5 text-sm text-text placeholder:text-text-muted transition-colors duration-150 focus:border-primary-dark focus:outline-none focus:ring-2 focus:ring-primary/20'

export default function RiderFormPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()
  const showToast = useToast()

  const [formError, setFormError] = useState<string | null>(null)
  const [passwordMode, setPasswordMode] = useState<'auto' | 'custom'>('auto')
  const [customPassword, setCustomPassword] = useState('')
  const [customPasswordError, setCustomPasswordError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [created, setCreated] = useState<{ rider: Rider; temporaryPassword: string } | null>(null)

  const existing = useAsyncData<Rider | null>(
    (signal) => (id ? fetchRider(id, signal) : Promise.resolve(null)),
    [id],
  )

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RiderValues>({
    resolver: zodResolver(riderSchema),
    defaultValues: { fullName: '', phone: '', email: '', vehicleNumber: '', notes: '' },
  })

  useEffect(() => {
    if (!existing.data) return
    reset({
      fullName: existing.data.fullName,
      phone: existing.data.phone,
      email: existing.data.email ?? '',
      vehicleNumber: existing.data.riderProfile.vehicleNumber ?? '',
      notes: existing.data.riderProfile.notes ?? '',
    })
  }, [existing.data, reset])

  async function onSubmit(values: RiderValues) {
    setFormError(null)
    setCustomPasswordError(null)

    if (!id && passwordMode === 'custom') {
      const trimmed = customPassword.trim()
      if (trimmed.length < 8) {
        setCustomPasswordError('Use at least 8 characters.')
        return
      }
      if (!/[A-Za-z]/.test(trimmed) || !/\d/.test(trimmed)) {
        setCustomPasswordError('Include at least one letter and one number.')
        return
      }
    }

    try {
      if (id) {
        await updateRider(id, values)
        showToast('Rider details saved.', 'success')
        navigate(RIDERS_PATH)
      } else {
        const result = await createRider({
          ...values,
          ...(passwordMode === 'custom' && customPassword.trim()
            ? { customPassword: customPassword.trim() }
            : {}),
        })
        setCreated(result)
      }
    } catch (error) {
      if (!applyFieldErrors(error, setError)) setFormError(getErrorMessage(error))
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="space-y-1.5">
        <Link
          to={RIDERS_PATH}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary transition-colors hover:text-primary-dark"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Riders
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[28px]">
            {isEditing ? 'Edit Rider' : 'Add Rider'}
          </h1>
          {isEditing && existing.data?.riderProfile.riderId && (
            <span className="rounded-md bg-primary-subtle px-2.5 py-1 font-mono text-xs font-bold text-primary-dark">
              {existing.data.riderProfile.riderId}
            </span>
          )}
        </div>
        <p className="text-sm text-text-muted">
          {isEditing
            ? 'Update contact details, vehicle plate, or delivery notes for this rider.'
            : 'Create a delivery rider account. Only admins can add riders for store security.'}
        </p>
      </div>

      {isEditing && existing.isLoading ? (
        <LoadingState label="Loading rider details..." />
      ) : isEditing && existing.error ? (
        <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <ErrorState message={getErrorMessage(existing.error)} onRetry={existing.reload} />
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid items-start gap-6 lg:grid-cols-12">
          {/* Left Form Card (8 cols) */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6 lg:col-span-8">
            <h2 className="font-heading text-base font-bold text-text">Rider Details</h2>
            <p className="mt-0.5 text-xs text-text-muted">
              The 10-digit mobile number will be used to sign in at the login portal.
            </p>

            {formError && (
              <div className="mt-4">
                <FormAlert>{formError}</FormAlert>
              </div>
            )}

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="rider-fullName" className="mb-1.5 block text-xs font-semibold text-text">
                  Full Name <span className="text-danger">*</span>
                </label>
                <input
                  id="rider-fullName"
                  placeholder="e.g. Suresh Kumar"
                  {...register('fullName')}
                  className={INPUT_BASE}
                />
                {errors.fullName && (
                  <p className="mt-1 text-xs font-medium text-danger-text">{errors.fullName.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="rider-phone" className="mb-1.5 block text-xs font-semibold text-text">
                  Mobile Number <span className="text-danger">*</span>
                </label>
                <input
                  id="rider-phone"
                  inputMode="numeric"
                  placeholder="10-digit number"
                  {...register('phone')}
                  className={`${INPUT_BASE} tabular-nums`}
                />
                {errors.phone && (
                  <p className="mt-1 text-xs font-medium text-danger-text">{errors.phone.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="rider-vehicle" className="mb-1.5 block text-xs font-semibold text-text">
                  Vehicle Number <span className="font-normal text-text-muted">(Optional)</span>
                </label>
                <input
                  id="rider-vehicle"
                  placeholder="e.g. GJ-05-AB-1234"
                  {...register('vehicleNumber')}
                  className={`${INPUT_BASE} uppercase`}
                />
                {errors.vehicleNumber && (
                  <p className="mt-1 text-xs font-medium text-danger-text">{errors.vehicleNumber.message}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="rider-email" className="mb-1.5 block text-xs font-semibold text-text">
                  Email Address <span className="font-normal text-text-muted">(Optional — auto-emails login details)</span>
                </label>
                <input
                  id="rider-email"
                  type="email"
                  placeholder="e.g. rider@gmail.com"
                  {...register('email')}
                  className={INPUT_BASE}
                />
                {errors.email && (
                  <p className="mt-1 text-xs font-medium text-danger-text">{errors.email.message}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="rider-notes" className="mb-1.5 block text-xs font-semibold text-text">
                  Internal Notes <span className="font-normal text-text-muted">(Optional)</span>
                </label>
                <textarea
                  id="rider-notes"
                  rows={3}
                  placeholder="e.g. Morning shift, covers Kim & surrounding area"
                  {...register('notes')}
                  className="min-h-[84px] w-full resize-y rounded-[10px] border border-border-strong bg-surface px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted transition-colors duration-150 focus:border-primary-dark focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {errors.notes && (
                  <p className="mt-1 text-xs font-medium text-danger-text">{errors.notes.message}</p>
                )}
              </div>
            </div>

            {/* Password Option (Create Mode Only) */}
            {!isEditing && (
              <div className="mt-5 border-t border-border pt-5">
                <div className="mb-3 flex items-center gap-2">
                  <KeyRound className="size-4 text-primary" aria-hidden="true" />
                  <h3 className="font-heading text-sm font-bold text-text">Login Password</h3>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordMode('auto')
                      setCustomPasswordError(null)
                    }}
                    aria-pressed={passwordMode === 'auto'}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      passwordMode === 'auto'
                        ? 'border-primary-dark bg-primary-subtle/60 ring-1 ring-primary-dark/30'
                        : 'border-border bg-surface hover:border-border-strong'
                    }`}
                  >
                    <p className="font-heading text-xs font-bold text-text">
                      Auto-Generate Password
                    </p>
                    <p className="mt-0.5 text-[11px] text-text-secondary">
                      Recommended. Generates a secure temporary password shown once.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPasswordMode('custom')}
                    aria-pressed={passwordMode === 'custom'}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      passwordMode === 'custom'
                        ? 'border-primary-dark bg-primary-subtle/60 ring-1 ring-primary-dark/30'
                        : 'border-border bg-surface hover:border-border-strong'
                    }`}
                  >
                    <p className="font-heading text-xs font-bold text-text">
                      Set Custom Password
                    </p>
                    <p className="mt-0.5 text-[11px] text-text-secondary">
                      Choose the rider&apos;s login password yourself right now.
                    </p>
                  </button>
                </div>

                {passwordMode === 'custom' && (
                  <div className="mt-3">
                    <label htmlFor="rider-custom-password" className="mb-1.5 block text-xs font-semibold text-text">
                      Custom Password
                    </label>
                    <div className="relative">
                      <input
                        id="rider-custom-password"
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Min 8 chars, include a letter & number"
                        value={customPassword}
                        onChange={(e) => {
                          setCustomPassword(e.target.value)
                          setCustomPasswordError(null)
                        }}
                        className={`${INPUT_BASE} pr-11`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-text-muted hover:text-text"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                    {customPasswordError && (
                      <p className="mt-1 text-xs font-medium text-danger-text">{customPasswordError}</p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Footer Buttons */}
            <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-end">
              <Link
                to={RIDERS_PATH}
                className="inline-flex h-10 items-center justify-center rounded-[10px] border border-border-strong bg-surface px-5 font-heading text-xs font-semibold text-text-secondary transition-colors hover:bg-surface-muted hover:text-text"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[10px] bg-primary-dark px-5 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary disabled:opacity-60"
              >
                {isEditing ? <Save className="size-4" aria-hidden="true" /> : <UserPlus className="size-4" aria-hidden="true" />}
                <span>{isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Rider Account'}</span>
              </button>
            </div>
          </section>

          {/* Right Helper Info Card (4 cols) */}
          <aside className="lg:col-span-4 lg:sticky lg:top-6">
            <div className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
              <div className="flex items-center gap-2.5">
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary-subtle text-primary-dark">
                  <ShieldCheck className="size-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-heading text-sm font-bold text-text">How Rider Login Works</h2>
                  <p className="text-[11px] text-text-muted">Secure admin-only onboarding</p>
                </div>
              </div>

              <ul className="mt-4 space-y-3 border-t border-border pt-4 text-xs text-text-secondary">
                <li className="flex items-start gap-2.5">
                  <Bike className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    A unique <strong className="text-text">Rider ID</strong> (<code className="font-mono text-[11px]">RDR-XXXX</code>) is generated automatically.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <MessageCircle className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    After saving, share login details in 1 tap via <strong className="text-text">WhatsApp</strong> or Copy button.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    If you enter an <strong className="text-text">email address</strong>, credentials are also emailed automatically via Gmail SMTP.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  <span>
                    Riders log in with their <strong className="text-text">mobile number</strong> at <code className="font-mono text-[11px]">/login</code>.
                  </span>
                </li>
              </ul>
            </div>
          </aside>
        </form>
      )}

      <TemporaryPasswordDialog
        title="Rider Account Created"
        rider={created?.rider ?? null}
        temporaryPassword={created?.temporaryPassword ?? null}
        onClose={() => {
          setCreated(null)
          navigate(RIDERS_PATH)
        }}
      />
    </div>
  )
}
