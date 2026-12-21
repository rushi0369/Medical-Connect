import { ArrowRight, ClipboardList, Plus, RotateCw, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { LoadingState } from '../../components/ui/LoadingState'
import { NumberedPagination, SortableHeader } from '../../components/ui/NumberedPagination'
import { ViewModeToggle } from '../../components/ui/ViewModeToggle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useViewMode } from '../../hooks/useViewMode'
import { fetchCustomerOrders } from '../../services/customer.service'
import type { OrderSummary } from '../../types/order'
import { getErrorMessage } from '../../utils/apiError'
import { formatDateTime, formatPaise } from '../../utils/format'
import { AddOrderItemsModal } from './AddOrderItemsModal'

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'PENDING_ADMIN_REVIEW', label: 'Waiting' },
  { value: 'UNDER_REVIEW', label: 'Reviewing' },
  { value: 'WAITING_FOR_CUSTOMER_APPROVAL', label: 'Approve Bill' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'OUT_FOR_DELIVERY', label: 'In Transit' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

function getOrderStatusPill(status: string): { label: string; classes: string } {
  switch (status) {
    case 'PENDING_ADMIN_REVIEW':
      return { label: 'WAITING', classes: 'bg-warning-subtle text-warning' }
    case 'UNDER_REVIEW':
      return { label: 'REVIEWING', classes: 'bg-warning-subtle text-warning' }
    case 'WAITING_FOR_CUSTOMER_APPROVAL':
      return { label: 'APPROVE BILL', classes: 'bg-warning-subtle text-warning' }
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
      return { label: 'CANCELLED', classes: 'bg-surface-muted text-text-muted' }
    default:
      return { label: status.replaceAll('_', ' '), classes: 'bg-surface-muted text-text-secondary' }
  }
}

type SortKey =
  | 'order_asc'
  | 'order_desc'
  | 'date_asc'
  | 'date_desc'
  | 'items_asc'
  | 'items_desc'
  | 'amount_asc'
  | 'amount_desc'
  | 'status_asc'
  | 'status_desc'

export default function CustomerOrdersPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortBy, setSortBy] = useState<SortKey>('date_desc')
  const [viewMode, setViewMode] = useViewMode('ck-view:customer-orders')
  const [addingToOrder, setAddingToOrder] = useState<OrderSummary | null>(null)

  const { data, error, isLoading, reload } = useAsyncData(
    () =>
      fetchCustomerOrders({
        page,
        pageSize: 10,
        status: statusFilter || undefined,
        search: search.trim() || undefined,
      }),
    [page, statusFilter, search],
  )

  const meta = data?.meta
  const sortedOrders = useMemo(() => {
    const list = [...(data?.data ?? [])]
    list.sort((a, b) => {
      switch (sortBy) {
        case 'order_asc':
          return a.orderNumber.localeCompare(b.orderNumber)
        case 'order_desc':
          return b.orderNumber.localeCompare(a.orderNumber)
        case 'date_asc':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case 'date_desc':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        case 'items_asc':
          return a.itemCount - b.itemCount
        case 'items_desc':
          return b.itemCount - a.itemCount
        case 'amount_asc':
          return (a.grandTotalPaise ?? -1) - (b.grandTotalPaise ?? -1)
        case 'amount_desc':
          return (b.grandTotalPaise ?? -1) - (a.grandTotalPaise ?? -1)
        case 'status_asc':
          return a.status.localeCompare(b.status)
        case 'status_desc':
          return b.status.localeCompare(a.status)
      }
    })
    return list
  }, [data?.data, sortBy])

  function toggleSort(ascKey: SortKey, descKey: SortKey) {
    setSortBy((current) => (current === ascKey ? descKey : ascKey))
  }

  function getSortDirection(ascKey: SortKey, descKey: SortKey): 'asc' | 'desc' | null {
    if (sortBy === ascKey) return 'asc'
    if (sortBy === descKey) return 'desc'
    return null
  }

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[28px]">
            My Orders
          </h1>
          <p className="mt-0.5 text-sm text-text-muted">
            Track your medicine requests, bills, and deliveries.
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
              placeholder="Search order ID..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="h-10 w-full rounded-xl border border-border bg-surface pl-9 pr-3 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <ViewModeToggle value={viewMode} onChange={setViewMode} />

          <Link
            to="/customer/requests/new"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary-dark px-4 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Request Medicines</span>
          </Link>
        </div>
      </div>

      {/* Inline Status Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter orders">
        {STATUS_FILTERS.map((tab) => {
          const isActive = statusFilter === tab.value
          return (
            <button
              key={tab.value || 'all'}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setStatusFilter(tab.value)
                setPage(1)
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

      {/* Main Content */}
      {error ? (
        <ErrorState message={getErrorMessage(error)} onRetry={reload} />
      ) : isLoading ? (
        <LoadingState label="Loading your orders..." />
      ) : sortedOrders.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 shadow-card">
          <EmptyState
            icon={ClipboardList}
            title={search || statusFilter ? 'No orders match your filter' : 'No orders placed yet'}
            message={
              search || statusFilter
                ? 'Try clearing your search or switching back to All.'
                : 'Send a prescription photo or list your medicines to place your first order.'
            }
            action={
              !search && !statusFilter ? (
                <Link
                  to="/customer/requests/new"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary-dark px-4 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Request Medicines</span>
                </Link>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop Floating-Row Sortable Table */}
          <div className={viewMode === 'list' ? 'hidden lg:block' : 'hidden'}>
            <div className="grid grid-cols-[1.15fr_1.3fr_0.75fr_0.9fr_1fr_auto] items-center gap-3 px-5 py-3">
              <SortableHeader
                label="Order ID"
                direction={getSortDirection('order_asc', 'order_desc')}
                onClick={() => toggleSort('order_asc', 'order_desc')}
              />
              <SortableHeader
                label="Date"
                direction={getSortDirection('date_asc', 'date_desc')}
                onClick={() => toggleSort('date_asc', 'date_desc')}
              />
              <SortableHeader
                label="Items"
                direction={getSortDirection('items_asc', 'items_desc')}
                onClick={() => toggleSort('items_asc', 'items_desc')}
              />
              <SortableHeader
                label="Amount"
                direction={getSortDirection('amount_asc', 'amount_desc')}
                onClick={() => toggleSort('amount_asc', 'amount_desc')}
              />
              <SortableHeader
                label="Status"
                direction={getSortDirection('status_asc', 'status_desc')}
                onClick={() => toggleSort('status_asc', 'status_desc')}
              />
              <span className="pr-1 text-right font-heading text-xs font-semibold tracking-wide text-text">
                Action
              </span>
            </div>

            <div className="space-y-1.5">
              {sortedOrders.map((order) => {
                const pill = getOrderStatusPill(order.status)
                const itemLabel =
                  order.itemCount > 0
                    ? `${order.itemCount} item${order.itemCount === 1 ? '' : 's'}`
                    : order.photoCount > 0
                    ? `${order.photoCount} photo${order.photoCount === 1 ? '' : 's'}`
                    : '—'

                return (
                  <div
                    key={order.id}
                    className="grid grid-cols-[1.15fr_1.3fr_0.75fr_0.9fr_1fr_auto] items-center gap-3 rounded-xl border border-border/70 bg-surface px-5 py-4 shadow-[0_1px_2px_rgba(15,42,29,0.03)] transition-all duration-150 hover:border-border-strong hover:shadow-card-hover"
                  >
                    <Link
                      to={`/customer/orders/${order.id}`}
                      className="truncate font-heading text-[13px] font-semibold text-text tabular-nums transition-colors hover:text-primary"
                    >
                      #{order.orderNumber}
                    </Link>

                    <span className="truncate text-[13px] text-text-secondary tabular-nums whitespace-nowrap">
                      {formatDateTime(order.createdAt)}
                    </span>

                    <span className="text-[13px] font-medium text-text-secondary tabular-nums">
                      {itemLabel}
                    </span>

                    <span className="text-[13px] font-semibold text-text tabular-nums">
                      {order.grandTotalPaise != null ? formatPaise(order.grandTotalPaise) : 'Pending'}
                    </span>

                    <div>
                      <span
                        className={`inline-flex items-center justify-center rounded-md px-3 py-1.5 font-heading text-[11px] font-bold tracking-wider uppercase whitespace-nowrap ${pill.classes}`}
                      >
                        {pill.label}
                      </span>
                    </div>

                    <div className="flex items-center justify-end gap-2">
                      {(order.status === 'PENDING_ADMIN_REVIEW' || order.status === 'UNDER_REVIEW') && (
                        <button
                          type="button"
                          onClick={() => setAddingToOrder(order)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-primary-dark/30 bg-surface px-2.5 text-xs font-semibold text-primary-dark transition-colors hover:bg-primary-subtle whitespace-nowrap"
                        >
                          <Plus className="size-3.5" aria-hidden="true" />
                          Add Item
                        </button>
                      )}
                      {(order.status === 'DELIVERED' || order.status === 'CANCELLED') && (
                        <button
                          type="button"
                          onClick={() => navigate(`/customer/requests/new?reorder=${order.id}`)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary-subtle px-2.5 text-xs font-semibold text-primary-dark transition-colors hover:bg-primary-light/50 whitespace-nowrap"
                        >
                          <RotateCw className="size-3" aria-hidden="true" />
                          Reorder
                        </button>
                      )}
                      <Link
                        to={`/customer/orders/${order.id}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-border-strong bg-surface px-3 text-xs font-semibold text-text transition-colors hover:bg-surface-muted whitespace-nowrap"
                      >
                        <span>View</span>
                        <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                )
              })}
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
            {sortedOrders.map((order) => {
              const pill = getOrderStatusPill(order.status)
              const itemLabel =
                order.itemCount > 0
                  ? `${order.itemCount} item${order.itemCount === 1 ? '' : 's'}`
                  : order.photoCount > 0
                  ? `${order.photoCount} photo${order.photoCount === 1 ? '' : 's'}`
                  : '—'

              return (
                <div
                  key={order.id}
                  className="rounded-2xl border border-border bg-surface p-4 shadow-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/customer/orders/${order.id}`}
                        className="block truncate font-heading text-sm font-bold text-text tabular-nums hover:text-primary"
                      >
                        #{order.orderNumber}
                      </Link>
                      <p className="mt-0.5 text-xs text-text-muted tabular-nums">
                        {formatDateTime(order.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-md px-2.5 py-1 font-heading text-[10px] font-bold tracking-wider uppercase whitespace-nowrap ${pill.classes}`}
                    >
                      {pill.label}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
                    <div>
                      <p className="text-[11px] text-text-muted">Items</p>
                      <p className="font-medium text-text-secondary tabular-nums">{itemLabel}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-text-muted">Amount</p>
                      <p className="font-heading font-bold text-text tabular-nums">
                        {order.grandTotalPaise != null ? formatPaise(order.grandTotalPaise) : 'Pending'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center gap-2 pt-1">
                    {(order.status === 'PENDING_ADMIN_REVIEW' || order.status === 'UNDER_REVIEW') && (
                      <button
                        type="button"
                        onClick={() => setAddingToOrder(order)}
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-primary-dark/30 bg-surface text-xs font-semibold text-primary-dark hover:bg-primary-subtle"
                      >
                        <Plus className="size-3.5" aria-hidden="true" />
                        Add Item
                      </button>
                    )}
                    {(order.status === 'DELIVERED' || order.status === 'CANCELLED') && (
                      <button
                        type="button"
                        onClick={() => navigate(`/customer/requests/new?reorder=${order.id}`)}
                        className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-primary-subtle text-xs font-semibold text-primary-dark"
                      >
                        <RotateCw className="size-3.5" aria-hidden="true" />
                        Reorder
                      </button>
                    )}
                    <Link
                      to={`/customer/orders/${order.id}`}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-border-strong bg-surface text-xs font-semibold text-text hover:bg-surface-muted"
                    >
                      <span>View Details</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>

          <NumberedPagination
            page={meta?.page ?? page}
            totalPages={meta?.totalPages ?? 1}
            totalItems={meta?.totalItems ?? sortedOrders.length}
            visibleCount={sortedOrders.length}
            onPageChange={setPage}
          />
        </>
      )}

      <AddOrderItemsModal
        orderId={addingToOrder?.id ?? null}
        orderNumber={addingToOrder?.orderNumber ?? ''}
        onClose={() => setAddingToOrder(null)}
        onAdded={reload}
      />
    </div>
  )
}
