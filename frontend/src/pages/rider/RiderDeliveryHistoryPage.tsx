import {
  ArrowRight,
  Banknote,
  CheckCircle2,
  History,
  MapPin,
  QrCode,
  Search,
} from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { LoadingState } from '../../components/ui/LoadingState'
import { NumberedPagination, SortableHeader } from '../../components/ui/NumberedPagination'
import { ViewModeToggle } from '../../components/ui/ViewModeToggle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useViewMode } from '../../hooks/useViewMode'
import { fetchMyDeliveries } from '../../services/rider.service'
import { getErrorMessage } from '../../utils/apiError'
import { formatDateTime, formatPaise } from '../../utils/format'

type FilterKey = 'all' | 'DELIVERED' | 'DELIVERY_FAILED' | 'CASH' | 'UPI'

const FILTER_TABS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'DELIVERED', label: 'Delivered' },
  { key: 'DELIVERY_FAILED', label: 'Failed' },
  { key: 'CASH', label: 'Cash' },
  { key: 'UPI', label: 'Online UPI' },
]

const STATUS_PILLS: Record<string, { label: string; classes: string }> = {
  DELIVERED: { label: 'DELIVERED', classes: 'bg-primary-subtle text-success' },
  DELIVERY_FAILED: { label: 'FAILED', classes: 'bg-danger-subtle text-danger-text' },
  REASSIGNED: { label: 'REASSIGNED', classes: 'bg-surface-muted text-text-muted' },
}

const PAGE_SIZE = 10

type SortKey =
  | 'order_asc'
  | 'order_desc'
  | 'customer_asc'
  | 'customer_desc'
  | 'date_asc'
  | 'date_desc'
  | 'amount_asc'
  | 'amount_desc'
  | 'status_asc'
  | 'status_desc'

