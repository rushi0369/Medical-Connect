import {
  AlertCircle,
  ArrowLeft,
  Bike,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  Route,
  Send,
  Trash2,
  Undo2,
  XCircle,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PrimaryButton, SecondaryButton } from '../../components/ui/Button'
import { ErrorState } from '../../components/ui/ErrorState'
import { LoadingState } from '../../components/ui/LoadingState'
import { Modal } from '../../components/ui/Modal'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useToast } from '../../hooks/useToast'
import {
  assignRiderToOrder,
  calculateOrderDistance,
  fetchAdminOrderDetail,
  fetchAvailableRiders,
  fetchLastMedicinePrices,
  saveAdminInvoiceDraft,
  saveAdminOrderReviewNotes,
  sendAdminInvoice,
  startAdminOrderReview,
  withdrawAdminInvoice,
  type AvailableRider,
} from '../../services/admin.service'
import { getErrorMessage } from '../../utils/apiError'
import { downloadInvoicePdf } from '../../utils/downloadPdf'
import { formatDateTime, initialsOf } from '../../utils/format'

interface EditableLineItem {
  description: string
  quantity: number
  unitPriceRupees: number
  isSubstitute: boolean
  substituteFor: string
}

const INPUT_BASE =
  'rounded-[10px] border border-border-strong bg-surface text-text placeholder:text-text-muted transition-colors duration-150 focus:border-primary-dark focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-surface-muted disabled:text-text-muted'

const PROGRESS_STEPS = [
  { key: 'requested', label: 'Requested', shortLabel: 'Request' },
  { key: 'review', label: 'Under Review', shortLabel: 'Review' },
  { key: 'sent', label: 'Bill Sent', shortLabel: 'Bill Sent' },
  { key: 'confirmed', label: 'Confirmed', shortLabel: 'Confirm' },
  { key: 'delivered', label: 'Delivered', shortLabel: 'Delivered' },
] as const

function getProgressStepIndex(status: string): number {
  switch (status) {
    case 'PENDING_ADMIN_REVIEW':
      return 0
    case 'UNDER_REVIEW':
      return 1
    case 'WAITING_FOR_CUSTOMER_APPROVAL':
      return 2
    case 'CONFIRMED':
    case 'RIDER_ASSIGNED':
    case 'OUT_FOR_DELIVERY':
    case 'REACHED_CUSTOMER':
      return 3
    case 'DELIVERED':
      return 4
    default:
      return -1
  }
}

function getHeaderStatusPill(status: string): { label: string; classes: string } {
  switch (status) {
    case 'PENDING_ADMIN_REVIEW':
      return { label: 'PENDING REVIEW', classes: 'bg-warning-subtle text-warning' }
    case 'UNDER_REVIEW':
      return { label: 'UNDER REVIEW', classes: 'bg-warning-subtle text-warning' }
    case 'WAITING_FOR_CUSTOMER_APPROVAL':
      return { label: 'AWAITING APPROVAL', classes: 'bg-info-subtle text-info' }
    case 'CONFIRMED':
      return { label: 'CONFIRMED', classes: 'bg-primary-subtle text-success' }
    case 'RIDER_ASSIGNED':
      return { label: 'RIDER ASSIGNED', classes: 'bg-info-subtle text-info' }
    case 'OUT_FOR_DELIVERY':
      return { label: 'OUT FOR DELIVERY', classes: 'bg-info-subtle text-info' }
    case 'REACHED_CUSTOMER':
      return { label: 'REACHED', classes: 'bg-info-subtle text-info' }
    case 'DELIVERED':
      return { label: 'DELIVERED', classes: 'bg-primary-subtle text-success' }
    case 'DELIVERY_FAILED':
      return { label: 'DELIVERY FAILED', classes: 'bg-danger-subtle text-danger-text' }
    case 'CANCELLED':
      return { label: 'CANCELLED', classes: 'bg-surface-muted text-text-muted' }
    default:
      return { label: status.replaceAll('_', ' '), classes: 'bg-surface-muted text-text-secondary' }
  }
}

