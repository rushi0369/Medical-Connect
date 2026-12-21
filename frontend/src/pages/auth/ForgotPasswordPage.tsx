import { ChevronLeft, Mail } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { PrimaryButton } from '../../components/ui/Button'
import { FormAlert } from '../../components/ui/FormAlert'
import { FormInput } from '../../components/ui/FormInput'
import { OtpInput } from '../../components/ui/OtpInput'
import { PasswordInput } from '../../components/ui/PasswordInput'
import { requestPasswordReset, resetPassword } from '../../services/auth.service'
import { getErrorMessage } from '../../utils/apiError'
import { PASSWORD_HINT } from '../../utils/validation'

const RESEND_COOLDOWN_SECONDS = 30

export default function ForgotPasswordPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const [step, setStep] = useState<'request' | 'verify'>('request')
  const [identifier, setIdentifier] = useState(searchParams.get('identifier') || '')
  const [otp, setOtp] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [maskedEmail, setMaskedEmail] = useState<string | null>(null)
  const [resendSeconds, setResendSeconds] = useState(0)

  useEffect(() => {
    if (resendSeconds <= 0) return
    const timer = setTimeout(() => setResendSeconds((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendSeconds])

  async function sendOtpRequest() {
    setError(null)
    setSuccessMessage(null)

    if (!identifier.trim()) {
      setError('Please enter your mobile number or email address.')
      return
    }

    try {
      setIsLoading(true)
      const res = await requestPasswordReset(identifier.trim())
      const data = res.data

      setMaskedEmail(data?.maskedEmail || null)
      setResendSeconds(RESEND_COOLDOWN_SECONDS)
      setSuccessMessage(
        res.message ||
          `A 6-digit verification code has been sent to ${data?.maskedEmail || identifier}. Please check your inbox.`,
      )
      setStep('verify')
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to send verification email. Please check your mobile/email.'))
    } finally {
      setIsLoading(false)
    }
  }

  async function handleRequestCode(e: FormEvent) {
    e.preventDefault()
    await sendOtpRequest()
  }

  async function handleResetPassword(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccessMessage(null)

    if (!otp.trim() || otp.trim().length !== 6) {
      setError('Please enter the 6-digit verification code sent to your email.')
      return
    }

    if (!newPassword) {
      setError('Please enter your new password.')
      return
    }

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters long.')
      return
    }

    if (!/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      setError('Password must contain at least one letter and one number.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('The two passwords do not match.')
      return
    }

    try {
      setIsLoading(true)
      await resetPassword({
        identifier: identifier.trim(),
        otp: otp.trim(),
        newPassword,
      })

      setSuccessMessage('Password reset successfully! Redirecting you to login...')
      setTimeout(() => {
        navigate('/login?reset=done', { replace: true })
      }, 1500)
    } catch (err) {
      setError(getErrorMessage(err, 'Could not reset password. Please check your verification code.'))
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="animate-auth-fade-up overflow-hidden rounded-[28px] border border-primary-light/70 bg-surface shadow-overlay">
      {/* Clean top navigation bar matching Verification screen */}
      <div className="relative flex items-center justify-center px-6 pt-6 pb-2">
        {step === 'verify' ? (
          <button
            type="button"
            onClick={() => {
              setStep('request')
              setOtp('')
              setError(null)
              setSuccessMessage(null)
            }}
            aria-label="Back to email or mobile"
            className="absolute left-5 inline-flex size-10 items-center justify-center rounded-full text-text transition-colors hover:bg-surface-muted"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </button>
        ) : (
          <Link
            to="/login"
            aria-label="Back to log in"
            className="absolute left-5 inline-flex size-10 items-center justify-center rounded-full text-text transition-colors hover:bg-surface-muted"
          >
            <ChevronLeft className="size-5" aria-hidden="true" />
          </Link>
        )}
        <h1 className="font-heading text-lg font-bold text-text">
          {step === 'verify' ? 'Verification' : 'Reset Password'}
        </h1>
      </div>

      <div className="px-6 pt-4 pb-8 sm:px-8">
        {step === 'request' ? (
          <>
            <p className="text-center text-sm leading-relaxed text-text-muted">
              Enter your registered email or mobile number. We will send a 6-digit verification code to your email.
            </p>

            <form onSubmit={handleRequestCode} className="mt-6 space-y-5">
              {error && <FormAlert tone="error">{error}</FormAlert>}
              {successMessage && <FormAlert tone="success">{successMessage}</FormAlert>}

              <FormInput
                label="Email or Mobile Number"
                placeholder="e.g. yourname@gmail.com or 8401331317"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />

              <PrimaryButton
                type="submit"
                icon={Mail}
                isLoading={isLoading}
                className="w-full rounded-full uppercase tracking-wider font-bold"
              >
                {isLoading ? 'Sending OTP...' : 'Send OTP'}
              </PrimaryButton>
            </form>

            <p className="mt-6 text-center text-xs text-text-secondary">
              Remembered your password?{' '}
              <Link
                to="/login"
                className="font-bold text-primary underline underline-offset-2 hover:text-primary-dark"
              >
                LOGIN
              </Link>
            </p>
          </>
        ) : (
          <form onSubmit={handleResetPassword} className="mt-2 space-y-5">
            <p className="text-center text-xs text-text-muted">
              Code sent to <strong className="text-text">{maskedEmail || identifier}</strong>
            </p>

            {error && <FormAlert tone="error">{error}</FormAlert>}
            {successMessage && <FormAlert tone="success">{successMessage}</FormAlert>}

            <div className="pt-2">
              <OtpInput
                value={otp}
                onChange={(val) => {
                  setOtp(val)
                  if (error) setError(null)
                }}
                disabled={isLoading}
                label="Enter your OTP code here"
              />

              <div className="mt-4 flex items-center justify-end gap-1.5 text-xs">
                <span className="text-text-muted">Didn&apos;t receive the OTP?</span>
                <button
                  type="button"
                  disabled={isLoading || resendSeconds > 0}
                  onClick={sendOtpRequest}
                  className="font-heading font-bold tracking-wide text-primary uppercase transition-colors hover:text-primary-dark disabled:cursor-not-allowed disabled:text-text-muted"
                >
                  {resendSeconds > 0 ? `RESEND (${resendSeconds}s)` : 'RESEND'}
                </button>
              </div>
            </div>

            <div className="space-y-3.5 border-t border-border pt-4">
              <PasswordInput
                label="New Password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                hint={PASSWORD_HINT}
              />

              <PasswordInput
                label="Confirm New Password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <PrimaryButton
              type="submit"
              isLoading={isLoading}
              className="w-full rounded-full uppercase tracking-wider font-bold"
            >
              {isLoading ? 'Verifying...' : 'VERIFY'}
            </PrimaryButton>
          </form>
        )}
      </div>
    </div>
  )
}