export default function RiderDeliveryHistoryPage() {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<FilterKey>('all')
  const [sortBy, setSortBy] = useState<SortKey>('date_desc')
  const [viewMode, setViewMode] = useViewMode('ck-view:rider-history')
  const [page, setPage] = useState(1)

  const { data, error, isLoading, reload } = useAsyncData(
    () => fetchMyDeliveries({ scope: 'history', page: 1, pageSize: 100 }),
    [],
  )

  const allDeliveries = useMemo(() => data?.data ?? [], [data?.data])

  const summary = useMemo(() => {
    const delivered = allDeliveries.filter((d) => d.status === 'DELIVERED')
    const cashPaise = delivered
      .filter((d) => d.paymentMethod === 'CASH')
      .reduce((sum, d) => sum + (d.amountPaise || 0), 0)
    const upiPaise = delivered
      .filter((d) => d.paymentMethod !== 'CASH')
      .reduce((sum, d) => sum + (d.amountPaise || 0), 0)
    return { completedCount: delivered.length, cashPaise, upiPaise }
  }, [allDeliveries])

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase()
    const filtered = allDeliveries.filter((d) => {
      if (filter === 'DELIVERED' && d.status !== 'DELIVERED') return false
      if (filter === 'DELIVERY_FAILED' && d.status !== 'DELIVERY_FAILED') return false
      if (filter === 'CASH' && d.paymentMethod !== 'CASH') return false
      if (filter === 'UPI' && d.paymentMethod === 'CASH') return false
      if (!q) return true
      return (
        (d.orderNumber || '').toLowerCase().includes(q) ||
        (d.customer?.fullName || '').toLowerCase().includes(q) ||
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
        case 'date_asc':
          return new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()
        case 'date_desc':
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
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
  }, [allDeliveries, search, filter, sortBy])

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

  return (
    <div className="space-y-5">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[28px]">
            Delivery History
          </h1>
          <p className="mt-0.5 text-sm text-text-muted">
            Review completed orders, payment methods, and full delivery details.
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
        </div>
      </div>

      {/* 3-Card Summary Strip */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex items-center justify-between rounded-2xl bg-primary-dark px-5 py-4 text-white shadow-card">
          <div>
            <p className="text-[11px] font-medium tracking-wide text-primary-light uppercase">
              Completed Orders
            </p>
            <p className="mt-1 font-heading text-2xl font-bold tabular-nums">
              {summary.completedCount}
            </p>
          </div>
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/10 text-primary-subtle">
            <CheckCircle2 className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-5 py-4 shadow-card">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-text-muted uppercase">
              Cash Collected
            </p>
            <p className="mt-1 font-heading text-2xl font-bold text-text tabular-nums">
              {formatPaise(summary.cashPaise)}
            </p>
          </div>
          <span className="flex size-10 items-center justify-center rounded-xl bg-warning-subtle text-warning">
            <Banknote className="size-5" aria-hidden="true" />
          </span>
        </div>

        <div className="flex items-center justify-between rounded-2xl border border-border bg-surface px-5 py-4 shadow-card">
          <div>
            <p className="text-[11px] font-semibold tracking-wide text-text-muted uppercase">
              Online / UPI
            </p>
            <p className="mt-1 font-heading text-2xl font-bold text-text tabular-nums">
              {formatPaise(summary.upiPaise)}
            </p>
          </div>
          <span className="flex size-10 items-center justify-center rounded-xl bg-primary-subtle text-success">
            <QrCode className="size-5" aria-hidden="true" />
          </span>
        </div>
      </div>

      {/* Inline Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter delivery history">
        {FILTER_TABS.map((tab) => {
          const isActive = filter === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setFilter(tab.key)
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
        <LoadingState label="Loading delivery history..." />
      ) : visibleDeliveries.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 shadow-card">
          <EmptyState
            icon={History}
            title={search || filter !== 'all' ? 'No deliveries match this filter' : 'No Past Deliveries'}
            message={
              search || filter !== 'all'
                ? 'Try clearing your search or switching back to All.'
                : 'Deliveries you complete or finalize will appear here in your history.'
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop Floating-Row Sortable Table */}
          <div className={viewMode === 'list' ? 'hidden lg:block' : 'hidden'}>
            <div className="grid grid-cols-[1.1fr_1.1fr_1.2fr_0.7fr_1.2fr_0.8fr_0.9fr_auto] items-center gap-3 px-5 py-3">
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
              <span className="font-heading text-xs font-semibold tracking-wide text-text">
                Location
              </span>
              <span className="font-heading text-xs font-semibold tracking-wide text-text">
                Payment
              </span>
              <SortableHeader
                label="Completed"
                direction={getSortDirection('date_asc', 'date_desc')}
                onClick={() => toggleSort('date_asc', 'date_desc')}
              />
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
                const isCash = del.paymentMethod === 'CASH'
                const shortLocation = del.address
                  ? `${del.address.area}, ${del.address.city} - ${del.address.pincode}`
                  : '—'

                return (
                  <div
                    key={del.id}
                    className="grid grid-cols-[1.1fr_1.1fr_1.2fr_0.7fr_1.2fr_0.8fr_0.9fr_auto] items-center gap-3 rounded-xl border border-border/70 bg-surface px-5 py-4 shadow-[0_1px_2px_rgba(15,42,29,0.03)] transition-all duration-150 hover:border-border-strong hover:shadow-card-hover"
                  >
                    <Link
                      to={`/rider/deliveries/${del.id}`}
                      className="truncate font-heading text-[13px] font-semibold text-text tabular-nums transition-colors hover:text-primary"
                    >
                      #{del.orderNumber || 'ORDER'}
                    </Link>

                    <span className="truncate text-[13px] font-medium text-text">
                      {del.customer?.fullName || 'Customer'}
                    </span>

                    <span className="truncate text-[13px] text-text-secondary">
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

                    <span className="truncate text-[12px] text-text-secondary tabular-nums whitespace-nowrap">
                      {formatDateTime(del.updatedAt)}
                    </span>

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

                    <div className="flex justify-end">
                      <Link
                        to={`/rider/deliveries/${del.id}`}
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
            {visibleDeliveries.map((del) => {
              const pill = STATUS_PILLS[del.status] ?? {
                label: del.status.replaceAll('_', ' '),
                classes: 'bg-surface-muted text-text-secondary',
              }
              const isCash = del.paymentMethod === 'CASH'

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
                          {isCash ? 'CASH ON DELIVERY' : 'ONLINE UPI'}
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-[10px] font-medium text-text-muted uppercase">Order Value</p>
                      <p className="font-heading text-base font-bold text-primary-dark tabular-nums">
                        {del.amountPaise != null ? formatPaise(del.amountPaise) : '—'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 space-y-1 border-t border-border pt-3 text-xs">
                    {del.customer && (
                      <p className="font-semibold text-text">
                        Customer: <span className="font-medium text-text-secondary">{del.customer.fullName}</span>
                      </p>
                    )}
                    {del.address && (
                      <p className="inline-flex items-start gap-1 text-text-secondary">
                        <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                        <span>
                          {del.address.area}, {del.address.city} - {del.address.pincode}
                        </span>
                      </p>
                    )}
                    <p className="text-[11px] text-text-muted tabular-nums">
                      Completed: {formatDateTime(del.updatedAt)}
                    </p>
                  </div>

                  <div className="mt-3 pt-1">
                    <Link
                      to={`/rider/deliveries/${del.id}`}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-[10px] border border-border-strong bg-surface font-heading text-xs font-semibold text-text transition-colors hover:bg-surface-muted"
                    >
                      <span>View Order Details</span>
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