export default function AdminOrderReviewPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const showToast = useToast()

  const { data: order, error, isLoading, reload } = useAsyncData(
    () => fetchAdminOrderDetail(id!),
    [id],
  )

  // Review Notes State
  const [adminRemarks, setAdminRemarks] = useState('')
  const [itemReviews, setItemReviews] = useState<{ [key: string]: { isUnavailable: boolean; alternativeNote: string } }>({})
  const [isSavingReview, setIsSavingReview] = useState(false)

  // Bill Editor State
  const [lineItems, setLineItems] = useState<EditableLineItem[]>([])
  const [discountRupees, setDiscountRupees] = useState<number>(0)
  const [taxRupees, setTaxRupees] = useState<number>(0)
  const [deliveryChargeRupees, setDeliveryChargeRupees] = useState<number>(30)
  const [deliveryDistanceKm, setDeliveryDistanceKm] = useState<number | null>(null)
  const [deliveryDurationMinutes, setDeliveryDurationMinutes] = useState<number | null>(null)
  const [isCalculatingDistance, setIsCalculatingDistance] = useState(false)
  const [distanceInfo, setDistanceInfo] = useState<string | null>(null)
  const [invoiceRemarks, setInvoiceRemarks] = useState('')
  const [isSavingDraft, setIsSavingDraft] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isWithdrawing, setIsWithdrawing] = useState(false)
  const [isManualEditingBill, setIsManualEditingBill] = useState(false)
  const [showPriceErrors, setShowPriceErrors] = useState(false)
  const [lastPriceMap, setLastPriceMap] = useState<Record<string, number>>({})

  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null)

  // Rider Assignment State
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false)
  const [availableRiders, setAvailableRiders] = useState<AvailableRider[]>([])
  const [selectedRiderId, setSelectedRiderId] = useState('')
  const [isLoadingRiders, setIsLoadingRiders] = useState(false)
  const [isAssigningRider, setIsAssigningRider] = useState(false)
  const [assignError, setAssignError] = useState<string | null>(null)

  async function openAssignModal() {
    setIsAssignModalOpen(true)
    setSelectedRiderId('')
    setAssignError(null)
    setIsLoadingRiders(true)
    try {
      const list = await fetchAvailableRiders()
      setAvailableRiders(list)
    } catch (err) {
      setAssignError(getErrorMessage(err, 'Failed to load available riders.'))
    } finally {
      setIsLoadingRiders(false)
    }
  }

  async function handleAssignRiderSubmit(e: FormEvent) {
    e.preventDefault()
    if (!order || !selectedRiderId) return

    setIsAssigningRider(true)
    setAssignError(null)
    try {
      await assignRiderToOrder(order.id, selectedRiderId)
      showToast('Rider assigned successfully! The delivery task is now on their phone.', 'success')
      setIsAssignModalOpen(false)
      reload()
    } catch (err) {
      setAssignError(getErrorMessage(err, 'Failed to assign rider.'))
    } finally {
      setIsAssigningRider(false)
    }
  }

  async function handleCalculateDistance() {
    if (!order) return
    setIsCalculatingDistance(true)
    setDistanceInfo(null)
    try {
      const res = await calculateOrderDistance(order.id)
      if (res.distanceKm != null) {
        setDeliveryDistanceKm(res.distanceKm)
        setDeliveryDurationMinutes(res.durationMinutes ?? null)
        if (res.chargePaise != null) {
          setDeliveryChargeRupees(res.chargePaise / 100)
        }
        setDistanceInfo(
          `${res.distanceKm} km (~${res.durationMinutes ?? 15} mins)${res.isEstimated ? ' [Estimated]' : ''}`,
        )
        showToast(`Road distance: ${res.distanceKm} km. Tier fee applied.`, 'success')
      } else {
        setDistanceInfo(res.message || 'Map pin missing. Please enter charge manually.')
      }
    } catch {
      setDistanceInfo('Could not calculate distance. Please enter charge manually.')
    } finally {
      setIsCalculatingDistance(false)
    }
  }

  // Populate bill items & distance metadata from existing invoice or requested items (no cascading effect)
  const orderSyncKey = order
    ? `${order.id}:${order.updatedAt}:${order.invoice?.id ?? 'none'}:${order.invoice?.version ?? 0}:${order.requestedItems.length}`
    : ''
  const [syncedOrderKey, setSyncedOrderKey] = useState('')

  if (order && syncedOrderKey !== orderSyncKey) {
    setSyncedOrderKey(orderSyncKey)
    setAdminRemarks(order.adminRemarks ?? '')

    const reviews: { [key: string]: { isUnavailable: boolean; alternativeNote: string } } = {}
    for (const item of order.requestedItems) {
      if (item.id) {
        reviews[item.id] = {
          isUnavailable: item.isUnavailable ?? false,
          alternativeNote: item.alternativeNote ?? '',
        }
      }
    }
    setItemReviews(reviews)

    let initialItems: EditableLineItem[]
    if (order.invoice) {
      const inv = order.invoice
      initialItems = inv.lineItems.map((item: any) => ({
        description: item.description,
        quantity: item.quantity,
        unitPriceRupees: item.unitPricePaise / 100,
        isSubstitute: item.isSubstitute ?? false,
        substituteFor: item.substituteFor ?? '',
      }))
      setDiscountRupees(inv.discountPaise / 100)
      setTaxRupees(inv.taxPaise / 100)
      setDeliveryChargeRupees(inv.deliveryChargePaise / 100)
      setDeliveryDistanceKm(inv.deliveryDistanceKm ?? null)
      setDeliveryDurationMinutes(inv.deliveryDurationMinutes ?? null)
      setDistanceInfo(
        inv.deliveryDistanceKm != null
          ? `${inv.deliveryDistanceKm} km (~${inv.deliveryDurationMinutes ?? 15} mins)`
          : null,
      )
      setInvoiceRemarks(inv.remarks ?? '')
    } else if (order.requestedItems.length > 0) {
      initialItems = order.requestedItems.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        unitPriceRupees: 0,
        isSubstitute: false,
        substituteFor: '',
      }))
    } else {
      initialItems = [{ description: '', quantity: 1, unitPriceRupees: 0, isSubstitute: false, substituteFor: '' }]
    }

    setLineItems(initialItems)
    setShowPriceErrors(false)
    setIsManualEditingBill(false)
  }

  // Auto-load last used medicine prices from past bills (and auto-fill any ₹0 rows)
  useEffect(() => {
    if (!order) return
    const sourceItems: Array<{ description: string }> = order.invoice?.lineItems ?? order.requestedItems
    const names = Array.from(new Set(sourceItems.map((i) => i.description.trim()).filter(Boolean)))
    if (names.length === 0) return

    let active = true
    fetchLastMedicinePrices(names)
      .then((prices) => {
        if (!active || Object.keys(prices).length === 0) return
        setLastPriceMap((prev) => ({ ...prev, ...prices }))
        setLineItems((current) =>
          current.map((item) => {
            const key = item.description.trim().toLowerCase()
            const savedPaise = prices[key]
            if (savedPaise && item.unitPriceRupees <= 0) {
              return { ...item, unitPriceRupees: savedPaise / 100 }
            }
            return item
          }),
        )
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [order])

  async function lookupLastPriceForRow(index: number, rawName: string) {
    const name = rawName.trim()
    if (!name) return
    const key = name.toLowerCase()
    const cached = lastPriceMap[key]
    if (cached) {
      setLineItems((current) =>
        current.map((item, i) => (i === index && item.unitPriceRupees <= 0 ? { ...item, unitPriceRupees: cached / 100 } : item)),
      )
      return
    }
    try {
      const prices = await fetchLastMedicinePrices([name])
      if (prices[key]) {
        setLastPriceMap((prev) => ({ ...prev, ...prices }))
        setLineItems((current) =>
          current.map((item, i) =>
            i === index && item.unitPriceRupees <= 0 ? { ...item, unitPriceRupees: prices[key] / 100 } : item,
          ),
        )
      }
    } catch {
      // Non-blocking convenience lookup
    }
  }

  async function handleStartReview() {
    try {
      await startAdminOrderReview(order!.id)
      showToast('Order review started.', 'success')
      reload()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    }
  }

  async function handleSaveReviewNotes() {
    setIsSavingReview(true)
    try {
      const payload = {
        adminRemarks: adminRemarks.trim() || undefined,
        requestedItems: order!.requestedItems
          .filter((item) => item.id && itemReviews[item.id])
          .map((item) => ({
            id: item.id!,
            isUnavailable: itemReviews[item.id!].isUnavailable,
            alternativeNote: itemReviews[item.id!].alternativeNote.trim() || undefined,
          })),
      }
      await saveAdminOrderReviewNotes(order!.id, payload)
      showToast('Stock review notes saved.', 'success')
      reload()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setIsSavingReview(false)
    }
  }

  const subtotalRupees = lineItems.reduce((sum, item) => sum + item.quantity * (item.unitPriceRupees || 0), 0)
  const grandTotalRupees = Math.max(
    0,
    subtotalRupees - (discountRupees || 0) + (taxRupees || 0) + (deliveryChargeRupees || 0),
  )

  function addLineItem() {
    setLineItems([
      ...lineItems,
      { description: '', quantity: 1, unitPriceRupees: 0, isSubstitute: false, substituteFor: '' },
    ])
  }

  function updateLineItem(index: number, changes: Partial<EditableLineItem>) {
    const updated = [...lineItems]
    updated[index] = { ...updated[index], ...changes }
    setLineItems(updated)
  }

  function removeLineItem(index: number) {
    setLineItems(lineItems.filter((_, i) => i !== index))
  }

  function handleSendWhatsApp() {
    if (!order) return
    const rawPhone = (order.customer?.phone || '').replace(/\D/g, '')
    const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone
    const pdfUrl = `${window.location.origin}/api/admin/invoices/${order.invoice?.id}/pdf`

    const message = `🏥 *CK Medical - Medicine Bill*
Hello *${order.customer?.fullName || 'Customer'}*, your medicine bill is ready!

📋 *Order Details:*
• Order: #${order.orderNumber}
• Items: ${lineItems.length} medicines
• Total Amount: ₹${grandTotalRupees.toFixed(2)}

📄 *Download & View Bill PDF:*
${pdfUrl}

👉 *Please reply "YES" to this message to confirm your order so we can assign a delivery rider.*`

    const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
    window.open(whatsappUrl, '_blank')
    showToast(`WhatsApp opened for ${order.customer?.fullName} (${order.customer?.phone})`, 'success')
  }

  async function handleSaveDraft(): Promise<boolean> {
    const validItems = lineItems.filter((i) => i.description.trim().length > 0)
    if (validItems.length === 0) {
      showToast('Add at least one medicine item to the bill.', 'error')
      return false
    }

    const zeroPriceItems = validItems.filter((i) => !Number.isFinite(i.unitPriceRupees) || i.unitPriceRupees <= 0)
    if (zeroPriceItems.length > 0) {
      setShowPriceErrors(true)
      showToast(
        `Please enter a price greater than ₹0 for: ${zeroPriceItems.map((i) => i.description.trim()).join(', ')}`,
        'error',
      )
      return false
    }

    setShowPriceErrors(false)
    setIsSavingDraft(true)
    try {
      const payload = {
        lineItems: validItems.map((item) => ({
          description: item.description.trim(),
          quantity: item.quantity,
          unitPricePaise: Math.round(item.unitPriceRupees * 100),
          isSubstitute: item.isSubstitute,
          substituteFor: item.isSubstitute ? item.substituteFor.trim() || undefined : undefined,
        })),
        discountPaise: Math.round((discountRupees || 0) * 100),
        taxPaise: Math.round((taxRupees || 0) * 100),
        deliveryChargePaise: Math.round((deliveryChargeRupees || 0) * 100),
        deliveryDistanceKm,
        deliveryDurationMinutes,
        remarks: invoiceRemarks.trim() || undefined,
      }

      await saveAdminInvoiceDraft(order!.id, payload)
      setIsManualEditingBill(false)
      showToast('Bill saved successfully.', 'success')
      reload()
      return true
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
      return false
    } finally {
      setIsSavingDraft(false)
    }
  }

  async function handleSendInvoice() {
    setIsSending(true)
    try {
      const saved = await handleSaveDraft()
      if (!saved) return
      await sendAdminInvoice(order!.id)
      showToast('Bill sent to customer for review and approval!', 'success')
      reload()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setIsSending(false)
    }
  }

  async function handleWithdrawInvoice() {
    setIsWithdrawing(true)
    try {
      await withdrawAdminInvoice(order!.id)
      showToast('Bill withdrawn. You can now edit and re-send.', 'success')
      reload()
    } catch (err) {
      showToast(getErrorMessage(err), 'error')
    } finally {
      setIsWithdrawing(false)
    }
  }

  if (isLoading) {
    return <LoadingState label="Loading order review..." />
  }

  if (error || !order) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-card">
        <ErrorState message={error ? getErrorMessage(error) : 'Order not found'} onRetry={reload} />
      </div>
    )
  }

  const pill = getHeaderStatusPill(order.status)
  const activeStepIndex = getProgressStepIndex(order.status)
  const isUnderReview = order.status === 'UNDER_REVIEW'
  const isAwaitingApproval = order.status === 'WAITING_FOR_CUSTOMER_APPROVAL'
  const isPendingReview = order.status === 'PENDING_ADMIN_REVIEW'
  const canUnlockBillEdit = Boolean(order.allowedActions?.canEditBill)
  const isBillEditable = isUnderReview || isManualEditingBill
  const isCancelledOrFailed = order.status === 'CANCELLED' || order.status === 'DELIVERY_FAILED'

  return (
    <div className="space-y-5">
      {/* Top Header Bar */}
      <div className="space-y-2">
        <Link
          to="/admin/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-text-secondary transition-colors hover:text-primary-dark"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Back to Orders
        </Link>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-heading text-2xl font-bold tracking-tight text-text tabular-nums sm:text-[28px]">
                Review Order {order.orderNumber}
              </h1>
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 font-heading text-[11px] font-bold tracking-wider uppercase whitespace-nowrap ${pill.classes}`}
              >
                {pill.label}
              </span>
            </div>
            <p className="mt-1 text-xs text-text-muted tabular-nums">
              Submitted {formatDateTime(order.createdAt)} • {order.requestedItems.length}{' '}
              {order.requestedItems.length === 1 ? 'medicine' : 'medicines'} requested
              {order.photos?.length ? ` • ${order.photos.length} photo(s)` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isPendingReview && (
              <button
                type="button"
                onClick={handleStartReview}
                className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-primary-dark px-4 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary"
              >
                Start Review
              </button>
            )}

            {isAwaitingApproval && (
              <button
                type="button"
                onClick={handleWithdrawInvoice}
                disabled={isWithdrawing}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-3.5 text-xs font-semibold text-text transition-colors hover:bg-surface-muted disabled:opacity-50"
              >
                <Undo2 className="size-3.5" aria-hidden="true" />
                {isWithdrawing ? 'Withdrawing...' : 'Withdraw Bill'}
              </button>
            )}

            {order.allowedActions?.canAssignRider && (
              <button
                type="button"
                onClick={openAssignModal}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-primary-dark px-4 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary"
              >
                <Bike className="size-3.5" aria-hidden="true" />
                Assign Rider
              </button>
            )}

            {order.allowedActions?.canReassignRider && (
              <button
                type="button"
                onClick={openAssignModal}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-3.5 text-xs font-semibold text-text transition-colors hover:bg-surface-muted"
              >
                <Bike className="size-3.5" aria-hidden="true" />
                Reassign Rider
              </button>
            )}

            {order.status === 'DELIVERED' && (
              <button
                type="button"
                onClick={() => navigate('/admin/orders')}
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] bg-primary-dark px-4 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary"
              >
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
                Done
              </button>
            )}

            {order.invoice && (
              <button
                type="button"
                onClick={() =>
                  downloadInvoicePdf(
                    `/admin/invoices/${order.invoice?.id}/pdf`,
                    `Invoice-${order.orderNumber}.pdf`,
                  )
                }
                className="inline-flex h-10 items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-3.5 text-xs font-semibold text-text transition-colors hover:bg-surface-muted"
              >
                <Download className="size-3.5" aria-hidden="true" />
                Print / PDF
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 5-Step Order Progress Stepper */}
      {isCancelledOrFailed ? (
        <div className="flex items-center gap-3 rounded-2xl border border-danger/30 bg-danger-subtle px-5 py-3.5 text-xs text-danger-text">
          {order.status === 'CANCELLED' ? (
            <XCircle className="size-5 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="size-5 shrink-0" aria-hidden="true" />
          )}
          <div>
            <p className="font-heading font-bold">
              {order.status === 'CANCELLED' ? 'Order Cancelled' : 'Delivery Attempt Failed'}
            </p>
            {order.cancellation?.reason && (
              <p className="mt-0.5 text-danger-text/90">Reason: {order.cancellation.reason}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-border bg-surface px-3 py-4 shadow-card md:px-6 md:py-3.5">
          {/* Mobile & small tablet: clean 5-column stacked stepper (zero overlap, zero scrollbar) */}
          <ol className="grid grid-cols-5 items-start md:hidden" aria-label="Order progress">
            {PROGRESS_STEPS.map((step, index) => {
              const isCompleted = index < activeStepIndex
              const isCurrent = index === activeStepIndex
              const isFirst = index === 0
              const isLast = index === PROGRESS_STEPS.length - 1

              return (
                <li key={step.key} className="relative flex flex-col items-center px-0.5 text-center">
                  {/* Connector lines centered vertically behind the circle */}
                  {!isFirst && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-3.5 right-1/2 left-0 h-[2px] -translate-y-1/2 ${
                        index <= activeStepIndex ? 'bg-primary-dark' : 'bg-border'
                      }`}
                    />
                  )}
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className={`absolute top-3.5 right-0 left-1/2 h-[2px] -translate-y-1/2 ${
                        isCompleted ? 'bg-primary-dark' : 'bg-border'
                      }`}
                    />
                  )}

                  <span
                    className={`relative z-10 inline-flex size-7 items-center justify-center rounded-full font-heading text-[11px] font-bold transition-colors ${
                      isCompleted
                        ? 'bg-primary-dark text-white'
                        : isCurrent
                        ? 'bg-primary-dark text-white ring-4 ring-primary-subtle'
                        : 'border border-border-strong bg-surface text-text-muted'
                    }`}
                  >
                    {isCompleted ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
                  </span>

                  <span
                    className={`mt-2 text-[10px] leading-tight ${
                      isCompleted || isCurrent
                        ? 'font-heading font-bold text-primary-dark'
                        : 'font-medium text-text-muted'
                    }`}
                  >
                    {step.shortLabel}
                  </span>
                </li>
              )
            })}
          </ol>

          {/* Desktop: sleek horizontal stepper */}
          <ol className="hidden items-center justify-between gap-2 md:flex" aria-label="Order progress">
            {PROGRESS_STEPS.map((step, index) => {
              const isCompleted = index < activeStepIndex
              const isCurrent = index === activeStepIndex
              const isLast = index === PROGRESS_STEPS.length - 1

              return (
                <li
                  key={step.key}
                  className={`flex items-center ${isLast ? 'shrink-0' : 'min-w-0 flex-1'}`}
                >
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`inline-flex size-6 items-center justify-center rounded-full font-heading text-[11px] font-bold transition-colors ${
                        isCompleted
                          ? 'bg-primary-dark text-white'
                          : isCurrent
                          ? 'bg-primary-dark text-white ring-4 ring-primary-subtle'
                          : 'border border-border-strong bg-surface text-text-muted'
                      }`}
                    >
                      {isCompleted ? <Check className="size-3.5" aria-hidden="true" /> : index + 1}
                    </span>
                    <span
                      className={`text-xs whitespace-nowrap ${
                        isCompleted || isCurrent
                          ? 'font-heading font-semibold text-primary-dark'
                          : 'font-medium text-text-muted'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>

                  {!isLast && (
                    <div
                      className={`mx-3 h-[2px] min-w-[16px] flex-1 rounded-full ${
                        isCompleted ? 'bg-primary-dark' : 'bg-border'
                      }`}
                    />
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      )}

      {/* Status Action Banners */}
      {order.status === 'CONFIRMED' && (
        <div className="flex flex-col gap-3 rounded-2xl border border-primary-light bg-primary-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h4 className="flex items-center gap-2 font-heading text-sm font-bold text-primary-dark">
              <CheckCircle2 className="size-4.5 text-success" aria-hidden="true" />
              Customer Approved the Bill
            </h4>
            <p className="mt-0.5 text-xs text-text-secondary">
              Assign an active delivery rider to dispatch this order.
            </p>
          </div>
          <PrimaryButton icon={Bike} onClick={openAssignModal} className="rounded-[10px] text-xs">
            Assign Rider to Deliver
          </PrimaryButton>
        </div>
      )}

      {order.status === 'DELIVERED' && (
        <div className="flex flex-col gap-3 rounded-2xl border border-primary-light bg-primary-subtle px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="size-6 shrink-0 text-success" aria-hidden="true" />
            <div>
              <h4 className="font-heading text-sm font-bold text-primary-dark">
                Order Completed &amp; Delivered
              </h4>
              <p className="mt-0.5 text-xs text-text-secondary">
                Delivered{order.delivery?.rider ? ` by ${order.delivery.rider.fullName}` : ''}. All medicines received by customer.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Main 12-Column Workspace */}
      <div className="grid items-start gap-6 lg:grid-cols-12">
        {/* Left Sidebar: Customer Details, Rider, Photos, Shelf Check */}
        <div className="space-y-5 lg:col-span-4 lg:sticky lg:top-6">
          {/* Customer Details Card */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <h2 className="font-heading text-sm font-bold text-text">Customer Details</h2>

            <div className="mt-4 flex items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle font-heading text-xs font-bold text-primary-dark ring-1 ring-primary-light">
                {initialsOf(order.customer?.fullName || 'C')}
              </span>
              <div className="min-w-0">
                <p className="truncate font-heading text-sm font-bold text-text">
                  {order.customer?.fullName || 'Customer'}
                </p>
                <p className="text-[11px] font-medium text-text-muted">Registered Customer</p>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              {order.customer?.phone && (
                <a
                  href={`tel:${order.customer.phone}`}
                  className="flex items-center gap-2.5 font-medium text-text-secondary tabular-nums transition-colors hover:text-primary-dark"
                >
                  <Phone className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span>{order.customer.phone}</span>
                </a>
              )}
              {order.customer?.email && (
                <a
                  href={`mailto:${order.customer.email}`}
                  className="flex items-center gap-2.5 truncate font-medium text-text-secondary transition-colors hover:text-primary-dark"
                >
                  <Mail className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
                  <span className="truncate">{order.customer.email}</span>
                </a>
              )}
            </div>

            <div className="my-4 border-t border-border" />

            <div className="flex items-start gap-2.5 text-xs">
              <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold leading-snug text-text">
                  {order.address?.fullAddress || 'Address not provided'}
                </p>
                <p className="mt-0.5 text-text-secondary">
                  {[order.address?.area, order.address?.city].filter(Boolean).join(', ')}
                  {order.address?.pincode ? ` - ${order.address.pincode}` : ''}
                </p>
                {order.address?.deliveryInstructions && (
                  <p className="mt-1 italic text-text-muted">
                    Note: {order.address.deliveryInstructions}
                  </p>
                )}
              </div>
            </div>

            {order.customerInstructions && (
              <div className="mt-4 rounded-xl bg-primary-subtle px-3.5 py-2.5 text-xs">
                <span className="font-heading font-semibold text-primary-dark">
                  Customer Instructions
                </span>
                <p className="mt-0.5 leading-relaxed text-text-secondary">
                  {order.customerInstructions}
                </p>
              </div>
            )}
          </section>

          {/* Assigned Delivery Rider */}
          {order.delivery?.rider ? (
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-sm font-bold text-text">Delivery Rider</h2>
                <span className="inline-flex rounded-full bg-primary-subtle px-2.5 py-0.5 font-heading text-[10px] font-bold tracking-wider text-success uppercase">
                  {order.delivery.status.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="mt-3.5 flex items-center gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary-dark">
                  <Bike className="size-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-heading text-sm font-semibold text-text">
                    {order.delivery.rider.fullName}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-text-secondary tabular-nums">
                    <Phone className="size-3 text-text-muted" aria-hidden="true" />
                    <span>{order.delivery.rider.phone}</span>
                  </div>
                </div>
              </div>

              {order.allowedActions?.canReassignRider && (
                <button
                  type="button"
                  onClick={openAssignModal}
                  className="mt-4 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] border border-border-strong bg-surface text-xs font-semibold text-text transition-colors hover:bg-surface-muted"
                >
                  <Bike className="size-3.5" aria-hidden="true" />
                  Reassign Rider
                </button>
              )}
            </section>
          ) : order.allowedActions?.canAssignRider ? (
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-heading text-sm font-bold text-text">Delivery Rider</h2>
                <span className="inline-flex rounded-full bg-warning-subtle px-2.5 py-0.5 font-heading text-[10px] font-bold tracking-wider text-warning uppercase">
                  Unassigned
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-text-secondary">
                Assign a rider directly whenever you are ready to dispatch this order.
              </p>
              <button
                type="button"
                onClick={openAssignModal}
                className="mt-3.5 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] bg-primary-dark px-4 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary"
              >
                <Bike className="size-3.5" aria-hidden="true" />
                Assign Rider Now
              </button>
            </section>
          ) : null}

          {/* Prescription Photos */}
          {order.photos && order.photos.length > 0 && (
            <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
              <h2 className="font-heading text-sm font-bold text-text">
                Prescription Photos ({order.photos.length})
              </h2>
              <p className="mt-0.5 text-xs text-text-muted">Click to zoom and verify details</p>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {order.photos.map((photo) => {
                  const url = `/uploads/${photo.id}`
                  return (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setPreviewPhoto(url)}
                      className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-surface-muted transition-colors hover:border-primary"
                    >
                      <img
                        src={url}
                        alt="Prescription preview"
                        className="size-full object-cover transition-transform duration-150 group-hover:scale-105"
                      />
                      <span className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
                        <span className="rounded-lg bg-surface px-2.5 py-1 text-[11px] font-semibold text-text shadow-card">
                          Enlarge
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {/* Shelf Availability Check Card */}
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <h2 className="font-heading text-sm font-bold text-text">Shelf Availability Check</h2>
            <p className="mt-0.5 text-xs text-text-muted">
              Mark out-of-stock items and add pharmacist alternatives.
            </p>

            <div className="mt-4 space-y-2.5">
              {order.requestedItems.length === 0 ? (
                <p className="rounded-xl bg-background px-3 py-2.5 text-xs text-text-muted">
                  No written medicine list — check uploaded prescription photos.
                </p>
              ) : (
                order.requestedItems.map((item, idx) => {
                  const review = item.id
                    ? itemReviews[item.id] ?? { isUnavailable: false, alternativeNote: '' }
                    : null
                  const isUnavailable = Boolean(review?.isUnavailable)

                  return (
                    <div
                      key={item.id ?? idx}
                      className={`space-y-2 rounded-xl border p-3 transition-colors ${
                        isUnavailable ? 'border-danger/35 bg-danger-subtle/30' : 'border-border bg-background/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-semibold leading-snug text-text">
                            {item.description}
                          </p>
                          <span className="mt-1 inline-flex rounded-md bg-surface px-1.5 py-0.5 font-heading text-[10px] font-bold text-text-secondary ring-1 ring-border tabular-nums">
                            ×{item.quantity}
                          </span>
                        </div>

                        {review && (
                          <button
                            type="button"
                            onClick={() =>
                              setItemReviews({
                                ...itemReviews,
                                [item.id!]: { ...review, isUnavailable: !review.isUnavailable },
                              })
                            }
                            aria-pressed={isUnavailable}
                            className={`shrink-0 rounded-full px-2.5 py-1 font-heading text-[10px] font-bold tracking-wide uppercase transition-colors ${
                              isUnavailable
                                ? 'bg-danger-subtle text-danger-text ring-1 ring-danger/30'
                                : 'bg-primary-subtle text-success ring-1 ring-primary-light/80 hover:bg-primary-light/40'
                            }`}
                          >
                            {isUnavailable ? 'Unavailable' : 'In Stock'}
                          </button>
                        )}
                      </div>

                      {isUnavailable && review && (
                        <input
                          placeholder="Suggest alternative brand / generic..."
                          value={review.alternativeNote}
                          onChange={(e) =>
                            setItemReviews({
                              ...itemReviews,
                              [item.id!]: { ...review, alternativeNote: e.target.value },
                            })
                          }
                          className={`h-9 w-full px-3 text-xs ${INPUT_BASE}`}
                        />
                      )}
                    </div>
                  )
                })
              )}

              <div className="pt-1">
                <label
                  htmlFor="pharmacist-remarks"
                  className="mb-1.5 block text-xs font-semibold text-text"
                >
                  Pharmacist Remarks to Customer
                </label>
                <textarea
                  id="pharmacist-remarks"
                  placeholder="e.g. Mox 500mg provided in place of Amoxicillin with doctor approval"
                  value={adminRemarks}
                  onChange={(e) => setAdminRemarks(e.target.value)}
                  rows={3}
                  className={`min-h-[84px] w-full resize-y px-3 py-2.5 text-xs leading-relaxed ${INPUT_BASE}`}
                />
              </div>

              {isUnderReview && (
                <button
                  type="button"
                  onClick={handleSaveReviewNotes}
                  disabled={isSavingReview}
                  className="inline-flex h-10 w-full items-center justify-center rounded-[10px] border border-border-strong bg-surface px-4 text-xs font-semibold text-text transition-colors hover:border-primary-dark/40 hover:bg-primary-subtle/50 disabled:opacity-50"
                >
                  {isSavingReview ? 'Saving...' : 'Save Shelf Notes'}
                </button>
              )}
            </div>
          </section>
        </div>

        {/* Right Hero Panel: Prepare Customer Bill Studio */}
        <div className="lg:col-span-8">
          <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
            {/* Card Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-heading text-lg font-bold text-text">
                    {order.invoice
                      ? `Customer Bill (Version ${order.invoice.version})`
                      : 'Prepare Customer Bill'}
                  </h2>
                  <span className="inline-flex rounded-md bg-primary-subtle px-2 py-0.5 font-heading text-[10px] font-bold tracking-wider text-primary-dark uppercase">
                    {order.invoice?.status || 'DRAFT'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-text-muted">
                  Enter verified medicine names, quantities, and unit prices to generate the invoice.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {canUnlockBillEdit && !isUnderReview && !isManualEditingBill && (
                  <button
                    type="button"
                    onClick={() => setIsManualEditingBill(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-primary-dark/30 bg-primary-subtle px-3 font-heading text-xs font-semibold text-primary-dark transition-colors hover:bg-primary-light/60"
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                    Edit Bill
                  </button>
                )}
                <span className="hidden rounded-full border border-border bg-background px-3 py-1 text-[11px] font-medium text-text-secondary sm:inline-flex">
                  Auto-calc enabled
                </span>
              </div>
            </div>

            {isPendingReview ? (
              <div className="mt-5 rounded-2xl border border-warning/30 bg-warning-subtle/50 px-6 py-10 text-center">
                <Clock className="mx-auto size-9 text-warning" aria-hidden="true" />
                <h3 className="mt-3 font-heading text-base font-bold text-text">
                  Order is waiting for review
                </h3>
                <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-text-secondary">
                  Start reviewing this request to check shelf stock, calculate delivery charge, and prepare the customer bill.
                </p>
                <button
                  type="button"
                  onClick={handleStartReview}
                  className="mt-5 inline-flex h-10 items-center gap-2 rounded-[10px] bg-primary-dark px-5 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary"
                >
                  Start Review Now
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-5">
                {/* Desktop Column Headers (Zero Horizontal Scroll!) */}
                <div className="hidden md:grid md:grid-cols-[minmax(0,1fr)_76px_118px_104px_36px] items-center gap-3 px-1 font-heading text-[11px] font-bold tracking-wider text-text-muted uppercase">
                  <span>Medicine / Description</span>
                  <span className="text-center">Qty</span>
                  <span className="text-right">Unit Price (₹)</span>
                  <span className="text-right">Total (₹)</span>
                  <span className="sr-only">Remove</span>
                </div>

                {/* Line Item Rows */}
                <div className="space-y-3">
                  {lineItems.map((item, idx) => {
                    const lineTotal = item.quantity * (item.unitPriceRupees || 0)
                    return (
                      <div
                        key={idx}
                        className="rounded-xl border border-border/80 bg-background/40 p-3 md:rounded-none md:border-x-0 md:border-t-0 md:border-b md:bg-transparent md:px-1 md:pt-0 md:pb-3"
                      >
                        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-[minmax(0,1fr)_76px_118px_104px_36px] md:items-start md:gap-3">
                          {/* Description */}
                          <div className="min-w-0 space-y-1.5">
                            {isBillEditable ? (
                              <>
                                <input
                                  aria-label={`Medicine name row ${idx + 1}`}
                                  placeholder="e.g. Dolo 650mg Tablet (Strip of 15)"
                                  value={item.description}
                                  onChange={(e) => updateLineItem(idx, { description: e.target.value })}
                                  onBlur={(e) => lookupLastPriceForRow(idx, e.target.value)}
                                  className={`h-10 w-full px-3 text-[13px] font-medium ${INPUT_BASE}`}
                                />
                                <div className="flex flex-wrap items-center gap-2">
                                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-text-secondary">
                                    <input
                                      type="checkbox"
                                      checked={item.isSubstitute}
                                      onChange={(e) =>
                                        updateLineItem(idx, { isSubstitute: e.target.checked })
                                      }
                                      className="size-3.5 rounded accent-primary-dark"
                                    />
                                    Mark as substitute
                                  </label>
                                  {item.isSubstitute && (
                                    <input
                                      placeholder="Original prescribed item..."
                                      value={item.substituteFor}
                                      onChange={(e) =>
                                        updateLineItem(idx, { substituteFor: e.target.value })
                                      }
                                      className={`h-7 min-w-[160px] flex-1 px-2.5 text-[11px] ${INPUT_BASE}`}
                                    />
                                  )}
                                </div>
                              </>
                            ) : (
                              <div>
                                <p className="text-[13px] font-semibold text-text">{item.description}</p>
                                {item.isSubstitute && (
                                  <p className="mt-0.5 text-[11px] text-text-muted">
                                    Alternative for {item.substituteFor || 'prescribed item'}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Qty + Unit Price + Total + Remove (row on mobile, grid cells on md+) */}
                          <div className="grid grid-cols-[72px_1fr_auto_36px] items-center gap-2 md:contents">
                            <div>
                              <span className="mb-1 block text-[10px] font-semibold text-text-muted uppercase md:hidden">
                                Qty
                              </span>
                              {isBillEditable ? (
                                <input
                                  type="number"
                                  min={1}
                                  aria-label={`Quantity row ${idx + 1}`}
                                  value={item.quantity}
                                  onChange={(e) =>
                                    updateLineItem(idx, {
                                      quantity: Math.max(1, parseInt(e.target.value, 10) || 1),
                                    })
                                  }
                                  className={`h-10 w-full px-2 text-center text-[13px] font-semibold tabular-nums ${INPUT_BASE}`}
                                />
                              ) : (
                                <p className="py-2 text-center text-[13px] font-semibold text-text tabular-nums">
                                  {item.quantity}
                                </p>
                              )}
                            </div>

                            <div>
                              <span className="mb-1 block text-[10px] font-semibold text-text-muted uppercase md:hidden">
                                Unit Price
                              </span>
                              {isBillEditable ? (
                                <div className="space-y-1">
                                  <div className="relative">
                                    <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-text-muted">
                                      ₹
                                    </span>
                                    <input
                                      type="number"
                                      min={0.5}
                                      step="0.5"
                                      required
                                      aria-label={`Unit price row ${idx + 1}`}
                                      aria-invalid={showPriceErrors && item.unitPriceRupees <= 0}
                                      value={item.unitPriceRupees}
                                      onChange={(e) =>
                                        updateLineItem(idx, {
                                          unitPriceRupees: parseFloat(e.target.value) || 0,
                                        })
                                      }
                                      className={`h-10 w-full pl-6 pr-2.5 text-right text-[13px] font-medium tabular-nums ${
                                        showPriceErrors && item.unitPriceRupees <= 0
                                          ? 'rounded-[10px] border border-danger bg-danger-subtle/30 text-danger-text focus:border-danger focus:outline-none focus:ring-2 focus:ring-danger/20'
                                          : INPUT_BASE
                                      }`}
                                    />
                                  </div>
                                  {showPriceErrors && item.unitPriceRupees <= 0 && (
                                    <p className="text-right text-[10px] font-semibold text-danger-text">
                                      Price required
                                    </p>
                                  )}
                                  {lastPriceMap[item.description.trim().toLowerCase()] && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateLineItem(idx, {
                                          unitPriceRupees:
                                            lastPriceMap[item.description.trim().toLowerCase()] / 100,
                                        })
                                      }
                                      className="block w-full text-right text-[10px] font-semibold text-primary hover:underline tabular-nums"
                                    >
                                      Last used: ₹
                                      {(lastPriceMap[item.description.trim().toLowerCase()] / 100).toFixed(2)}
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <p className="py-2 text-right text-[13px] text-text tabular-nums">
                                  ₹{item.unitPriceRupees.toFixed(2)}
                                </p>
                              )}
                            </div>

                            <div className="text-right md:pt-2.5">
                              <span className="mb-1 block text-[10px] font-semibold text-text-muted uppercase md:hidden">
                                Total
                              </span>
                              <span className="font-heading text-[13px] font-bold text-text tabular-nums whitespace-nowrap">
                                ₹{lineTotal.toFixed(2)}
                              </span>
                            </div>

                            {isBillEditable ? (
                              <button
                                type="button"
                                onClick={() => removeLineItem(idx)}
                                aria-label={`Remove line item ${idx + 1}`}
                                className="inline-flex size-9 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-danger-subtle hover:text-danger-text md:mt-0.5"
                              >
                                <Trash2 className="size-4" aria-hidden="true" />
                              </button>
                            ) : (
                              <span />
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Add Medicine Line Item */}
                {isBillEditable && (
                  <button
                    type="button"
                    onClick={addLineItem}
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-border-strong bg-background/50 text-xs font-semibold text-primary-dark transition-colors hover:border-primary hover:bg-primary-subtle/60"
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    Add Medicine Line Item
                  </button>
                )}

                {/* 2-Column Notes + Totals Ledger */}
                <div className="grid gap-5 border-t border-border pt-5 md:grid-cols-12">
                  <div className="md:col-span-6">
                    <label
                      htmlFor="bill-remarks"
                      className="mb-1.5 block text-xs font-semibold text-text"
                    >
                      Bill Remarks / Store Notes
                    </label>
                    <textarea
                      id="bill-remarks"
                      placeholder="e.g. Free delivery on orders above ₹500. Thank you for choosing CK Medical."
                      value={invoiceRemarks}
                      onChange={(e) => setInvoiceRemarks(e.target.value)}
                      disabled={!isBillEditable}
                      rows={4}
                      className={`min-h-[116px] w-full resize-y px-3 py-2.5 text-xs leading-relaxed ${INPUT_BASE}`}
                    />
                  </div>

                  {/* Totals Ledger Panel */}
                  <div className="rounded-xl border border-border bg-background p-4 md:col-span-6">
                    <div className="space-y-3 text-xs">
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium text-text-secondary whitespace-nowrap">
                          Subtotal
                        </span>
                        <span className="font-heading text-sm font-semibold text-text tabular-nums">
                          ₹{subtotalRupees.toFixed(2)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium text-text-secondary whitespace-nowrap">
                          Discount
                        </span>
                        {isBillEditable ? (
                          <div className="relative w-28">
                            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-text-muted">
                              ₹
                            </span>
                            <input
                              type="number"
                              min={0}
                              aria-label="Discount in rupees"
                              value={discountRupees}
                              onChange={(e) => setDiscountRupees(parseFloat(e.target.value) || 0)}
                              className={`h-9 w-full pl-6 pr-2.5 text-right text-xs font-semibold tabular-nums ${INPUT_BASE}`}
                            />
                          </div>
                        ) : (
                          <span className="font-semibold text-danger-text tabular-nums">
                            -₹{(discountRupees || 0).toFixed(2)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="font-medium text-text-secondary whitespace-nowrap">
                          Tax / GST
                        </span>
                        {isBillEditable ? (
                          <div className="relative w-28">
                            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-text-muted">
                              ₹
                            </span>
                            <input
                              type="number"
                              min={0}
                              aria-label="Tax in rupees"
                              value={taxRupees}
                              onChange={(e) => setTaxRupees(parseFloat(e.target.value) || 0)}
                              className={`h-9 w-full pl-6 pr-2.5 text-right text-xs font-semibold tabular-nums ${INPUT_BASE}`}
                            />
                          </div>
                        ) : (
                          <span className="font-semibold text-text tabular-nums">
                            ₹{(taxRupees || 0).toFixed(2)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-text-secondary whitespace-nowrap">
                          Delivery Charge
                        </span>
                        {isBillEditable ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={handleCalculateDistance}
                              disabled={isCalculatingDistance}
                              title="Auto calculate road distance from store to customer"
                              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-[10px] border border-primary-light bg-primary-subtle px-2.5 text-[11px] font-semibold text-primary-dark whitespace-nowrap transition-colors hover:bg-primary-light/50 disabled:opacity-50"
                            >
                              <Route className="size-3.5" aria-hidden="true" />
                              {isCalculatingDistance ? 'Calc...' : 'Calc Distance'}
                            </button>
                            <div className="relative w-24">
                              <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-text-muted">
                                ₹
                              </span>
                              <input
                                type="number"
                                min={0}
                                aria-label="Delivery charge in rupees"
                                value={deliveryChargeRupees}
                                onChange={(e) =>
                                  setDeliveryChargeRupees(parseFloat(e.target.value) || 0)
                                }
                                className={`h-9 w-full pl-6 pr-2 text-right text-xs font-semibold tabular-nums ${INPUT_BASE}`}
                              />
                            </div>
                          </div>
                        ) : (
                          <span className="font-semibold text-text tabular-nums">
                            ₹{(deliveryChargeRupees || 0).toFixed(2)}
                          </span>
                        )}
                      </div>

                      {distanceInfo && (
                        <p className="text-right text-[11px] font-medium text-primary">
                          {distanceInfo}
                        </p>
                      )}

                      <div className="flex items-center justify-between border-t border-border-strong/60 pt-3">
                        <span className="font-heading text-sm font-bold text-text">
                          Grand Total
                        </span>
                        <span className="font-heading text-xl font-bold text-primary-dark tabular-nums">
                          ₹{grandTotalRupees.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Action Footer Bar */}
                {isBillEditable && (
                  <div className="flex flex-col-reverse gap-2.5 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-end">
                    {isManualEditingBill && !isUnderReview && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsManualEditingBill(false)
                          setShowPriceErrors(false)
                          reload()
                        }}
                        disabled={isSavingDraft || isSending}
                        className="inline-flex h-11 items-center justify-center rounded-[10px] border border-border-strong bg-surface px-5 font-heading text-xs font-semibold text-text-secondary transition-colors hover:bg-surface-muted sm:h-10"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      disabled={isSavingDraft || isSending}
                      className={`inline-flex h-11 items-center justify-center rounded-[10px] px-5 font-heading text-xs font-semibold transition-colors disabled:opacity-50 sm:h-10 ${
                        isUnderReview
                          ? 'border border-border-strong bg-surface text-text hover:bg-surface-muted'
                          : 'bg-primary-dark text-white shadow-card hover:bg-primary'
                      }`}
                    >
                      {isSavingDraft
                        ? 'Saving...'
                        : isUnderReview
                        ? 'Save Draft'
                        : 'Save Bill Changes'}
                    </button>
                    {isUnderReview && (
                      <button
                        type="button"
                        onClick={handleSendInvoice}
                        disabled={isSending || isSavingDraft}
                        className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-primary-dark px-5 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary disabled:opacity-50 sm:h-10"
                      >
                        <Send className="size-3.5" aria-hidden="true" />
                        {isSending ? 'Sending Bill...' : 'Send Bill to Customer'}
                      </button>
                    )}
                  </div>
                )}

                {isAwaitingApproval && (
                  <div className="flex flex-col gap-3 rounded-xl border border-info/30 bg-info-subtle/60 px-4 py-3.5 text-xs text-info sm:flex-row sm:items-center sm:justify-between">
                    <span>
                      Bill version <strong>{order.invoice?.version}</strong> sent on{' '}
                      {formatDateTime(order.invoice?.sentAt)}. Waiting for customer approval.
                    </span>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSendWhatsApp}
                        className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#25D366] px-3 text-xs font-semibold text-white shadow-card transition-colors hover:bg-[#20ba59]"
                        title="Send bill and PDF link to customer on WhatsApp"
                      >
                        <MessageCircle className="size-3.5" aria-hidden="true" />
                        WhatsApp Bill
                      </button>
                      <button
                        type="button"
                        onClick={handleWithdrawInvoice}
                        disabled={isWithdrawing}
                        className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-3 text-xs font-semibold text-text transition-colors hover:bg-surface-muted disabled:opacity-50"
                      >
                        <Undo2 className="size-3.5" aria-hidden="true" />
                        Withdraw to Edit
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Prescription Preview Zoom Modal */}
      <Modal
        isOpen={Boolean(previewPhoto)}
        onClose={() => setPreviewPhoto(null)}
        title="Prescription Verification"
      >
        {previewPhoto && (
          <div className="text-center">
            <img
              src={previewPhoto}
              alt="Prescription full zoom"
              className="mx-auto max-h-[75vh] w-auto rounded-xl object-contain"
            />
          </div>
        )}
      </Modal>

      {/* Rider Assignment Modal */}
      <Modal
        isOpen={isAssignModalOpen}
        onClose={() => setIsAssignModalOpen(false)}
        title="Assign Delivery Rider"
      >
        <form onSubmit={handleAssignRiderSubmit} className="space-y-4">
          <p className="text-xs text-text-secondary">
            Select an active delivery rider for order <strong>#{order?.orderNumber}</strong>. Only the selected rider will receive this delivery on their phone.
          </p>

          {order && order.status !== 'CONFIRMED' && !order.allowedActions?.canReassignRider && (
            <div className="rounded-xl border border-primary-light bg-primary-subtle px-3.5 py-2.5 text-xs text-primary-dark">
              {order.invoice
                ? 'Assigning now will dispatch immediately and mark any draft/sent bill as Cash on Delivery.'
                : 'No bill is prepared yet. You can still assign this rider immediately and prepare the bill separately.'}
            </div>
          )}

          {assignError && (
            <div className="rounded-xl bg-danger-subtle p-3 text-xs font-medium text-danger-text">
              {assignError}
            </div>
          )}

          {isLoadingRiders ? (
            <LoadingState label="Loading available riders..." />
          ) : availableRiders.length === 0 ? (
            <div className="rounded-xl border border-border p-4 text-center text-xs text-text-secondary">
              No active delivery riders found. Please make sure riders are created and marked as active in Rider Management.
            </div>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {availableRiders.map((r) => {
                const isSelected = selectedRiderId === r.id
                return (
                  <label
                    key={r.id}
                    onClick={() => setSelectedRiderId(r.id)}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition-colors ${
                      isSelected
                        ? 'border-primary bg-primary-subtle/50 ring-1 ring-primary'
                        : 'border-border bg-surface hover:border-primary/40'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="selectedRider"
                        value={r.id}
                        checked={isSelected}
                        onChange={() => setSelectedRiderId(r.id)}
                        className="accent-primary-dark"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-heading text-sm font-semibold text-text">
                            {r.fullName}
                          </span>
                          <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                            {r.riderId || 'Rider'}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-text-secondary tabular-nums">
                          <Phone className="size-3 text-text-muted" aria-hidden="true" />
                          <span>{r.phone}</span>
                        </div>
                      </div>
                    </div>
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        r.activeDeliveries === 0
                          ? 'bg-primary-subtle text-success'
                          : 'bg-warning-subtle text-warning'
                      }`}
                    >
                      {r.activeDeliveries === 0
                        ? 'Free (0 active)'
                        : `${r.activeDeliveries} in progress`}
                    </span>
                  </label>
                )
              })}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
            <SecondaryButton type="button" onClick={() => setIsAssignModalOpen(false)}>
              Cancel
            </SecondaryButton>
            <PrimaryButton
              type="submit"
              icon={Bike}
              isLoading={isAssigningRider}
              disabled={!selectedRiderId || isAssigningRider || availableRiders.length === 0}
            >
              Assign Rider
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  )
}
