import { Check, QrCode, Upload } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { PrimaryButton } from '../../components/ui/Button'
import { DashboardCard } from '../../components/ui/DashboardCard'
import { ErrorState } from '../../components/ui/ErrorState'
import { FormAlert } from '../../components/ui/FormAlert'
import { FormCheckbox } from '../../components/ui/FormCheckbox'
import { FormInput } from '../../components/ui/FormInput'
import { FormTextarea } from '../../components/ui/FormTextarea'
import { LoadingState } from '../../components/ui/LoadingState'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAsyncData } from '../../hooks/useAsyncData'
import { fetchStoreSettings, saveStoreSettings } from '../../services/admin.service'
import { getErrorMessage } from '../../utils/apiError'

interface SettingsFormDraft {
  storeName: string
  contactPhone: string
  contactEmail: string
  upiId: string
  fullAddress: string
  area: string
  city: string
  state: string
  pincode: string
  lat: string
  lng: string
  autoRefillEnabled: boolean
  autoRefillEmailEnabled: boolean
  autoRefillWhatsappEnabled: boolean
  orderWhatsappUpdatesEnabled: boolean
  refillReminderDays: string
  refillReminderMinutes: string
}

function buildFormFromSettings(settings: Awaited<ReturnType<typeof fetchStoreSettings>> | null): SettingsFormDraft {
  return {
    storeName: settings?.storeName || '',
    contactPhone: settings?.contactPhone || '',
    contactEmail: settings?.contactEmail || '',
    upiId: settings?.upiId || '',
    fullAddress: settings?.address?.fullAddress || '',
    area: settings?.address?.area || '',
    city: settings?.address?.city || '',
    state: settings?.address?.state || '',
    pincode: settings?.address?.pincode || '',
    lat: settings?.address?.location?.lat != null ? String(settings.address.location.lat) : '',
    lng: settings?.address?.location?.lng != null ? String(settings.address.location.lng) : '',
    autoRefillEnabled: settings?.autoRefillEnabled ?? true,
    autoRefillEmailEnabled: settings?.autoRefillEmailEnabled ?? true,
    autoRefillWhatsappEnabled: settings?.autoRefillWhatsappEnabled ?? true,
    orderWhatsappUpdatesEnabled: settings?.orderWhatsappUpdatesEnabled ?? true,
    refillReminderDays: String(settings?.refillReminderDays ?? 25),
    refillReminderMinutes: settings?.refillReminderMinutes != null ? String(settings.refillReminderMinutes) : '',
  }
}

