import { Check, Copy, Mail, MessageCircle, Phone, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { PrimaryButton } from '../../components/ui/Button'
import { Modal } from '../../components/ui/Modal'
import type { Rider } from '../../types/user'

interface TemporaryPasswordDialogProps {
  title: string
  rider: Rider | null
  temporaryPassword: string | null
  onClose: () => void
}

/** Shown once right after creating a rider or resetting their credentials. */
export function TemporaryPasswordDialog({
  title,
  rider,
  temporaryPassword,
  onClose,
}: TemporaryPasswordDialogProps) {
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')

  async function copyPassword() {
    try {
      await navigator.clipboard.writeText(temporaryPassword ?? '')
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  function handleSendWhatsApp() {
    if (!rider || !temporaryPassword) return
    const cleanPhone = rider.phone.replace(/\D/g, '')
    const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone
    const message = `*CK MEDICAL STORE* | Delivery Rider Login

Hello *${rider.fullName}*,
Your delivery rider account for CK Medical is ready!

• *Rider ID:* ${rider.riderProfile.riderId}
• *Login Mobile:* ${rider.phone}
• *Password:* ${temporaryPassword}
• *Login Portal:* ${window.location.origin}/login

Please log in on your phone to view assigned deliveries.`

    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`, '_blank')
  }

  function close() {
    setCopyState('idle')
    onClose()
  }

  return (
    <Modal
      isOpen={Boolean(rider && temporaryPassword)}
      title={title}
      onClose={close}
      isDismissible={false}
      footer={
        <div className="flex w-full flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSendWhatsApp}
            className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-[#25D366] px-4 text-xs font-semibold text-white shadow-card transition-colors hover:bg-[#20ba59]"
          >
            <MessageCircle className="size-4" aria-hidden="true" />
            <span>Send via WhatsApp</span>
          </button>
          <PrimaryButton onClick={close} className="rounded-[10px] text-xs">
            Done (Saved)
          </PrimaryButton>
        </div>
      }
    >
      {rider && (
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-primary-light bg-primary-subtle px-3.5 py-3 text-xs text-primary-dark">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden="true" />
            <p>
              Share these login details with <strong>{rider.fullName}</strong>.
              {rider.email ? ' A copy has also been emailed to them automatically.' : ''}
            </p>
          </div>

          <dl className="space-y-3 rounded-xl border border-border bg-background p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="font-medium text-text-muted">Rider ID</dt>
              <dd className="rounded bg-surface px-2 py-0.5 font-mono font-bold text-text ring-1 ring-border">
                {rider.riderProfile.riderId}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="inline-flex items-center gap-1.5 font-medium text-text-muted">
                <Phone className="size-3.5" aria-hidden="true" />
                Login Mobile
              </dt>
              <dd className="font-semibold text-text tabular-nums">{rider.phone}</dd>
            </div>
            {rider.email && (
              <div className="flex items-center justify-between gap-2">
                <dt className="inline-flex items-center gap-1.5 font-medium text-text-muted">
                  <Mail className="size-3.5" aria-hidden="true" />
                  Email Sent To
                </dt>
                <dd className="truncate font-medium text-text">{rider.email}</dd>
              </div>
            )}
            <div className="border-t border-border pt-3">
              <dt className="mb-1.5 font-medium text-text-muted">Password (shown once)</dt>
              <dd className="flex flex-wrap items-center justify-between gap-2">
                <code className="rounded-lg border border-border-strong bg-surface px-3 py-2 font-mono text-sm font-bold tracking-wide text-primary-dark">
                  {temporaryPassword}
                </code>
                <button
                  type="button"
                  onClick={copyPassword}
                  className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-3 text-xs font-semibold text-text transition-colors hover:bg-surface-muted"
                >
                  {copyState === 'copied' ? (
                    <>
                      <Check className="size-3.5 text-success" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="size-3.5" aria-hidden="true" />
                      Copy
                    </>
                  )}
                </button>
              </dd>
              {copyState === 'failed' && (
                <p className="mt-1.5 text-[11px] font-medium text-danger-text">
                  Could not copy automatically — please select and copy the password manually.
                </p>
              )}
            </div>
          </dl>
        </div>
      )}
    </Modal>
  )
}
