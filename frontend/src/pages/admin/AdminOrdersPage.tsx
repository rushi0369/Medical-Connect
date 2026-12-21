import { AlertTriangle, ClipboardList, Search, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { DangerButton, SecondaryButton } from '../../components/ui/Button'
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
  bulkDeleteAdminOrders,
  cancelAdminOrder,
  deleteAdminOrder,
  fetchAdminOrders,
  purgeOldAdminOrders,
  startAdminOrderReview,
  type OrderListSort,
} from '../../services/admin.service'
import type { OrderSummary } from '../../types/order'
import { getErrorMessage } from '../../utils/apiError'
import { formatDateTime, formatPaise } from '../../utils/format'
import { OrderRowMenu } from './OrderRowMenu'

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'PENDING_ADMIN_REVIEW', label: 'New Requests' },
  { value: 'UNDER_REVIEW', label: 'Under Review' },
  { value: 'WAITING_FOR_CUSTOMER_APPROVAL', label: 'Needs Approval' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const PURGE_DAYS_OPTIONS = [
  { value: 10, label: 'Older than 10 days' },
  { value: 20, label: 'Older than 20 days' },
  { value: 30, label: 'Older than 30 days (Recommended)' },
  { value: 60, label: 'Older than 60 days' },
  { value: 90, label: 'Older than 90 days' },
]

const CANCELLABLE_STATUSES = new Set([
  'PENDING_ADMIN_REVIEW',
  'UNDER_REVIEW',
  'WAITING_FOR_CUSTOMER_APPROVAL',
  'CONFIRMED',
  'RIDER_ASSIGNED',
])

function getOrderStatusPill(status: string): { label: string; classes: string } {
  switch (status) {
    case 'PENDING_ADMIN_REVIEW':
      return { label: 'PENDING', classes: 'bg-warning-subtle text-warning' }
    case 'UNDER_REVIEW':
      return { label: 'REVIEWING', classes: 'bg-warning-subtle text-warning' }
    case 'WAITING_FOR_CUSTOMER_APPROVAL':
      return { label: 'APPROVAL', classes: 'bg-warning-subtle text-warning' }
    case 'CONFIRMED':
      return { label: 'CONFIRMED', classes: 'bg-primary-subtle text-success' }
    case 'RIDER_ASSIGNED':
      return { label: 'ASSIGNED', classes: 'bg-info-subtle text-info' }
    case 'OUT_FOR_DELIVERY':
      return { label: 'IN TRANSIT', classes: 'bg-info-subtle text-info' }
    case 'REACHED_CUSTOMER':
      return { label: 'REACHED', classes: 'bg-info-subtle text-info' }
    case 'DELIVERED':
      return { label: 'DELIVERED', classes: 'bg-primary-subtle text-success' }
    case 'DELIVERY_FAILED':
      return { label: 'FAILED', classes: 'bg-danger-subtle text-danger-text' }
    case 'CANCELLED':
      return { label: 'CANCELED', classes: 'bg-surface-muted text-text-muted' }
    default:
      return { label: status.replaceAll('_', ' '), classes: 'bg-surface-muted text-text-secondary' }
  }
}

export default function AdminOrdersPage() {
  const navigate = useNavigate()
  const showToast = useToast()

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [sortBy, setSortBy] = useState<OrderListSort>('newest')
  const [viewMode, setViewMode] = useViewMode('ck-view:admin-orders')
  const [activeMenuOrderId, setActiveMenuOrderId] = useState<string | null>(null)
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null)

  // Single Delete state
  const [deletingOrder, setDeletingOrder] = useState<OrderSummary | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Reject / Cancel state
  const [rejectingOrder, setRejectingOrder] = useState<OrderSummary | null>(null)
  const [rejectReason, setRejectReason] = useState('Unable to fulfill this request right now.')
  const [isRejecting, setIsRejecting] = useState(false)

  // Selection & Bulk Delete state
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([])
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)
  const [isDeletingBulk, setIsDeletingBulk] = useState(false)

  // Bulk Purge state
  const [isPurgeModalOpen, setIsPurgeModalOpen] = useState(false)
  const [purgeAnchorMs, setPurgeAnchorMs] = useState(0)
  const [purgeDays, setPurgeDays] = useState(30)
  const [purgeScope, setPurgeScope] = useState<'ALL' | 'COMPLETED' | 'CANCELLED' | 'DELIVERED'>('COMPLETED')
  const [isPurging, setIsPurging] = useState(false)

  const { data, error, isLoading, reload } = useAsyncData(
    () =>
      fetchAdminOrders({
        page,
        pageSize: 10,
        status: status || undefined,
        search: search.trim() || undefined,
        sort: sortBy,
      }),
    [page, status, search, sortBy],
  )

  const orders = data?.data ?? []
  const meta = data?.meta

  const allCurrentIds = orders.map((o) => o.id)
  const isAllSelected = allCurrentIds.length > 0 && allCurrentIds.every((id) => selectedOrderIds.includes(id))

  function toggleSelectAll() {
    if (isAllSelected) {
      setSelectedOrderIds(selectedOrderIds.filter((id) => !allCurrentIds.includes(id)))
    } else {
      setSelectedOrderIds(Array.from(new Set([...selectedOrderIds, ...allCurrentIds])))
    }
  }

  function toggleSelectOne(id: string) {
    if (selectedOrderIds.includes(id)) {
      setSelectedOrderIds(selectedOrderIds.filter((item) => item !== id))
    } else {
      setSelectedOrderIds([...selectedOrderIds, id])
    }
  }

  function toggleSort(ascKey: OrderListSort, descKey: OrderListSort) {
    setPage(1)
    setSortBy((current) => (current === ascKey ? descKey : ascKey))
  }

  function getSortDirection(ascKey: OrderListSort, descKey: OrderListSort): 'asc' | 'desc' | null {
    if (sortBy === ascKey) return 'asc'
    if (sortBy === descKey) return 'desc'
    return null
  }

  async function handleAcceptOrder(order: OrderSummary) {
    setBusyOrderId(order.id)
    try {
      await startAdminOrderReview(order.id)
      showToast(`Accepted #${order.orderNumber}. Opening order review...`, 'success')
      navigate(`/admin/orders/${order.id}`)
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not accept order.'), 'error')
      reload()
    } finally {
      setBusyOrderId(null)
    }
  }

  async function handleConfirmReject(e: FormEvent) {
    e.preventDefault()
    if (!rejectingOrder) return
    const trimmed = rejectReason.trim()
    if (trimmed.length < 3) {
      showToast('Please enter a short reason (at least 3 characters).', 'error')
      return
    }
    setIsRejecting(true)
    try {
      await cancelAdminOrder(rejectingOrder.id, trimmed)
      showToast(`Order #${rejectingOrder.orderNumber} cancelled.`, 'success')
      setRejectingOrder(null)
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Could not cancel order.'), 'error')
    } finally {
      setIsRejecting(false)
    }
  }

  async function handleSingleDelete() {
    if (!deletingOrder) return
    setIsDeleting(true)
    try {
      await deleteAdminOrder(deletingOrder.id)
      showToast(`Order #${deletingOrder.orderNumber} deleted permanently.`, 'success')
      setSelectedOrderIds(selectedOrderIds.filter((id) => id !== deletingOrder.id))
      setDeletingOrder(null)
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete order.'), 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  async function handleBulkDelete() {
    if (selectedOrderIds.length === 0) return
    setIsDeletingBulk(true)
    try {
      await bulkDeleteAdminOrders(selectedOrderIds)
      showToast(`Deleted ${selectedOrderIds.length} order(s) permanently.`, 'success')
      setSelectedOrderIds([])
      setIsBulkDeleteModalOpen(false)
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete orders.'), 'error')
    } finally {
      setIsDeletingBulk(false)
    }
  }

  async function handleBulkPurge(e: FormEvent) {
    e.preventDefault()
    setIsPurging(true)
    try {
      const result = await purgeOldAdminOrders({
        days: purgeDays,
        scope: purgeScope,
      })
      showToast(
        `Purged ${result.deletedOrdersCount} order(s) and freed ${result.freedPhotosCount} image(s)!`,
        'success',
      )
      setIsPurgeModalOpen(false)
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to purge old orders.'), 'error')
    } finally {
      setIsPurging(false)
    }
  }

  function openPurgeModal() {
    setPurgeAnchorMs(Date.now())
    setIsPurgeModalOpen(true)
  }

  return (
    <div className="space-y-5">
      {/* Clean Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[28px]">
            Orders
          </h1>
          <p className="mt-0.5 text-sm text-text-muted">
            Review incoming medicine requests, approve bills, and track fulfillment.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Search order ID or customer..."
              className="h-10 w-full rounded-xl border border-border bg-surface pl-9 pr-3 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <ViewModeToggle value={viewMode} onChange={setViewMode} />

          <button
            type="button"
            onClick={openPurgeModal}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-text-secondary transition-colors hover:border-danger/40 hover:bg-danger-subtle hover:text-danger-text"
          >
            <Trash2 className="size-3.5" aria-hidden="true" />
            <span>Purge Old Orders</span>
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {STATUS_FILTERS.map((opt) => {
          const isActive = status === opt.value
          return (
            <button
              key={opt.value || 'all'}
              type="button"
              onClick={() => {
                setStatus(opt.value)
                setPage(1)
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                isActive
                  ? 'bg-primary-dark text-white shadow-card'
                  : 'border border-border bg-surface text-text-secondary hover:border-border-strong hover:text-text'
              }`}
            >
              {opt.label}
            </button>
          )
        })}
      </div>

      {/* Floating Bulk Selection Bar */}
      {selectedOrderIds.length > 0 && (
        <div className="animate-auth-fade-up flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-light bg-primary-subtle px-4 py-2.5">
          <p className="text-xs font-semibold text-primary-dark tabular-nums">
            {selectedOrderIds.length} order(s) selected
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedOrderIds([])}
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
      {isLoading ? (
        <LoadingState label="Loading orders..." />
      ) : error ? (
        <ErrorState message={getErrorMessage(error)} onRetry={reload} />
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 shadow-card">
          <EmptyState
            icon={ClipboardList}
            title="No orders found"
            message="No medicine requests match your current search or status filter."
          />
        </div>
      ) : (
        <>
          {/* Desktop Floating-Row Sortable Table */}
          <div className={viewMode === 'list' ? 'hidden lg:block' : 'hidden'}>
            <div className="overflow-visible">
              {/* Header Row */}
              <div className="grid grid-cols-[36px_1.15fr_1.35fr_1.2fr_1.3fr_0.9fr_1fr_52px] items-center gap-3 px-5 py-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all orders on this page"
                    className="size-4 cursor-pointer rounded border-border-strong text-primary-dark focus:ring-primary"
                  />
                </div>
                <SortableHeader
                  label="Order ID"
                  direction={getSortDirection('order_asc', 'order_desc')}
                  onClick={() => toggleSort('order_asc', 'order_desc')}
                />
                <SortableHeader
                  label="Date"
                  direction={getSortDirection('oldest', 'newest')}
                  onClick={() => toggleSort('oldest', 'newest')}
                />
                <SortableHeader
                  label="Customer Name"
                  direction={getSortDirection('customer_asc', 'customer_desc')}
                  onClick={() => toggleSort('customer_asc', 'customer_desc')}
                />
                <SortableHeader
                  label="Location"
                  direction={getSortDirection('location_asc', 'location_desc')}
                  onClick={() => toggleSort('location_asc', 'location_desc')}
                />
                <SortableHeader
                  label="Amount"
                  direction={getSortDirection('amount_asc', 'amount_desc')}
                  onClick={() => toggleSort('amount_asc', 'amount_desc')}
                />
                <SortableHeader
                  label="Status Order"
                  direction={getSortDirection('status_asc', 'status_desc')}
                  onClick={() => toggleSort('status_asc', 'status_desc')}
                />
                <span className="sr-only">Actions</span>
              </div>

              {/* Floating Rows */}
              <div className="space-y-1.5">
                {orders.map((order) => {
                  const pill = getOrderStatusPill(order.status)
                  const isSelected = selectedOrderIds.includes(order.id)
                  const isRowElevated = activeMenuOrderId === order.id
                  const canAccept = order.status === 'PENDING_ADMIN_REVIEW'
                  const canReject = CANCELLABLE_STATUSES.has(order.status)

                  return (
                    <div
                      key={order.id}
                      className={`grid grid-cols-[36px_1.15fr_1.35fr_1.2fr_1.3fr_0.9fr_1fr_52px] items-center gap-3 rounded-xl border bg-surface px-5 py-4 transition-all duration-150 ${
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
                          onChange={() => toggleSelectOne(order.id)}
                          aria-label={`Select order ${order.orderNumber}`}
                          className="size-4 cursor-pointer rounded border-border-strong text-primary-dark focus:ring-primary"
                        />
                      </div>

                      <Link
                        to={`/admin/orders/${order.id}`}
                        className="truncate font-heading text-[13px] font-semibold text-text tabular-nums transition-colors hover:text-primary"
                      >
                        #{order.orderNumber}
                      </Link>

                      <span className="truncate text-[13px] text-text-secondary tabular-nums">
                        {formatDateTime(order.createdAt)}
                      </span>

                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium text-text">
                          {order.customer?.fullName || 'Customer'}
                        </p>
                      </div>

                      <span className="truncate text-[13px] text-text-secondary">
                        {order.location || '—'}
                      </span>

                      <span className="truncate text-[13px] font-semibold text-text tabular-nums">
                        {order.grandTotalPaise != null ? formatPaise(order.grandTotalPaise) : 'Pending'}
                      </span>

                      <div>
                        <span
                          className={`inline-flex items-center justify-center rounded-md px-3 py-1.5 font-heading text-[11px] font-bold tracking-wider uppercase ${pill.classes}`}
                        >
                          {pill.label}
                        </span>
                      </div>

                      <OrderRowMenu
                        orderNumber={order.orderNumber}
                        canAccept={canAccept}
                        canReject={canReject}
                        isBusy={busyOrderId === order.id}
                        onOpenChange={(open) => setActiveMenuOrderId(open ? order.id : null)}
                        onAccept={() => handleAcceptOrder(order)}
                        onReject={() => {
                          setRejectReason('Unable to fulfill this request right now.')
                          setRejectingOrder(order)
                        }}
                        onView={() => navigate(`/admin/orders/${order.id}`)}
                        onDelete={() => setDeletingOrder(order)}
                      />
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
            {orders.map((order) => {
              const pill = getOrderStatusPill(order.status)
              const canAccept = order.status === 'PENDING_ADMIN_REVIEW'
              const canReject = CANCELLABLE_STATUSES.has(order.status)
              const isSelected = selectedOrderIds.includes(order.id)

              return (
                <div
                  key={order.id}
                  className={`rounded-2xl border bg-surface p-4 shadow-card transition-colors ${
                    isSelected ? 'border-primary/50 bg-primary-subtle/20' : 'border-border'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOne(order.id)}
                        aria-label={`Select order ${order.orderNumber}`}
                        className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-border-strong text-primary-dark"
                      />
                      <div className="min-w-0">
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="block truncate font-heading text-sm font-bold text-text tabular-nums hover:text-primary"
                        >
                          #{order.orderNumber}
                        </Link>
                        <p className="mt-0.5 truncate text-xs text-text-muted tabular-nums">
                          {formatDateTime(order.createdAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`inline-flex items-center rounded-md px-2.5 py-1 font-heading text-[10px] font-bold tracking-wider uppercase ${pill.classes}`}
                      >
                        {pill.label}
                      </span>
                      <OrderRowMenu
                        orderNumber={order.orderNumber}
                        canAccept={canAccept}
                        canReject={canReject}
                        isBusy={busyOrderId === order.id}
                        onAccept={() => handleAcceptOrder(order)}
                        onReject={() => {
                          setRejectReason('Unable to fulfill this request right now.')
                          setRejectingOrder(order)
                        }}
                        onView={() => navigate(`/admin/orders/${order.id}`)}
                        onDelete={() => setDeletingOrder(order)}
                      />
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
                    <div>
                      <p className="text-[11px] text-text-muted">Customer</p>
                      <p className="truncate font-semibold text-text">{order.customer?.fullName || 'Customer'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-text-muted">Amount</p>
                      <p className="font-semibold text-text tabular-nums">
                        {order.grandTotalPaise != null ? formatPaise(order.grandTotalPaise) : 'Pending Bill'}
                      </p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-[11px] text-text-muted">Location</p>
                      <p className="truncate text-text-secondary">{order.location || '—'}</p>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Bottom Numbered Pagination */}
          <NumberedPagination
            page={meta?.page ?? page}
            totalPages={meta?.totalPages ?? 1}
            totalItems={meta?.totalItems ?? orders.length}
            visibleCount={orders.length}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Reject / Cancel Order Modal */}
      <Modal
        isOpen={Boolean(rejectingOrder)}
        onClose={() => setRejectingOrder(null)}
        title="Reject / Cancel Order"
      >
        {rejectingOrder && (
          <form onSubmit={handleConfirmReject} className="space-y-4">
            <p className="text-xs text-text-secondary">
              Cancel order <strong className="text-text">#{rejectingOrder.orderNumber}</strong> for{' '}
              <strong className="text-text">{rejectingOrder.customer?.fullName || 'Customer'}</strong>. The customer will be notified.
            </p>
            <div>
              <label htmlFor="reject-reason" className="mb-1.5 block text-xs font-semibold text-text">
                Reason for cancellation
              </label>
              <textarea
                id="reject-reason"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                required
                className="w-full rounded-xl border border-border bg-surface p-3 text-sm text-text focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
              <SecondaryButton type="button" onClick={() => setRejectingOrder(null)}>
                Keep Order
              </SecondaryButton>
              <DangerButton type="submit" isLoading={isRejecting}>
                Reject Order
              </DangerButton>
            </div>
          </form>
        )}
      </Modal>

      {/* Single Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingOrder)}
        onClose={() => setDeletingOrder(null)}
        title="Delete Order Permanently"
      >
        {deletingOrder && (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger-subtle p-3 text-xs text-danger-text">
              <AlertTriangle className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="font-semibold">This action cannot be undone.</p>
                <p className="mt-0.5">
                  Deleting order <strong>#{deletingOrder.orderNumber}</strong> will permanently remove it from MongoDB, including all prescription images, delivery logs, and bills.
                </p>
              </div>
            </div>
            <p className="text-xs text-text-secondary">
              Customer: <strong>{deletingOrder.customer?.fullName || 'Customer'}</strong> • Status:{' '}
              <span className="font-semibold text-text">{deletingOrder.status}</span>
            </p>
            <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
              <SecondaryButton onClick={() => setDeletingOrder(null)}>Cancel</SecondaryButton>
              <DangerButton onClick={handleSingleDelete} isLoading={isDeleting} icon={Trash2}>
                Delete Permanently
              </DangerButton>
            </div>
          </div>
        )}
      </Modal>

      {/* Bulk Delete Selected Orders Modal */}
      <Modal
        isOpen={isBulkDeleteModalOpen}
        onClose={() => setIsBulkDeleteModalOpen(false)}
        title="Delete Selected Orders"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger-subtle p-3 text-xs text-danger-text">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Delete {selectedOrderIds.length} selected order(s) permanently?
              </p>
              <p className="mt-0.5">
                This permanently removes the orders, prescription photos, invoices, and delivery histories from MongoDB Atlas.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
            <SecondaryButton onClick={() => setIsBulkDeleteModalOpen(false)}>Cancel</SecondaryButton>
            <DangerButton onClick={handleBulkDelete} isLoading={isDeletingBulk} icon={Trash2}>
              Yes, Delete {selectedOrderIds.length} Orders
            </DangerButton>
          </div>
        </div>
      </Modal>

      {/* Bulk Purge Old Orders Modal */}
      <Modal
        isOpen={isPurgeModalOpen}
        onClose={() => setIsPurgeModalOpen(false)}
        title="Clean Up Old Orders (Free Database Storage)"
      >
        <form onSubmit={handleBulkPurge} className="space-y-4">
          <p className="text-xs text-text-secondary">
            Permanently delete old orders and their stored prescription images from MongoDB to keep your database fast.
          </p>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text">
              Delete Orders Older Than:
            </label>
            <div className="space-y-1.5">
              {PURGE_DAYS_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-2.5 text-xs transition ${
                    purgeDays === opt.value
                      ? 'border-primary bg-primary-subtle font-semibold text-primary-dark'
                      : 'border-border bg-surface text-text hover:border-primary/40'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="purgeDays"
                      value={opt.value}
                      checked={purgeDays === opt.value}
                      onChange={() => setPurgeDays(opt.value)}
                      className="text-primary-dark"
                    />
                    <span>{opt.label}</span>
                  </div>
                  {purgeAnchorMs > 0 && (
                    <span className="text-[11px] text-text-secondary tabular-nums">
                      Before {new Date(purgeAnchorMs - opt.value * 24 * 60 * 60 * 1000).toLocaleDateString()}
                    </span>
                  )}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-text">
              Which Orders to Delete:
            </label>
            <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 ${
                  purgeScope === 'COMPLETED'
                    ? 'border-primary bg-primary-subtle font-semibold text-primary-dark'
                    : 'border-border bg-surface text-text'
                }`}
              >
                <input
                  type="radio"
                  name="purgeScope"
                  value="COMPLETED"
                  checked={purgeScope === 'COMPLETED'}
                  onChange={() => setPurgeScope('COMPLETED')}
                  className="text-primary-dark"
                />
                Completed &amp; Cancelled only (Safe)
              </label>

              <label
                className={`flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 ${
                  purgeScope === 'ALL'
                    ? 'border-danger bg-danger-subtle font-semibold text-danger-text'
                    : 'border-border bg-surface text-text'
                }`}
              >
                <input
                  type="radio"
                  name="purgeScope"
                  value="ALL"
                  checked={purgeScope === 'ALL'}
                  onChange={() => setPurgeScope('ALL')}
                  className="text-primary-dark"
                />
                All orders older than selected
              </label>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-warning/30 bg-warning-subtle/60 p-3 text-xs text-text">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
            <p className="text-[11px] text-text-secondary">
              All selected orders, invoices, delivery records, and uploaded prescription images in MongoDB GridFS will be deleted permanently.
            </p>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-border pt-3">
            <SecondaryButton type="button" onClick={() => setIsPurgeModalOpen(false)}>
              Cancel
            </SecondaryButton>
            <DangerButton type="submit" isLoading={isPurging} icon={Trash2}>
              Clean Up Database
            </DangerButton>
          </div>
        </form>
      </Modal>
    </div>
  )
}