export default function AdminSettingsPage() {
  const { data: initialSettings, error: fetchError, isLoading, reload } = useAsyncData(fetchStoreSettings, [])

  const [draft, setDraft] = useState<SettingsFormDraft | null>(null)
  const form = useMemo(() => draft ?? buildFormFromSettings(initialSettings), [draft, initialSettings])
  const updateField = <K extends keyof SettingsFormDraft>(key: K, value: SettingsFormDraft[K]) => {
    setDraft((prev) => ({ ...(prev ?? buildFormFromSettings(initialSettings)), [key]: value }))
  }

  const {
    storeName,
    contactPhone,
    contactEmail,
    upiId,
    fullAddress,
    area,
    city,
    state,
    pincode,
    lat,
    lng,
    autoRefillEnabled,
    autoRefillEmailEnabled,
    autoRefillWhatsappEnabled,
    orderWhatsappUpdatesEnabled,
    refillReminderDays,
    refillReminderMinutes,
  } = form

  const [qrFile, setQrFile] = useState<File | null>(null)
  const qrPreviewUrl = useMemo(() => (qrFile ? URL.createObjectURL(qrFile) : null), [qrFile])
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!qrPreviewUrl) return
    return () => URL.revokeObjectURL(qrPreviewUrl)
  }, [qrPreviewUrl])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!storeName.trim()) {
      setErrorMessage('Store name is required.')
      return
    }

    try {
      setIsSubmitting(true)
      const formData = new FormData()
      formData.append('storeName', storeName.trim())
      if (contactPhone.trim()) formData.append('contactPhone', contactPhone.trim())
      formData.append('contactEmail', contactEmail.trim())
      if (upiId.trim()) formData.append('upiId', upiId.trim())

      const addressObj: {
        fullAddress: string
        area: string
        city: string
        state: string
        pincode: string
        location?: { lat: number; lng: number }
      } = {
        fullAddress: fullAddress.trim(),
        area: area.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
      }
      if (lat.trim() && lng.trim() && !Number.isNaN(Number(lat)) && !Number.isNaN(Number(lng))) {
        addressObj.location = {
          lat: Number(lat.trim()),
          lng: Number(lng.trim()),
        }
      }
      formData.append('address', JSON.stringify(addressObj))
      formData.append('autoRefillEnabled', String(autoRefillEnabled))
      formData.append('autoRefillEmailEnabled', String(autoRefillEmailEnabled))
      formData.append('autoRefillWhatsappEnabled', String(autoRefillWhatsappEnabled))
      formData.append('orderWhatsappUpdatesEnabled', String(orderWhatsappUpdatesEnabled))
      const parsedDays = Math.min(365, Math.max(1, parseInt(refillReminderDays, 10) || 25))
      formData.append('refillReminderDays', String(parsedDays))
      const trimmedMins = refillReminderMinutes.trim()
      formData.append(
        'refillReminderMinutes',
        trimmedMins ? String(Math.min(1440, Math.max(1, parseInt(trimmedMins, 10) || 5))) : '',
      )

      if (qrFile) {
        formData.append('upiQr', qrFile)
      }

      await saveStoreSettings(formData)
      setDraft(null)
      setSuccessMessage('Store settings and UPI QR code saved successfully!')
      setQrFile(null)
      reload()
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Failed to save store settings.'))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (isLoading && !initialSettings) {
    return <LoadingState label="Loading store settings..." />
  }

  if (fetchError && !initialSettings) {
    return <ErrorState message={getErrorMessage(fetchError, 'Failed to load store settings.')} onRetry={reload} />
  }

  const existingQrUrl = initialSettings?.upiQrUrl

  return (
    <>
      <PageHeader
        title="Store Settings & UPI QR"
        description="Configure your pharmacy profile, location, and the UPI QR code shown to customers and delivery riders for instant payments."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {successMessage && <FormAlert tone="success">{successMessage}</FormAlert>}
        {errorMessage && <FormAlert tone="error">{errorMessage}</FormAlert>}

        {/* UPI QR & Payment Section */}
        <DashboardCard
          title="Store UPI QR Code & Payment Setup"
          description="Upload your pharmacy UPI QR code image. Customers and riders can scan this directly to make payments without any third-party payment gateway."
        >
          <div className="space-y-6 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div>
                <FormInput
                  label="Store UPI ID (VPA)"
                  placeholder="e.g. ckmedical@okaxis or yourpharmacy@upi"
                  value={upiId}
                  onChange={(e) => updateField('upiId', e.target.value)}
                  hint="Your UPI ID will be displayed alongside the QR code."
                />

                <div className="mt-4">
                  <label className="block text-sm font-medium text-text mb-2">
                    Upload UPI QR Code Image
                  </label>
                  <label className="flex flex-col items-center justify-center p-6 border-2 border-dashed border-border rounded-control hover:border-primary/60 transition cursor-pointer bg-card/50">
                    <QrCode className="size-8 text-primary mb-2" />
                    <span className="text-sm font-medium text-text">
                      {qrFile ? qrFile.name : 'Choose a QR Code image (JPG, PNG, WEBP)'}
                    </span>
                    <span className="text-xs text-text-secondary mt-1">Maximum size 10MB</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) setQrFile(file)
                      }}
                    />
                  </label>
                  {qrFile && (
                    <p className="mt-2 text-xs text-success flex items-center gap-1">
                      <Check className="size-3.5" /> Selected: {qrFile.name} (will be saved when you click Save Settings)
                    </p>
                  )}
                </div>
              </div>

              {/* QR Preview Card */}
              <div className="flex flex-col items-center justify-center p-6 rounded-control border border-border bg-card">
                <p className="text-sm font-semibold text-text mb-3 flex items-center gap-2">
                  <QrCode className="size-4 text-primary" />
                  Live QR Preview
                </p>
                {qrPreviewUrl ? (
                  <div className="text-center">
                    <img
                      src={qrPreviewUrl}
                      alt="Selected QR Preview"
                      className="size-56 object-contain rounded-control border border-border/80 shadow-sm p-2 bg-white mx-auto"
                    />
                    <p className="text-xs text-primary font-medium mt-2">New QR image preview</p>
                  </div>
                ) : existingQrUrl ? (
                  <div className="text-center">
                    <img
                      src={existingQrUrl}
                      alt="Current UPI QR Code"
                      className="size-56 object-contain rounded-control border border-border/80 shadow-sm p-2 bg-white mx-auto"
                    />
                    <p className="text-xs text-text-secondary mt-2">Current Active Store QR</p>
                  </div>
                ) : (
                  <div className="size-56 flex flex-col items-center justify-center rounded-control border border-dashed border-border text-text-secondary text-center p-4">
                    <QrCode className="size-12 opacity-30 mb-2" />
                    <p className="text-xs">No QR code uploaded yet.</p>
                    <p className="text-xs text-text-secondary mt-1">Upload an image to show it to customers & riders.</p>
                  </div>
                )}
                {upiId && (
                  <p className="mt-3 text-xs font-mono bg-background px-3 py-1 rounded border border-border text-text">
                    UPI ID: {upiId}
                  </p>
                )}
              </div>
            </div>
          </div>
        </DashboardCard>

        {/* Store Profile Section */}
        <DashboardCard title="Pharmacy Profile" description="General details printed on customer invoices, emails, and WhatsApp reminders.">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <FormInput
              label="Store / Pharmacy Name"
              placeholder="e.g. CK Medical Store"
              value={storeName}
              onChange={(e) => updateField('storeName', e.target.value)}
              required
            />
            <FormInput
              label="Shop WhatsApp / Contact Phone"
              placeholder="e.g. 9023134390"
              value={contactPhone}
              onChange={(e) => updateField('contactPhone', e.target.value)}
            />
            <FormInput
              label="Shop Email"
              type="email"
              placeholder="e.g. 18rushipatel@gmail.com"
              value={contactEmail}
              onChange={(e) => updateField('contactEmail', e.target.value)}
            />
          </div>
        </DashboardCard>

        {/* Store Address Section */}
        <DashboardCard title="Store Address" description="The physical location used to calculate delivery distance.">
          <div className="space-y-4 pt-2">
            <FormTextarea
              label="Full Address (Street / Building)"
              placeholder="Shop No. 4, Ground Floor, Health Square, Near City Hospital..."
              rows={2}
              value={fullAddress}
              onChange={(e) => updateField('fullAddress', e.target.value)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <FormInput
                label="Area / Locality"
                placeholder="e.g. Navrangpura"
                value={area}
                onChange={(e) => updateField('area', e.target.value)}
              />
              <FormInput
                label="City"
                placeholder="e.g. Ahmedabad"
                value={city}
                onChange={(e) => updateField('city', e.target.value)}
              />
              <FormInput
                label="State"
                placeholder="e.g. Gujarat"
                value={state}
                onChange={(e) => updateField('state', e.target.value)}
              />
              <FormInput
                label="Pincode"
                placeholder="e.g. 394110"
                value={pincode}
                onChange={(e) => updateField('pincode', e.target.value)}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <FormInput
                label="Latitude (GPS)"
                placeholder="e.g. 21.4035"
                value={lat}
                onChange={(e) => updateField('lat', e.target.value)}
                hint="Used as store start point for road distance calculation."
              />
              <FormInput
                label="Longitude (GPS)"
                placeholder="e.g. 72.9274"
                value={lng}
                onChange={(e) => updateField('lng', e.target.value)}
                hint="Used as store start point for road distance calculation."
              />
            </div>
          </div>
        </DashboardCard>

        {/* Automatic Refill Reminders Section */}
        <DashboardCard
          title="Automatic Refill Reminders"
          description="Automatically send Email, In-App Notification, and WhatsApp (via Meta Cloud API) when a customer's latest delivered order crosses the configured refill interval."
          action={
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                initialSettings?.isWhatsAppConfigured
                  ? 'bg-success-subtle text-success'
                  : 'bg-warning-subtle text-warning'
              }`}
            >
              {initialSettings?.isWhatsAppConfigured
                ? 'WhatsApp Cloud API: Connected'
                : 'WhatsApp Cloud API: Not Configured'}
            </span>
          }
        >
          <div className="space-y-3 pt-1">
            <FormCheckbox
              label="Enable automatic medicine refill scheduler"
              checked={autoRefillEnabled}
              onChange={(e) => updateField('autoRefillEnabled', e.target.checked)}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-1">
              <FormCheckbox
                label="Send automatic Email reminders (Gmail SMTP)"
                checked={autoRefillEmailEnabled}
                onChange={(e) => updateField('autoRefillEmailEnabled', e.target.checked)}
              />
              <FormCheckbox
                label="Send automatic WhatsApp messages (Cloud API)"
                checked={autoRefillWhatsappEnabled}
                onChange={(e) => updateField('autoRefillWhatsappEnabled', e.target.checked)}
              />
              <FormCheckbox
                label="Send live WhatsApp order updates (Bill Ready & Out for Delivery)"
                checked={orderWhatsappUpdatesEnabled}
                onChange={(e) => updateField('orderWhatsappUpdatesEnabled', e.target.checked)}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <FormInput
                label="Send reminder after (days)"
                type="number"
                min={1}
                max={365}
                value={refillReminderDays}
                onChange={(e) => updateField('refillReminderDays', e.target.value)}
                hint="Production default: 25 days after latest delivered order."
              />
              <FormInput
                label="Quick test interval (minutes, optional)"
                type="number"
                min={1}
                max={1440}
                placeholder="Leave blank for days mode"
                value={refillReminderMinutes}
                onChange={(e) => updateField('refillReminderMinutes', e.target.value)}
                hint="Set e.g. 5 to send automatically after 5 minutes for testing; clear to return to days."
              />
            </div>
            {!initialSettings?.isWhatsAppConfigured && (
              <p className="rounded-control border border-border bg-background p-3 text-xs text-text-secondary">
                To enable silent automatic WhatsApp delivery on Day 25, add{' '}
                <code className="font-mono font-semibold text-text">WHATSAPP_ACCESS_TOKEN</code> and{' '}
                <code className="font-mono font-semibold text-text">WHATSAPP_PHONE_NUMBER_ID</code> in{' '}
                <code className="font-mono text-text">backend/.env</code> (or Render Environment Variables).
              </p>
            )}
          </div>
        </DashboardCard>

        <div className="flex justify-end pt-2">
          <PrimaryButton type="submit" isLoading={isSubmitting} icon={Upload}>
            Save Store Settings
          </PrimaryButton>
        </div>
      </form>
    </>
  )
}
