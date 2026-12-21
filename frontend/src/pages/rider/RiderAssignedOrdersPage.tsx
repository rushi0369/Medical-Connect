import {
  ArrowRight,
  Banknote,
  Bike,
  ExternalLink,
  MapPin,
  Phone,
  RefreshCw,
  Search,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { LoadingState } from '../../components/ui/LoadingState'
import { NumberedPagination, SortableHeader } from '../../components/ui/NumberedPagination'
import { ViewModeToggle } from '../../components/ui/ViewModeToggle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useViewMode } from '../../hooks/useViewMode'
import { fetchMyDeliveries } from '../../services/rider.service'
import { getErrorMessage } from '../../utils/apiError'
import { formatPaise } from '../../utils/format'
import { RiderDeliveryRowMenu } from './RiderDeliveryRowMenu'

const STATUS_FILTERS = [
  { value: '', label: 'All' },
  { value: 'RIDER_ASSIGNED', label: 'Ready to Start' },
  { value: 'OUT_FOR_DELIVERY', label: 'Out for Delivery' },
  { value: 'REACHED_CUSTOMER', label: 'Reached' },
]

const STATUS_PILLS: Record<string, { label: string; classes: string }> = {
  RIDER_ASSIGNED: { label: 'ASSIGNED', classes: 'bg-warning-subtle text-warning' },
  OUT_FOR_DELIVERY: { label: 'IN TRANSIT', classes: 'bg-info-subtle text-info' },
  REACHED_CUSTOMER: { label: 'REACHED', classes: 'bg-info-subtle text-info' },
  DELIVERED: { label: 'DELIVERED', classes: 'bg-primary-subtle text-success' },
  DELIVERY_FAILED: { label: 'FAILED', classes: 'bg-danger-subtle text-danger-text' },
}

const PAGE_SIZE = 10

type SortKey =
  | 'order_asc'
  | 'order_desc'
  | 'customer_asc'
  | 'customer_desc'
  | 'location_asc'
  | 'location_desc'
  | 'payment_asc'
  | 'payment_desc'
  | 'amount_asc'
  | 'amount_desc'
  | 'status_asc'
  | 'status_desc'

export default function RiderAssignedOrdersPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortBy, setSortBy] = useState<SortKey>('order_desc')
  const [viewMode, setViewMode] = useViewMode('ck-view:rider-deliveries')
  const [page, setPage] = useState(1)
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)

  const { data, error, isLoading, reload } = useAsyncData(
    () => fetchMyDeliveries({ scope: 'active', page: 1, pageSize: 100 }),
    [],
  )

  const allDeliveries = useMemo(() => data?.data ?? [], [data?.data])

  const summary = useMemo(() => {
    const cashToCollectPaise = allDeliveries
      .filter((d) => d.paymentMethod === 'CASH')
      .reduce((sum, d) => sum + (d.amountPaise || 0), 0)
    const inTransitCount = allDeliveries.filter(
      (d) => d.status === 'OUT_FOR_DELIVERY' || d.status === 'REACHED_CUSTOMER',
    ).length
    return {
      activeStops: allDeliveries.length,
      cashToCollectPaise,
      inTransitCount,
    }
  }, [allDeliveries])

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = allDeliveries.filter((d) => {
      if (statusFilter && d.status !== statusFilter) return false
      if (!q) return true
      return (
        (d.orderNumber || '').toLowerCase().includes(q) ||
        (d.customer?.fullName || '').toLowerCase().includes(q) ||
        (d.customer?.phone || '').toLowerCase().includes(q) ||
        (d.address?.area || '').toLowerCase().includes(q) ||
        (d.address?.city || '').toLowerCase().includes(q)
      )
    })

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'order_asc':
          return (a.orderNumber || '').localeCompare(b.orderNumber || '')
        case 'order_desc':
          return (b.orderNumber || '').localeCompare(a.orderNumber || '')
        case 'customer_asc':
          return (a.customer?.fullName || '').localeCompare(b.customer?.fullName || '')
        case 'customer_desc':
          return (b.customer?.fullName || '').localeCompare(a.customer?.fullName || '')
        case 'location_asc':
          return (a.address?.area || a.address?.city || '').localeCompare(b.address?.area || b.address?.city || '')
        case 'location_desc':
          return (b.address?.area || b.address?.city || '').localeCompare(a.address?.area || a.address?.city || '')
        case 'payment_asc':
          return (a.paymentMethod || '').localeCompare(b.paymentMethod || '')
        case 'payment_desc':
          return (b.paymentMethod || '').localeCompare(a.paymentMethod || '')
        case 'amount_asc':
          return (a.amountPaise ?? -1) - (b.amountPaise ?? -1)
        case 'amount_desc':
          return (b.amountPaise ?? -1) - (a.amountPaise ?? -1)
        case 'status_asc':
          return a.status.localeCompare(b.status)
        case 'status_desc':
          return b.status.localeCompare(a.status)
      }
    })
    return filtered
  }, [allDeliveries, search, statusFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const visibleDeliveries = filteredAndSorted.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  function toggleSort(ascKey: SortKey, descKey: SortKey) {
    setPage(1)
    setSortBy((current) => (current === ascKey ? descKey : ascKey))
  }

  function getSortDirection(ascKey: SortKey, descKey: SortKey): 'asc' | 'desc' | null {
    if (sortBy === ascKey) return 'asc'
    if (sortBy === descKey) return 'desc'
    return null
  }

  function getMapsUrl(del: (typeof allDeliveries)[number]): string | undefined {
    if (!del.address) return undefined
    const q = encodeURIComponent(
      `${del.address.fullAddress}, ${del.address.area}, ${del.address.city} ${del.address.pincode}`,
    )
    return `https://www.google.com/maps/dir/?api=1&destination=${q}`
  }

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[28px]">
            Assigned Deliveries
          </h1>
          <p className="mt-0.5 text-sm text-text-muted">
            Active medicine orders ready for pickup and doorstep drop-off.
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
              placeholder="Search order #, customer, area..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              className="h-10 w-full rounded-xl border border-border bg-surface pl-9 pr-3 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <ViewModeToggle value={viewMode} onChange={setViewMode} />

          <button
            type="button"
            onClick={reload}
            disabled={isLoading}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-4 font-heading text-xs font-semibold text-text transition-colors hover:bg-surface-muted disabled:opacity-60"
          >
            <RefreshCw className={`size-3.5 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Compact 3-Card Shift Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl bg-primary-dark px-5 py-4 text-white shadow-card">
          <div>
            <p className="text-[11px] font-medium tracking-wide text-primary-light uppercase">
              Active Stops
            </p>
            <p className="mt-1 font-heading text-2xl font-bold tabular-nums">
              {summary.activeStops}
            </p>
          </div>
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-primary-subtle">
            <MapPin className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-5 py-4 shadow-card">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-text-muted uppercase">
              Cash to Collect
            </p>
            <p className="mt-1 font-heading text-2xl font-bold text-text tabular-nums">
              {formatPaise(summary.cashToCollectPaise)}
            </p>
          </div>
          <span className="flex size-10 items-center justify-center rounded-xl bg-warning-subtle text-warning">
            <Banknote className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-5 py-4 shadow-card">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-text-muted uppercase">
              In Transit
            </p>
            <p className="mt-1 font-heading text-2xl font-bold text-text tabular-nums">
              {summary.inTransitCount}
            </p>
          </div>
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary-subtle text-success">
            <Bike className="size-5" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Inline Status Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter deliveries">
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
        <LoadingState label="Loading your deliveries..." />
      ) : visibleDeliveries.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 shadow-card">
          <EmptyState
            icon={Bike}
            title={search || statusFilter ? 'No deliveries match this filter' : 'No Active Orders Assigned'}
            message={
              search || statusFilter
                ? 'Try clearing your search or switching back to All.'
                : 'You are all caught up! New delivery tasks assigned by the pharmacy will appear here.'
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop Floating-Row Sortable Table (Admin Panel Style) */}
          <div className={viewMode === 'list' ? 'hidden lg:block' : 'hidden'}>
            <div className="overflow-visible">
              <div className="grid grid-cols-[1.15fr_1.2fr_1.35fr_0.75fr_0.85fr_0.9fr_auto] items-center gap-3 px-5 py-3">
                <SortableHeader
                  label="Order ID"
                  direction={getSortDirection('order_asc', 'order_desc')}
                  onClick={() => toggleSort('order_asc', 'order_desc')}
                />
                <SortableHeader
                  label="Customer"
                  direction={getSortDirection('customer_asc', 'customer_desc')}
                  onClick={() => toggleSort('customer_asc', 'customer_desc')}
                />
                <SortableHeader
                  label="Location"
                  direction={getSortDirection('location_asc', 'location_desc')}
                  onClick={() => toggleSort('location_asc', 'location_desc')}
                />
                <SortableHeader
                  label="Payment"
                  direction={getSortDirection('payment_asc', 'payment_desc')}
                  onClick={() => toggleSort('payment_asc', 'payment_desc')}
                />
                <div className="flex justify-end">
                  <SortableHeader
                    label="Collect"
                    direction={getSortDirection('amount_asc', 'amount_desc')}
                    onClick={() => toggleSort('amount_asc', 'amount_desc')}
                  />
                </div>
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
                {visibleDeliveries.map((del) => {
                  const pill = STATUS_PILLS[del.status] ?? {
                    label: del.status.replaceAll('_', ' '),
                    classes: 'bg-surface-muted text-text-secondary',
                  }
                  const isElevated = activeMenuId === del.id
                  const isCash = del.paymentMethod === 'CASH'
                  const mapsUrl = getMapsUrl(del)
                  const shortLocation = del.address
                    ? [del.address.area, del.address.city].filter(Boolean).join(', ') +
                      (del.address.pincode ? ` - ${del.address.pincode}` : '')
                    : '—'
                  const fullLocation = del.address
                    ? `${del.address.fullAddress}, ${shortLocation}`
                    : undefined

                  return (
                    <div
                      key={del.id}
                      className={`grid grid-cols-[1.15fr_1.2fr_1.35fr_0.75fr_0.85fr_0.9fr_auto] items-center gap-3 rounded-xl border bg-surface px-5 py-4 transition-all duration-150 ${
                        isElevated
                          ? 'relative z-20 border-border-strong shadow-overlay'
                          : 'border-border/70 shadow-[0_1px_2px_rgba(15,42,29,0.03)] hover:z-10 hover:border-border-strong hover:shadow-card-hover'
                      }`}
                    >
                      <Link
                        to={`/rider/deliveries/${del.id}`}
                        className="truncate font-heading text-[13px] font-semibold text-text tabular-nums transition-colors hover:text-primary"
                      >
                        #{del.orderNumber || 'ORDER'}
                      </Link>

                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-semibold text-text">
                          {del.customer?.fullName || 'Customer'}
                        </p>
                        {del.customer?.phone && (
                          <p className="truncate text-[11px] text-text-muted tabular-nums">
                            {del.customer.phone}
                          </p>
                        )}
                      </div>

                      <span title={fullLocation} className="truncate text-[13px] text-text-secondary">
                        {shortLocation}
                      </span>

                      <div>
                        <span
                          className={`inline-flex rounded-md px-2.5 py-1 font-heading text-[10px] font-bold tracking-wider uppercase whitespace-nowrap ${
                            isCash ? 'bg-warning-subtle text-warning' : 'bg-primary-subtle text-success'
                          }`}
                        >
                          {isCash ? 'CASH' : 'UPI'}
                        </span>
                      </div>

                      <span className="text-right font-heading text-[13px] font-bold text-text tabular-nums whitespace-nowrap">
                        {del.amountPaise != null ? formatPaise(del.amountPaise) : '—'}
                      </span>

                      <div>
                        <span
                          className={`inline-flex items-center justify-center rounded-md px-3 py-1.5 font-heading text-[11px] font-bold tracking-wider uppercase whitespace-nowrap ${pill.classes}`}
                        >
                          {pill.label}
                        </span>
                      </div>

                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/rider/deliveries/${del.id}`}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-primary-dark px-3 font-heading text-xs font-semibold text-white transition-colors hover:bg-primary whitespace-nowrap"
                        >
                          <span>Task</span>
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                        <RiderDeliveryRowMenu
                          orderLabel={del.orderNumber || 'ORDER'}
                          phone={del.customer?.phone}
                          mapsUrl={mapsUrl}
                          onOpenChange={(open) => setActiveMenuId(open ? del.id : null)}
                          onOpenTask={() => navigate(`/rider/deliveries/${del.id}`)}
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
            {visibleDeliveries.map((del) => {
              const pill = STATUS_PILLS[del.status] ?? {
                label: del.status.replaceAll('_', ' '),
                classes: 'bg-surface-muted text-text-secondary',
              }
              const isCash = del.paymentMethod === 'CASH'
              const mapsUrl = getMapsUrl(del)

              return (
                <div
                  key={del.id}
                  className="rounded-2xl border border-border bg-surface p-4 shadow-card"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link
                        to={`/rider/deliveries/${del.id}`}
                        className="block truncate font-heading text-sm font-bold text-text tabular-nums hover:text-primary"
                      >
                        #{del.orderNumber || 'ORDER'}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 font-heading text-[10px] font-bold tracking-wider uppercase ${pill.classes}`}
                        >
                          {pill.label}
                        </span>
                        <span
                          className={`inline-flex rounded-md px-2 py-0.5 font-heading text-[10px] font-bold tracking-wider uppercase ${
                            isCash ? 'bg-warning-subtle text-warning' : 'bg-primary-subtle text-success'
                          }`}
                        >
                          {isCash ? 'CASH' : 'UPI'}
                        </span>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span className="font-heading text-base font-bold text-primary-dark tabular-nums">
                        {del.amountPaise != null ? formatPaise(del.amountPaise) : '—'}
                      </span>
                      <RiderDeliveryRowMenu
                        orderLabel={del.orderNumber || 'ORDER'}
                        phone={del.customer?.phone}
                        mapsUrl={mapsUrl}
                        onOpenTask={() => navigate(`/rider/deliveries/${del.id}`)}
                      />
                    </div>
                  </div>

                  <div className="mt-3 space-y-1.5 border-t border-border pt-3 text-xs">
                    {del.customer && (
                      <p className="font-semibold text-text">
                        {del.customer.fullName}{' '}
                        <span className="font-normal text-text-muted tabular-nums">
                          • {del.customer.phone}
                        </span>
                      </p>
                    )}
                    {del.address && (
                      <p className="text-text-secondary">
                        {del.address.fullAddress}, {del.address.area}, {del.address.city} - {del.address.pincode}
                      </p>
                    )}
                    {del.address?.deliveryInstructions && (
                      <p className="rounded-lg bg-primary-subtle/60 px-2.5 py-1.5 text-[11px] text-text-secondary">
                        <span className="font-semibold text-primary-dark">Note:</span>{' '}
                        {del.address.deliveryInstructions}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 pt-1">
                    {del.customer?.phone ? (
                      <a
                        href={`tel:${del.customer.phone}`}
                        className="inline-flex h-10 items-center justify-center gap-1 rounded-[10px] border border-border-strong bg-surface text-xs font-semibold text-text hover:bg-surface-muted"
                      >
                        <Phone className="size-3.5" aria-hidden="true" />
                        <span>Call</span>
                      </a>
                    ) : (
                      <span />
                    )}
                    {mapsUrl ? (
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex h-10 items-center justify-center gap-1 rounded-[10px] border border-border-strong bg-surface text-xs font-semibold text-text hover:bg-surface-muted"
                      >
                        <ExternalLink className="size-3.5" aria-hidden="true" />
                        <span>Maps</span>
                      </a>
                    ) : (
                      <span />
                    )}
                    <Link
                      to={`/rider/deliveries/${del.id}`}
                      className="inline-flex h-10 items-center justify-center gap-1 rounded-[10px] bg-primary-dark font-heading text-xs font-semibold text-white shadow-card hover:bg-primary"
                    >
                      <span>Task</span>
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>

          <NumberedPagination
            page={safePage}
            totalPages={totalPages}
            totalItems={filteredAndSorted.length}
            visibleCount={visibleDeliveries.length}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  )
}
