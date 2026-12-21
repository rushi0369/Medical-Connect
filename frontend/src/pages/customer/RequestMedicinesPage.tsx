import {
  AlertCircle,
  ArrowLeft,
  Camera,
  Check,
  MapPin,
  Pill,
  Plus,
  RotateCw,
  Trash2,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { FileUploader } from '../../components/ui/FileUploader'
import { LoadingState } from '../../components/ui/LoadingState'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useToast } from '../../hooks/useToast'
import {
  createMedicineRequest,
  fetchCustomerAddresses,
  fetchCustomerOrderDetail,
} from '../../services/customer.service'
import type { RequestedItem } from '../../types/order'
import { getErrorMessage } from '../../utils/apiError'

const INPUT_BASE =
  'rounded-[10px] border border-border-strong bg-surface text-text placeholder:text-text-muted transition-colors duration-150 focus:border-primary-dark focus:outline-none focus:ring-2 focus:ring-primary/20'

export default function RequestMedicinesPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const reorderOrderId = searchParams.get('reorder')
  const showToast = useToast()

  const { data: addresses, isLoading: loadingAddresses } = useAsyncData(fetchCustomerAddresses, [])

  const [chosenAddressId, setChosenAddressId] = useState<string>('')
  const [photos, setPhotos] = useState<File[]>([])
  const [items, setItems] = useState<RequestedItem[]>([])
  const [instructions, setInstructions] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reorderSource, setReorderSource] = useState<{ orderNumber: string } | null>(null)
  const [loadedReorderId, setLoadedReorderId] = useState<string | null>(null)
  const activeReorderRef = useRef<string | null>(null)

  const selectedAddressId = useMemo(() => {
    if (chosenAddressId) return chosenAddressId
    if (addresses && addresses.length > 0) {
      return (addresses.find((a) => a.isDefault) ?? addresses[0]).id
    }
    return ''
  }, [addresses, chosenAddressId])

  const loadingReorder = Boolean(reorderOrderId && loadedReorderId !== reorderOrderId)

  // Load medicines from past order when reordering
  useEffect(() => {
    if (!reorderOrderId) return
    activeReorderRef.current = reorderOrderId

    fetchCustomerOrderDetail(reorderOrderId)
      .then((pastOrder) => {
        if (activeReorderRef.current !== reorderOrderId) return
        setReorderSource({ orderNumber: pastOrder.orderNumber })

        const previousItems: RequestedItem[] =
          pastOrder.requestedItems && pastOrder.requestedItems.length > 0
            ? pastOrder.requestedItems.map((item) => ({
                description: item.description,
                quantity: item.quantity || 1,
              }))
            : pastOrder.invoice?.lineItems && pastOrder.invoice.lineItems.length > 0
            ? pastOrder.invoice.lineItems.map((item: { description: string; quantity: number }) => ({
                description: item.description,
                quantity: item.quantity || 1,
              }))
            : []

        if (previousItems.length > 0) {
          setItems(previousItems)
        }

        if (pastOrder.address && addresses && addresses.length > 0) {
          const match = addresses.find(
            (a) =>
              a.pincode === pastOrder.address.pincode &&
              a.fullAddress.toLowerCase() === pastOrder.address.fullAddress.toLowerCase(),
          )
          if (match) {
            setChosenAddressId(match.id)
          }
        }
      })
      .catch((err) => {
        if (activeReorderRef.current === reorderOrderId) {
          showToast(getErrorMessage(err, 'Could not pre-fill items from previous order.'), 'error')
        }
      })
      .finally(() => {
        if (activeReorderRef.current === reorderOrderId) {
          setLoadedReorderId(reorderOrderId)
        }
      })

    return () => {
      activeReorderRef.current = null
    }
  }, [reorderOrderId, addresses, showToast])

  function addItem() {
    setItems([...items, { description: '', quantity: 1 }])
  }

  function updateItem(index: number, changes: Partial<RequestedItem>) {
    const updated = [...items]
    updated[index] = { ...updated[index], ...changes }
    setItems(updated)
  }

  function removeItem(index: number) {
    setItems(items.filter((_, i) => i !== index))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setErrorMessage(null)

    if (!selectedAddressId) {
      setErrorMessage('Please select a delivery address.')
      return
    }

    const validItems = items.filter((item) => item.description.trim().length > 0)

    if (photos.length === 0 && validItems.length === 0) {
      setErrorMessage('Please upload at least one prescription photo or list at least one medicine.')
      return
    }

    setIsSubmitting(true)

    try {
      const res = await createMedicineRequest({
        addressId: selectedAddressId,
        photos,
        requestedItems: validItems,
        customerInstructions: instructions.trim() || undefined,
      })

      showToast(`Request ${res.orderNumber} placed! The store will review availability.`, 'success')
      navigate(`/customer/orders/${res.orderId}?placed=1`)
    } catch (err) {
      setErrorMessage(getErrorMessage(err))
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loadingAddresses) {
    return <LoadingState label="Preparing request form..." />
  }

  const validItemCount = items.filter((i) => i.description.trim().length > 0).length
  const selectedAddress = addresses?.find((a) => a.id === selectedAddressId) ?? null
  const canSubmit = photos.length > 0 || validItemCount > 0

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="space-y-1.5">
        <Link
          to="/customer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary transition-colors hover:text-primary-dark"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Dashboard
        </Link>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[28px]">
          {reorderSource ? `Repeat Order #${reorderSource.orderNumber}` : 'Request Medicines'}
        </h1>
        <p className="text-sm text-text-muted">
          {reorderSource
            ? 'Review your previous medicines, adjust quantities, or attach a new prescription.'
            : 'Upload a prescription photo or list the medicines you need.'}
        </p>
      </div>

      {loadingReorder && (
        <div className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-text-secondary">
          <RotateCw className="size-3.5 animate-spin text-primary-dark" aria-hidden="true" />
          Loading previous order medicines...
        </div>
      )}

      {reorderSource && (
        <div className="rounded-2xl border border-primary-light bg-primary-subtle px-4 py-3.5 text-xs">
          <div className="flex items-center gap-2 font-heading text-sm font-bold text-primary-dark">
            <RotateCw className="size-4" aria-hidden="true" />
            Repeating Medicines from Order #{reorderSource.orderNumber}
          </div>
          <p className="mt-1 leading-relaxed text-text-secondary">
            Your previous items are pre-filled below. Edit quantities, add more medicines, or upload a new prescription photo.
          </p>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger-subtle px-4 py-3 text-xs font-medium text-danger-text">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left Composer Panel (8 cols) */}
        <div className="space-y-5 lg:col-span-8">
          {/* Prescription Photos Card */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-base font-bold text-text">Prescription Photos</h2>
                <p className="mt-0.5 text-xs text-text-muted">
                  Optional if you type your medicines below.
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-background px-2.5 py-1 text-[11px] font-semibold text-text-secondary tabular-nums">
                {photos.length} / 6
              </span>
            </div>

            <FileUploader
              label="Upload prescription photos"
              files={photos}
              onChange={setPhotos}
              maxFiles={6}
              maxSizeMb={10}
            />
          </section>

          {/* Medicines List Card */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-base font-bold text-text">Medicines List</h2>
                <p className="mt-0.5 text-xs text-text-muted">
                  Add specific medicine names, strengths, and quantities.
                </p>
              </div>
              {items.length > 0 && (
                <span className="shrink-0 rounded-full bg-background px-2.5 py-1 text-[11px] font-semibold text-text-secondary tabular-nums">
                  {validItemCount} listed
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-strong bg-background/50 px-4 py-6 text-center">
                  <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-primary-subtle text-primary-dark">
                    <Pill className="size-5" aria-hidden="true" />
                  </span>
                  <p className="mt-2.5 text-xs font-medium text-text-secondary">
                    No medicines typed yet — add items manually if you don&apos;t have a photo.
                  </p>
                </div>
              ) : (
                <>
                  <div className="hidden grid-cols-[minmax(0,1fr)_84px_38px] gap-2.5 px-1 font-heading text-[11px] font-bold tracking-wider text-text-muted uppercase sm:grid">
                    <span>Medicine Name</span>
                    <span className="text-center">Qty</span>
                    <span className="sr-only">Remove</span>
                  </div>
                  {items.map((item, index) => (
                    <div
                      key={index}
                      className="grid grid-cols-[minmax(0,1fr)_76px_38px] items-center gap-2.5 sm:grid-cols-[minmax(0,1fr)_84px_38px]"
                    >
                      <input
                        placeholder="e.g. Dolo 650mg Tablet"
                        aria-label={`Medicine name ${index + 1}`}
                        value={item.description}
                        onChange={(e) => updateItem(index, { description: e.target.value })}
                        required
                        maxLength={200}
                        className={`h-11 w-full px-3.5 text-sm ${INPUT_BASE}`}
                      />
                      <input
                        type="number"
                        min={1}
                        max={999}
                        aria-label={`Quantity ${index + 1}`}
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(index, { quantity: Math.max(1, parseInt(e.target.value, 10) || 1) })
                        }
                        required
                        className={`h-11 w-full px-2 text-center text-sm font-semibold tabular-nums ${INPUT_BASE}`}
                      />
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        aria-label={`Remove medicine ${index + 1}`}
                        className="inline-flex size-9 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-danger-subtle hover:text-danger-text"
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </>
              )}

              <button
                type="button"
                onClick={addItem}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-border-strong bg-background/50 text-xs font-semibold text-primary-dark transition-colors hover:border-primary hover:bg-primary-subtle/60"
              >
                <Plus className="size-4" aria-hidden="true" />
                Add Medicine
              </button>
            </div>
          </section>

          {/* Delivery Address Card */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-base font-bold text-text">Delivery Address</h2>
                <p className="mt-0.5 text-xs text-text-muted">
                  Choose where our rider should deliver your medicines.
                </p>
              </div>
              <Link
                to="/customer/addresses"
                className="shrink-0 text-xs font-semibold text-primary hover:underline"
              >
                Manage →
              </Link>
            </div>

            {addresses && addresses.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {addresses.map((addr) => {
                  const isSelected = selectedAddressId === addr.id
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setChosenAddressId(addr.id)}
                      aria-pressed={isSelected}
                      className={`relative rounded-xl border p-3.5 text-left transition-all duration-150 ${
                        isSelected
                          ? 'border-primary-dark bg-primary-subtle/60 ring-1 ring-primary-dark/30'
                          : 'border-border bg-surface hover:border-border-strong'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-heading text-xs font-bold text-text">
                            {addr.label || 'Address'}
                          </span>
                          {addr.isDefault && (
                            <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold text-success ring-1 ring-primary-light">
                              Default
                            </span>
                          )}
                        </div>
                        <span
                          className={`inline-flex size-5 shrink-0 items-center justify-center rounded-full ${
                            isSelected ? 'bg-primary-dark text-white' : 'border border-border-strong'
                          }`}
                        >
                          {isSelected && <Check className="size-3" aria-hidden="true" />}
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-snug text-text-secondary">
                        {addr.fullAddress}
                      </p>
                      <p className="mt-0.5 text-[11px] text-text-muted">
                        {addr.area}, {addr.city} - {addr.pincode}
                      </p>
                    </button>
                  )
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-warning/30 bg-warning-subtle/60 p-4 text-xs text-warning">
                <p className="font-semibold">No saved delivery addresses yet.</p>
                <Link
                  to="/customer/addresses"
                  className="mt-1.5 inline-block font-bold text-primary-dark underline"
                >
                  Add an address in Saved Addresses →
                </Link>
              </div>
            )}

            <div className="mt-4">
              <label htmlFor="special-instructions" className="mb-1.5 block text-xs font-semibold text-text">
                Special Instructions (Optional)
              </label>
              <textarea
                id="special-instructions"
                placeholder="e.g. Call before arrival, leave with security, urgent requirement"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                rows={3}
                maxLength={500}
                className={`min-h-[84px] w-full resize-y px-3.5 py-2.5 text-sm leading-relaxed ${INPUT_BASE}`}
              />
            </div>
          </section>
        </div>

        {/* Right Sticky Summary Card (4 cols) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-6">
          <div className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
            <h2 className="font-heading text-base font-bold text-text">Request Summary</h2>
            <p className="mt-0.5 text-xs text-text-muted">
              Review before sending to CK Medical.
            </p>

            <div className="mt-4 space-y-3 border-t border-border pt-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-medium text-text-secondary">
                  <Camera className="size-4 text-primary" aria-hidden="true" />
                  Prescription photos
                </span>
                <span className="font-heading font-bold text-text tabular-nums">
                  {photos.length} attached
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 font-medium text-text-secondary">
                  <Pill className="size-4 text-primary" aria-hidden="true" />
                  Medicines listed
                </span>
                <span className="font-heading font-bold text-text tabular-nums">
                  {validItemCount} items
                </span>
              </div>

              <div className="flex items-start justify-between gap-2 border-t border-border pt-3">
                <span className="inline-flex shrink-0 items-center gap-2 font-medium text-text-secondary">
                  <MapPin className="size-4 text-primary" aria-hidden="true" />
                  Deliver to
                </span>
                <span className="text-right font-semibold text-text">
                  {selectedAddress
                    ? `${selectedAddress.label || 'Saved'} (${selectedAddress.city})`
                    : 'Not selected'}
                </span>
              </div>
            </div>

            {!canSubmit && (
              <p className="mt-4 rounded-xl bg-warning-subtle px-3 py-2 text-[11px] font-medium text-warning">
                Attach a prescription photo or add at least one medicine to continue.
              </p>
            )}

            <div className="mt-5 space-y-2.5">
              <button
                type="submit"
                disabled={!canSubmit || isSubmitting}
                className="inline-flex h-11 w-full items-center justify-center rounded-[10px] bg-primary-dark px-4 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? 'Sending Request...' : 'Submit Medicine Request'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/customer')}
                className="inline-flex h-10 w-full items-center justify-center rounded-[10px] border border-border-strong bg-surface px-4 font-heading text-xs font-semibold text-text-secondary transition-colors hover:bg-surface-muted hover:text-text"
              >
                Cancel
              </button>
            </div>
          </div>
        </aside>
      </form>
    </div>
  )
}
