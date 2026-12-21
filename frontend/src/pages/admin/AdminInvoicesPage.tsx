import {
  AlertTriangle,
  Bike,
  CheckCircle2,
  Clock,
  MessageCircle,
  Phone,
  Receipt,
  Search,
  Trash2,
} from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { DangerButton, PrimaryButton, SecondaryButton } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { LoadingState } from '../../components/ui/LoadingState'
import { Modal } from '../../components/ui/Modal'
import { NumberedPagination, SortableHeader } from '../../components/ui/NumberedPagination'
import { ViewModeToggle } from '../../components/ui/ViewModeToggle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useToast } from '../../hooks/useToast'
import { useViewMode } from '../../hooks/useViewMode'
import {
  approveAdminInvoice,
  assignRiderToOrder,
  bulkDeleteAdminInvoices,
  deleteAdminInvoice,
  fetchAdminInvoices,
  fetchAvailableRiders,
  type AvailableRider,
} from '../../services/admin.service'
import type { Invoice, InvoiceStatus } from '../../types/invoice'
import { getErrorMessage } from '../../utils/apiError'
import { downloadInvoicePdf } from '../../utils/downloadPdf'
import { formatDateTime, formatPaise } from '../../utils/format'
import { InvoiceRowMenu } from './InvoiceRowMenu'

