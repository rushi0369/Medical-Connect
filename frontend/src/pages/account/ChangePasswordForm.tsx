import axios from 'axios'
import { zodResolver } from '@hookform/resolvers/zod'
import { KeyRound, Mail } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { PrimaryButton } from '../../components/ui/Button'
import { FormAlert } from '../../components/ui/FormAlert'
import { OtpInput } from '../../components/ui/OtpInput'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { useAuth } from '../../hooks/useAuth'
import { changePassword, requestPasswordChangeOtp } from '../../services/auth.service'
import { applyFieldErrors, getErrorMessage } from '../../utils/apiError'
import { newPasswordField, PASSWORD_HINT } from '../../utils/validation'

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: newPasswordField,
    confirmPassword: z.string().min(1, 'Type your new password again.'),
  })
  .refine((values) => values.newPassword === values.confirmPassword, {
    path: ['confirmPassword'],
    message: 'The two passwords do not match.',
  })

type ChangePasswordValues = z.infer<typeof changePasswordSchema>

interface ChangePasswordFormProps {
  currentPasswordLabel?: string
  requireEmailOtp?: boolean
  onChanged: () => void
}

const RESEND_COOLDOWN_SECONDS = 30

/** Used both on the profile page and when a temporary password must be replaced. */
export function ChangePasswordForm({
  currentPasswordLabel = 'Current password',
  requireEmailOtp = false,
  onChanged,
}: ChangePasswordFormProps) {
  const { user, setUser } = useAuth()
  const [formError, setFormError] = useState<string | null>(null)
  const [otpSentMessage, setOtpSentMessage] = useState<string | null>(null)
  const [otpRequested, setOtpRequested] = useState(false)
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState<string | null>(null)
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [resendSeconds, setResendSeconds] = useState(0)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  })

  useEffect(() => {
    if (resendSeconds <= 0) return
    const timer = setTimeout(() => setResendSeconds((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendSeconds])

  async function handleSendOtp() {
    setFormError(null)
    setOtpError(null)
    setOtpSentMessage(null)

    try {
      setIsSendingOtp(true)
      const res = await requestPasswordChangeOtp()
      setOtpRequested(true)
      setResendSeconds(RESEND_COOLDOWN_SECONDS)
      setOtpSentMessage(res.message || `A 6-digit verification code has been sent to ${res.data.maskedEmail}.`)
    } catch (error) {
      setFormError(getErrorMessage(error, 'Could not send OTP email.'))
    } finally {
      setIsSendingOtp(false)
    }
  }

  async function onSubmit({ currentPassword, newPassword }: ChangePasswordValues) {
    setFormError(null)
    setOtpError(null)

    if (requireEmailOtp) {
      if (!otpRequested) {
        await handleSendOtp()
        return
      }
      if (!/^\d{6}$/.test(otp.trim())) {
        setOtpError('Enter the 6-digit verification code sent to your email.')
        return
      }
    }

    try {
      const updated = await changePassword({
        currentPassword,
        newPassword,
        ...(requireEmailOtp ? { otp: otp.trim() } : {}),
      })
      setUser(updated)
      reset()
      setOtp('')
      setOtpRequested(false)
      setOtpSentMessage(null)
      setResendSeconds(0)
      onChanged()
    } catch (error) {
      if (axios.isAxiosError(error)) {
        const otpMessages = error.response?.data?.error?.details?.fieldErrors?.otp
        if (Array.isArray(otpMessages) && otpMessages[0]) {
          setOtpError(otpMessages[0])
          return
        }
      }
      if (!applyFieldErrors(error, setError)) {
        setFormError(getErrorMessage(error))
      }
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {formError && <FormAlert>{formError}</FormAlert>}
      {otpSentMessage && <FormAlert tone="success">{otpSentMessage}</FormAlert>}

      {requireEmailOtp && !user?.email && (
        <div role="status" className="rounded-control border border-warning/40 bg-warning-subtle p-3 text-xs font-medium text-warning">
          Add an email address in Edit Profile to receive 6-digit OTP codes via email.
        </div>
      )}

      <PasswordInput
        label={currentPasswordLabel}
        autoComplete="current-password"
        error={errors.currentPassword?.message}
        {...register('currentPassword')}
      />
      <PasswordInput
        label="New password"
        autoComplete="new-password"
        hint={PASSWORD_HINT}
        error={errors.newPassword?.message}
        {...register('newPassword')}
      />
      <PasswordInput
        label="Confirm new password"
        autoComplete="new-password"
        error={errors.confirmPassword?.message}
        {...register('confirmPassword')}
      />

      {requireEmailOtp && otpRequested && (
        <div className="rounded-control border border-border bg-surface p-4 shadow-card">
          <OtpInput
            value={otp}
            onChange={(val) => {
              setOtp(val)
              setOtpError(null)
            }}
            error={otpError ?? undefined}
            disabled={isSubmitting || isSendingOtp}
            label="Enter your OTP code here"
          />
          <div className="mt-4 flex items-center justify-end gap-1.5 text-xs">
            <span className="text-text-muted">Didn&apos;t receive the OTP?</span>
            <button
              type="button"
              disabled={isSendingOtp || resendSeconds > 0}
              onClick={handleSendOtp}
              className="font-heading font-bold tracking-wide text-primary uppercase transition-colors hover:text-primary-dark disabled:cursor-not-allowed disabled:text-text-muted"
            >
              {resendSeconds > 0 ? `RESEND (${resendSeconds}s)` : 'RESEND'}
            </button>
          </div>
        </div>
      )}

      {requireEmailOtp && !otpRequested ? (
        <PrimaryButton
          type="submit"
          icon={Mail}
          isLoading={isSendingOtp}
          disabled={!user?.email}
        >
          {isSendingOtp ? 'Sending OTP...' : 'Send OTP to Email'}
        </PrimaryButton>
      ) : (
        <PrimaryButton type="submit" icon={KeyRound} isLoading={isSubmitting}>
          {requireEmailOtp ? 'Verify & Change password' : 'Change password'}
        </PrimaryButton>
      )}
    </form>
  )
}