const FILTER_TABS = [
  { value: '', label: 'All Bills' },
  { value: 'DRAFT', label: 'Drafts' },
  { value: 'SENT', label: 'Awaiting Customer' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
]

const STATUS_PILLS: Record<InvoiceStatus, { label: string; classes: string }> = {
  DRAFT: { label: 'DRAFT', classes: 'bg-surface-muted text-text-secondary' },
  SENT: { label: 'AWAITING', classes: 'bg-warning-subtle text-warning' },
  APPROVED: { label: 'APPROVED', classes: 'bg-primary-subtle text-success' },
  REJECTED: { label: 'REJECTED', classes: 'bg-danger-subtle text-danger-text' },
  REVISED: { label: 'REVISED', classes: 'bg-surface-muted text-text-muted' },
}

type InvoiceSortKey =
  | 'invoice_asc'
  | 'invoice_desc'
  | 'date_asc'
  | 'date_desc'
  | 'customer_asc'
  | 'customer_desc'
  | 'items_asc'
  | 'items_desc'
  | 'amount_asc'
  | 'amount_desc'
  | 'status_asc'
  | 'status_desc'

export default function AdminInvoicesPage() {
  const navigate = useNavigate()
  const showToast = useToast()

  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState<InvoiceSortKey>('date_desc')
  const [viewMode, setViewMode] = useViewMode('ck-view:admin-invoices')
  const [activeMenuInvoiceId, setActiveMenuInvoiceId] = useState<string | null>(null)

  // Modal State for Confirm & Assign Rider
  const [activeInvoiceForDispatch, setActiveInvoiceForDispatch] = useState<Invoice | null>(null)
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CASH'>('UPI')
  const [availableRiders, setAvailableRiders] = useState<AvailableRider[]>([])
  const [selectedRiderId, setSelectedRiderId] = useState<string>('')
  const [isLoadingRiders, setIsLoadingRiders] = useState(false)
  const [isDispatching, setIsDispatching] = useState(false)
  const [dispatchError, setDispatchError] = useState<string | null>(null)

  // Selection and Deletion State
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>([])
  const [invoiceToDelete, setInvoiceToDelete] = useState<Invoice | null>(null)
  const [isDeletingSingle, setIsDeletingSingle] = useState(false)
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)
  const [isDeletingBulk, setIsDeletingBulk] = useState(false)

  const { data, error, isLoading, reload } = useAsyncData(
    () =>
      fetchAdminInvoices({
        page,
        pageSize: 10,
        status: status || undefined,
      }),
    [page, status],
  )

  const rawInvoices = useMemo(() => data?.data ?? [], [data?.data])
  const meta = data?.meta

  // Live billing summary computed from loaded invoices
  const summary = useMemo(() => {
    const totalBilledPaise = rawInvoices.reduce((sum, inv) => sum + (inv.grandTotalPaise || 0), 0)
    const awaiting = rawInvoices.filter((inv) => inv.status === 'SENT')
    const approved = rawInvoices.filter((inv) => inv.status === 'APPROVED')
    return {
      totalBilledPaise,
      awaitingCount: awaiting.length,
      awaitingPaise: awaiting.reduce((sum, inv) => sum + (inv.grandTotalPaise || 0), 0),
      approvedCount: approved.length,
      approvedPaise: approved.reduce((sum, inv) => sum + (inv.grandTotalPaise || 0), 0),
    }
  }, [rawInvoices])

  // Client-side search & sorting for instant smooth feedback
  const visibleInvoices = useMemo(() => {
    const query = search.trim().toLowerCase()
    const filtered = query
      ? rawInvoices.filter((inv) => {
          const code = `inv-${inv.orderNumber || ''}-v${inv.version}`.toLowerCase()
          return (
            code.includes(query) ||
            (inv.customerName || '').toLowerCase().includes(query) ||
            (inv.customerPhone || '').toLowerCase().includes(query)
          )
        })
      : [...rawInvoices]

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'invoice_asc':
          return (`${a.orderNumber ?? ''}-v${a.version}`).localeCompare(`${b.orderNumber ?? ''}-v${b.version}`)
        case 'invoice_desc':
          return (`${b.orderNumber ?? ''}-v${b.version}`).localeCompare(`${a.orderNumber ?? ''}-v${a.version}`)
        case 'date_asc':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case 'date_desc':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        case 'customer_asc':
          return (a.customerName || '').localeCompare(b.customerName || '')
        case 'customer_desc':
          return (b.customerName || '').localeCompare(a.customerName || '')
        case 'items_asc':
          return (a.lineItems?.length ?? 0) - (b.lineItems?.length ?? 0)
        case 'items_desc':
          return (b.lineItems?.length ?? 0) - (a.lineItems?.length ?? 0)
        case 'amount_asc':
          return (a.grandTotalPaise || 0) - (b.grandTotalPaise || 0)
        case 'amount_desc':
          return (b.grandTotalPaise || 0) - (a.grandTotalPaise || 0)
        case 'status_asc':
          return a.status.localeCompare(b.status)
        case 'status_desc':
          return b.status.localeCompare(a.status)
      }
    })

    return filtered
  }, [rawInvoices, search, sortBy])

  const allCurrentIds = visibleInvoices.map((inv) => inv.id)
  const isAllSelected =
    allCurrentIds.length > 0 && allCurrentIds.every((id) => selectedInvoiceIds.includes(id))

  function toggleSort(ascKey: InvoiceSortKey, descKey: InvoiceSortKey) {
    setSortBy((current) => (current === ascKey ? descKey : ascKey))
  }

  function getSortDirection(ascKey: InvoiceSortKey, descKey: InvoiceSortKey): 'asc' | 'desc' | null {
    if (sortBy === ascKey) return 'asc'
    if (sortBy === descKey) return 'desc'
    return null
  }

  function toggleSelectAll() {
    if (isAllSelected) {
      setSelectedInvoiceIds(selectedInvoiceIds.filter((id) => !allCurrentIds.includes(id)))
    } else {
      setSelectedInvoiceIds(Array.from(new Set([...selectedInvoiceIds, ...allCurrentIds])))
    }
  }

  function toggleSelectOne(id: string) {
    if (selectedInvoiceIds.includes(id)) {
      setSelectedInvoiceIds(selectedInvoiceIds.filter((item) => item !== id))
    } else {
      setSelectedInvoiceIds([...selectedInvoiceIds, id])
    }
  }

  async function handleConfirmDeleteSingle() {
    if (!invoiceToDelete) return
    setIsDeletingSingle(true)
    try {
      await deleteAdminInvoice(invoiceToDelete.id)
      showToast(
        `Invoice INV-${invoiceToDelete.orderNumber || ''}-v${invoiceToDelete.version} permanently deleted.`,
        'success',
      )
      setSelectedInvoiceIds(selectedInvoiceIds.filter((id) => id !== invoiceToDelete.id))
      setInvoiceToDelete(null)
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete invoice.'), 'error')
    } finally {
      setIsDeletingSingle(false)
    }
  }

  async function handleConfirmBulkDelete() {
    if (selectedInvoiceIds.length === 0) return
    setIsDeletingBulk(true)
    try {
      await bulkDeleteAdminInvoices(selectedInvoiceIds)
      showToast(`${selectedInvoiceIds.length} invoice(s) permanently deleted.`, 'success')
      setSelectedInvoiceIds([])
      setIsBulkDeleteModalOpen(false)
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete selected invoices.'), 'error')
    } finally {
      setIsDeletingBulk(false)
    }
  }

  function openDispatchModal(inv: Invoice) {
    setActiveInvoiceForDispatch(inv)
    setSelectedRiderId('')
    setDispatchError(null)
    setIsLoadingRiders(true)
    fetchAvailableRiders()
      .then((riders) => {
        setAvailableRiders(riders)
        const freeRider = riders.find((r) => r.activeDeliveries === 0)
        if (freeRider) setSelectedRiderId(freeRider.id)
        else if (riders.length > 0) setSelectedRiderId(riders[0].id)
      })
      .catch((err) => {
        setDispatchError(getErrorMessage(err, 'Failed to load active riders.'))
      })
      .finally(() => {
        setIsLoadingRiders(false)
      })
  }

  async function handleDispatchSubmit(e: FormEvent) {
    e.preventDefault()
    if (!activeInvoiceForDispatch || !selectedRiderId) return

    setIsDispatching(true)
    setDispatchError(null)

    try {
      if (activeInvoiceForDispatch.status === 'SENT') {
        await approveAdminInvoice(activeInvoiceForDispatch.id, paymentMethod)
      }

      await assignRiderToOrder(activeInvoiceForDispatch.orderId, selectedRiderId)

      const rider = availableRiders.find((r) => r.id === selectedRiderId)
      showToast(
        `Order confirmed and assigned to ${rider?.fullName || 'rider'}! They can now deliver.`,
        'success',
      )

      setActiveInvoiceForDispatch(null)
      reload()
    } catch (err) {
      setDispatchError(getErrorMessage(err, 'Failed to confirm order and assign rider.'))
    } finally {
      setIsDispatching(false)
    }
  }

  function handleSendWhatsApp(inv: Invoice) {
    const rawPhone = (inv.customerPhone || '').replace(/\D/g, '')
    const phone = rawPhone.length === 10 ? `91${rawPhone}` : rawPhone
    const pdfUrl = `${window.location.origin}/api/admin/invoices/${inv.id}/pdf`

    const message = `🏥 *CK Medical - Medicine Bill*
Hello *${inv.customerName || 'Customer'}*, your medicine bill has been prepared!

📋 *Bill Summary:*
• Order: #${inv.orderNumber || 'ORDER'} (Bill v${inv.version})
• Total Items: ${inv.lineItems?.length ?? 0}
• Grand Total: ${formatPaise(inv.grandTotalPaise)}

📄 *Download & View PDF Bill:*
${pdfUrl}

👉 *Please reply "YES" to this message to confirm your order so we can assign a delivery rider.*`

    const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
    window.open(whatsappUrl, '_blank')
    showToast(`WhatsApp opened for ${inv.customerName || 'customer'} (${inv.customerPhone || phone})`, 'success')
  }

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[28px]">
            Billing &amp; Invoices
          </h1>
          <p className="mt-0.5 text-sm text-text-muted">
            Track customer bills, version revisions, and quick WhatsApp approvals.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search invoices"
              placeholder="Search invoice, order #, or customer..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-surface pl-9 pr-3 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>
          <ViewModeToggle value={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {/* Compact 3-Card Financial Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl bg-primary-dark px-5 py-4 text-white shadow-card">
          <div>
            <p className="text-[11px] font-medium tracking-wide text-primary-light uppercase">
              Total Billed (Page)
            </p>
            <p className="mt-1 font-heading text-2xl font-bold tabular-nums">
              {formatPaise(summary.totalBilledPaise)}
            </p>
          </div>
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-primary-subtle">
            <Receipt className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-5 py-4 shadow-card">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-text-muted uppercase">
              Awaiting Approval
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-heading text-2xl font-bold text-text tabular-nums">
                {formatPaise(summary.awaitingPaise)}
              </span>
              <span className="rounded-full bg-warning-subtle px-2 py-0.5 text-[10px] font-bold text-warning tabular-nums">
                {summary.awaitingCount}
              </span>
            </div>
          </div>
          <span className="flex size-10 items-center justify-center rounded-xl bg-warning-subtle text-warning">
            <Clock className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-5 py-4 shadow-card">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-text-muted uppercase">
              Approved Bills
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-heading text-2xl font-bold text-text tabular-nums">
                {formatPaise(summary.approvedPaise)}
              </span>
              <span className="rounded-full bg-primary-subtle px-2 py-0.5 text-[10px] font-bold text-success tabular-nums">
                {summary.approvedCount}
              </span>
            </div>
          </div>
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary-subtle text-success">
            <CheckCircle2 className="size-5" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter invoices">
        {FILTER_TABS.map((tab) => {
          const isActive = status === tab.value
          return (
            <button
              key={tab.value || 'all'}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setStatus(tab.value)
                setPage(1)
                setSelectedInvoiceIds([])
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                isActive
                  ? 'bg-primary-dark text-white shadow-card'
                  : 'border border-border bg-surface text-text-secondary hover:border-border-strong hover:text-text'
              }`}
            >
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Floating Bulk Selection Bar */}
      {selectedInvoiceIds.length > 0 && (
        <div className="animate-auth-fade-up flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-light bg-primary-subtle px-4 py-2.5">
          <span className="text-xs font-semibold text-primary-dark tabular-nums">
            {selectedInvoiceIds.length} invoice(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedInvoiceIds([])}
              className="rounded-lg px-3 py-1.5 text-xs font-medium text-text-secondary transition-colors hover:bg-surface"
            >
              Clear
            </button>
            <DangerButton
              icon={Trash2}
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="min-h-9 px-3 py-1.5 text-xs"
            >
              Delete Selected
            </DangerButton>
          </div>
        </div>
      )}

      {/* Main Content */}
      {error ? (
        <ErrorState message={getErrorMessage(error)} onRetry={reload} />
      ) : isLoading ? (
        <LoadingState label="Loading invoices..." />
      ) : visibleInvoices.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 shadow-card">
          <EmptyState
            icon={Receipt}
            title="No invoices found"
            message={
              search || status
                ? 'No bills match your current filter or search.'
                : 'Generated customer bills and invoices will appear here.'
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop Floating-Row Ledger Table */}
          <div className={viewMode === 'list' ? 'hidden lg:block' : 'hidden'}>
            <div className="overflow-visible">
              {/* Header Row */}
              <div className="grid grid-cols-[36px_1.45fr_1.15fr_1.25fr_0.65fr_0.9fr_0.95fr_auto] items-center gap-3 px-5 py-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all invoices on this page"
                    className="size-4 cursor-pointer rounded border-border-strong text-primary-dark focus:ring-primary"
                  />
                </div>
                <SortableHeader
                  label="Invoice ID"
                  direction={getSortDirection('invoice_asc', 'invoice_desc')}
                  onClick={() => toggleSort('invoice_asc', 'invoice_desc')}
                />
                <SortableHeader
                  label="Date"
                  direction={getSortDirection('date_asc', 'date_desc')}
                  onClick={() => toggleSort('date_asc', 'date_desc')}
                />
                <SortableHeader
                  label="Customer"
                  direction={getSortDirection('customer_asc', 'customer_desc')}
                  onClick={() => toggleSort('customer_asc', 'customer_desc')}
                />
                <div className="flex justify-center">
                  <SortableHeader
                    label="Items"
                    direction={getSortDirection('items_asc', 'items_desc')}
                    onClick={() => toggleSort('items_asc', 'items_desc')}
                  />
                </div>
                <div className="flex justify-end">
                  <SortableHeader
                    label="Amount"
                    direction={getSortDirection('amount_asc', 'amount_desc')}
                    onClick={() => toggleSort('amount_asc', 'amount_desc')}
                  />
                </div>
                <SortableHeader
                  label="Status"
                  direction={getSortDirection('status_asc', 'status_desc')}
                  onClick={() => toggleSort('status_asc', 'status_desc')}
                />
                <span className="sr-only">Actions</span>
              </div>

              {/* Floating Ledger Rows */}
              <div className="space-y-1.5">
                {visibleInvoices.map((inv) => {
                  const pill = STATUS_PILLS[inv.status] ?? { label: inv.status, classes: 'bg-surface-muted text-text-secondary' }
                  const isSelected = selectedInvoiceIds.includes(inv.id)
                  const isRowElevated = activeMenuInvoiceId === inv.id
                  const invoiceCode = `INV-${inv.orderNumber || 'ORDER'}-v${inv.version}`
                  const canDispatch = inv.status === 'SENT' || inv.status === 'APPROVED'

                  return (
                    <div
                      key={inv.id}
                      className={`grid grid-cols-[36px_1.45fr_1.15fr_1.25fr_0.65fr_0.9fr_0.95fr_auto] items-center gap-3 rounded-xl border bg-surface px-5 py-4 transition-all duration-150 ${
                        isRowElevated
                          ? 'relative z-20 border-border-strong shadow-overlay'
                          : isSelected
                          ? 'border-primary/40 bg-primary-subtle/30 shadow-card'
                          : 'border-border/70 shadow-[0_1px_2px_rgba(15,42,29,0.03)] hover:z-10 hover:border-border-strong hover:shadow-card-hover'
                      }`}
                    >
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectOne(inv.id)}
                          aria-label={`Select invoice ${invoiceCode}`}
                          className="size-4 cursor-pointer rounded border-border-strong text-primary-dark focus:ring-primary"
                        />
                      </div>

                      <Link
                        to={`/admin/orders/${inv.orderId}`}
                        className="truncate font-heading text-[13px] font-semibold text-text tabular-nums transition-colors hover:text-primary"
                      >
                        {invoiceCode}
                      </Link>

                      <span className="truncate text-[13px] text-text-secondary tabular-nums whitespace-nowrap">
                        {formatDateTime(inv.createdAt)}
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-text">
                          {inv.customerName || 'Customer'}
                        </p>
                        {inv.customerPhone && (
                          <p className="truncate text-[11px] text-text-muted tabular-nums">
                            {inv.customerPhone}
                          </p>
                        )}
                      </div>

                      <span className="text-center text-[13px] font-medium text-text-secondary tabular-nums">
                        {inv.lineItems?.length ?? 0}
                      </span>

                      <span className="text-right font-heading text-[13px] font-bold text-text tabular-nums whitespace-nowrap">
                        {formatPaise(inv.grandTotalPaise)}
                      </span>

                      <div>
                        <span
                          className={`inline-flex items-center justify-center rounded-md px-3 py-1.5 font-heading text-[11px] font-bold tracking-wider uppercase whitespace-nowrap ${pill.classes}`}
                        >
                          {pill.label}
                        </span>
                      </div>

                      <div className="flex items-center justify-end gap-1.5">
                        {inv.status === 'SENT' && (
                          <button
                            type="button"
                            onClick={() => handleSendWhatsApp(inv)}
                            title="Share bill PDF on WhatsApp"
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#25D366]/12 px-2.5 text-[11px] font-bold text-[#148a3e] transition-colors hover:bg-[#25D366]/20 whitespace-nowrap"
                          >
                            <MessageCircle className="size-3.5" aria-hidden="true" />
                            <span>WhatsApp</span>
                          </button>
                        )}
                        <InvoiceRowMenu
                          invoiceLabel={invoiceCode}
                          canDispatch={canDispatch}
                          isAwaitingApproval={inv.status === 'SENT'}
                          onOpenChange={(open) => setActiveMenuInvoiceId(open ? inv.id : null)}
                          onDispatch={() => openDispatchModal(inv)}
                          onWhatsApp={() => handleSendWhatsApp(inv)}
                          onDownloadPdf={() =>
                            downloadInvoicePdf(
                              `/admin/invoices/${inv.id}/pdf`,
                              `Invoice-${inv.orderNumber || inv.id}.pdf`,
                            )
                          }
                          onViewOrder={() => navigate(`/admin/orders/${inv.orderId}`)}
                          onDelete={() => setInvoiceToDelete(inv)}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Grid View (Desktop/Tablet) + Mobile Stacked Cards */}
          <div
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3'
                : 'space-y-3 lg:hidden'
            }
          >
            {visibleInvoices.map((inv) => {
              const pill = STATUS_PILLS[inv.status] ?? { label: inv.status, classes: 'bg-surface-muted text-text-secondary' }
              const isSelected = selectedInvoiceIds.includes(inv.id)
              const invoiceCode = `INV-${inv.orderNumber || 'ORDER'}-v${inv.version}`
              const canDispatch = inv.status === 'SENT' || inv.status === 'APPROVED'

              return (
                <div
                  key={inv.id}
                  className={`rounded-2xl border bg-surface p-4 shadow-card transition-colors ${
                    isSelected ? 'border-primary/50 bg-primary-subtle/20' : 'border-border'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(inv.id)}
                        aria-label={`Select invoice ${invoiceCode}`}
                        className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-border-strong text-primary-dark"
                      />
                      <div className="min-w-0">
                        <Link
                          to={`/admin/orders/${inv.orderId}`}
                          className="block truncate font-heading text-sm font-bold text-text tabular-nums hover:text-primary"
                        >
                          {invoiceCode}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-text-muted tabular-nums">
                          {formatDateTime(inv.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-md px-2.5 py-1 font-heading text-[10px] font-bold tracking-wider uppercase whitespace-nowrap ${pill.classes}`}
                      >
                        {pill.label}
                      </span>
                      <InvoiceRowMenu
                        invoiceLabel={invoiceCode}
                        canDispatch={canDispatch}
                        isAwaitingApproval={inv.status === 'SENT'}
                        onDispatch={() => openDispatchModal(inv)}
                        onWhatsApp={() => handleSendWhatsApp(inv)}
                        onDownloadPdf={() =>
                          downloadInvoicePdf(
                            `/admin/invoices/${inv.id}/pdf`,
                            `Invoice-${inv.orderNumber || inv.id}.pdf`,
                          )
                        }
                        onViewOrder={() => navigate(`/admin/orders/${inv.orderId}`)}
                        onDelete={() => setInvoiceToDelete(inv)}
                      />
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
                    <div className="col-span-2 min-w-0">
                      <p className="text-[11px] text-text-muted">Customer</p>
                      <p className="truncate font-semibold text-text">
                        {inv.customerName || 'Customer'}
                      </p>
                      {inv.customerPhone && (
                        <p className="truncate text-[11px] text-text-muted tabular-nums">
                          {inv.customerPhone}
                        </p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-text-muted">Grand Total</p>
                      <p className="font-heading text-sm font-bold text-primary-dark tabular-nums">
                        {formatPaise(inv.grandTotalPaise)}
                      </p>
                      <p className="text-[10px] text-text-muted tabular-nums">
                        {inv.lineItems?.length ?? 0} item(s)
                      </p>
                    </div>
                  </div>

                  {inv.status === 'SENT' && (
                    <div className="mt-3 grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleSendWhatsApp(inv)}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] bg-[#25D366]/12 text-xs font-bold text-[#148a3e] transition-colors hover:bg-[#25D366]/20"
                      >
                        <MessageCircle className="size-3.5" aria-hidden="true" />
                        <span>WhatsApp</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openDispatchModal(inv)}
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] bg-primary-dark text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary"
                      >
                        <Bike className="size-3.5" aria-hidden="true" />
                        <span>Assign Rider</span>
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Bottom Numbered Pagination */}
          <NumberedPagination
            page={meta?.page ?? page}
            totalPages={meta?.totalPages ?? 1}
            totalItems={meta?.totalItems ?? visibleInvoices.length}
            visibleCount={visibleInvoices.length}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Confirm & Assign Rider Modal */}
      <Modal
        isOpen={Boolean(activeInvoiceForDispatch)}
        onClose={() => setActiveInvoiceForDispatch(null)}
        title={
          activeInvoiceForDispatch?.status === 'SENT'
            ? 'Approve Bill & Assign Rider'
            : 'Assign Delivery Rider'
        }
      >
        {activeInvoiceForDispatch && (
          <form onSubmit={handleDispatchSubmit} className="space-y-4">
            <div className="space-y-1.5 rounded-xl border border-border bg-background p-3.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-text-muted">Order</span>
                <span className="font-heading font-semibold text-text tabular-nums">
                  #{activeInvoiceForDispatch.orderNumber} (v{activeInvoiceForDispatch.version})
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-text-muted">Customer</span>
                <span className="font-semibold text-text">
                  {activeInvoiceForDispatch.customerName}
                </span>
              </div>
              {activeInvoiceForDispatch.customerPhone && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-text-muted">Phone</span>
                  <span className="inline-flex items-center gap-1 font-medium text-text-secondary tabular-nums">
                    <Phone className="size-3" aria-hidden="true" />
                    {activeInvoiceForDispatch.customerPhone}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-2 border-t border-border pt-1.5">
                <span className="text-text-muted">Amount</span>
                <span className="font-heading text-sm font-bold text-primary-dark tabular-nums">
                  {formatPaise(activeInvoiceForDispatch.grandTotalPaise)}
                </span>
              </div>
            </div>

            {dispatchError && (
              <div className="rounded-xl bg-danger-subtle p-3 text-xs font-medium text-danger-text">
                {dispatchError}
              </div>
            )}

            {activeInvoiceForDispatch.status === 'SENT' && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-text">
                  Select Agreed Payment Method:
                </label>
                <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 transition-colors ${
                      paymentMethod === 'UPI'
                        ? 'border-primary bg-primary-subtle font-semibold text-primary-dark'
                        : 'border-border bg-surface text-text'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="UPI"
                      checked={paymentMethod === 'UPI'}
                      onChange={() => setPaymentMethod('UPI')}
                      className="accent-primary-dark"
                    />
                    Store UPI QR Code
                  </label>
                  <label
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 transition-colors ${
                      paymentMethod === 'CASH'
                        ? 'border-primary bg-primary-subtle font-semibold text-primary-dark'
                        : 'border-border bg-surface text-text'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="CASH"
                      checked={paymentMethod === 'CASH'}
                      onChange={() => setPaymentMethod('CASH')}
                      className="accent-primary-dark"
                    />
                    Cash on Delivery
                  </label>
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-text">
                Select Active Delivery Rider:
              </label>

              {isLoadingRiders ? (
                <LoadingState label="Loading available riders..." />
              ) : availableRiders.length === 0 ? (
                <div className="rounded-xl border border-border p-4 text-center text-xs text-text-secondary">
                  No active delivery riders found. Please make sure riders are created and marked active in Rider Management.
                </div>
              ) : (
                <div className="max-h-56 space-y-2 overflow-y-auto pr-1">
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
                              <span className="font-heading text-xs font-semibold text-text">
                                {r.fullName}
                              </span>
                              <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] text-text-secondary">
                                {r.riderId || 'Rider'}
                              </span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 text-[11px] text-text-secondary tabular-nums">
                              <Phone className="size-3 text-text-muted" aria-hidden="true" />
                              <span>{r.phone}</span>
                            </div>
                          </div>
                        </div>
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            r.activeDeliveries === 0
                              ? 'bg-primary-subtle text-success'
                              : 'bg-warning-subtle text-warning'
                          }`}
                        >
                          {r.activeDeliveries === 0 ? 'Free (0 active)' : `${r.activeDeliveries} active`}
                        </span>
                      </label>
                    )
                  })}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
              <SecondaryButton type="button" onClick={() => setActiveInvoiceForDispatch(null)}>
                Cancel
              </SecondaryButton>
              <PrimaryButton
                type="submit"
                icon={Bike}
                isLoading={isDispatching}
                disabled={!selectedRiderId || isDispatching || availableRiders.length === 0}
              >
                {activeInvoiceForDispatch.status === 'SENT'
                  ? 'Confirm & Assign Rider'
                  : 'Assign Rider'}
              </PrimaryButton>
            </div>
          </form>
        )}
      </Modal>

      {/* Single Invoice Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(invoiceToDelete)}
        onClose={() => {
          if (!isDeletingSingle) setInvoiceToDelete(null)
        }}
        title={`Delete Invoice INV-${invoiceToDelete?.orderNumber || ''}-v${invoiceToDelete?.version || ''}`}
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <SecondaryButton onClick={() => setInvoiceToDelete(null)} disabled={isDeletingSingle}>
              Cancel
            </SecondaryButton>
            <DangerButton onClick={handleConfirmDeleteSingle} isLoading={isDeletingSingle}>
              Delete Permanently
            </DangerButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger-subtle p-3 text-xs text-danger-text">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-bold">Permanent Database Deletion</p>
              <p className="mt-0.5">
                Delete invoice{' '}
                <strong>
                  INV-{invoiceToDelete?.orderNumber || 'ORDER'}-v{invoiceToDelete?.version}
                </strong>
                ?
              </p>
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl bg-background p-3 text-xs">
            <div className="flex justify-between">
              <span className="text-text-secondary">Customer</span>
              <span className="font-semibold text-text">{invoiceToDelete?.customerName || 'Customer'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Grand Total</span>
              <span className="font-heading font-bold text-primary-dark tabular-nums">
                {invoiceToDelete?.grandTotalPaise != null ? formatPaise(invoiceToDelete.grandTotalPaise) : '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-text-secondary">Status</span>
              <span className="font-semibold text-text">{invoiceToDelete?.status}</span>
            </div>
          </div>
        </div>
      </Modal>

      {/* Bulk Invoices Delete Confirmation Modal */}
      <Modal
        isOpen={isBulkDeleteModalOpen}
        onClose={() => {
          if (!isDeletingBulk) setIsBulkDeleteModalOpen(false)
        }}
        title={`Delete ${selectedInvoiceIds.length} Selected Invoices`}
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <SecondaryButton onClick={() => setIsBulkDeleteModalOpen(false)} disabled={isDeletingBulk}>
              Cancel
            </SecondaryButton>
            <DangerButton onClick={handleConfirmBulkDelete} isLoading={isDeletingBulk}>
              Delete All Selected ({selectedInvoiceIds.length})
            </DangerButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger-subtle p-3 text-xs text-danger-text">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-bold">Permanent Bulk Deletion</p>
              <p className="mt-0.5">
                Permanently delete <strong>{selectedInvoiceIds.length} selected invoice(s)</strong> from MongoDB Atlas?
              </p>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}
