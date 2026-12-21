import {
  ArrowUpRight,
  BellRing,
  Bike,
  CircleCheck,
  ClipboardList,
  Clock,
  IndianRupee,
  PackageOpen,
  Plus,
  Receipt,
  Truck,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { OutlineButton, PrimaryButton } from '../../components/ui/Button'
import { DashboardCard } from '../../components/ui/DashboardCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { FulfillmentGauge } from '../../components/ui/FulfillmentGauge'
import { LoadingState } from '../../components/ui/LoadingState'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatCard } from '../../components/ui/StatCard'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { WeeklyBarChart } from '../../components/ui/WeeklyBarChart'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useToast } from '../../hooks/useToast'
import { runAdminRefillCheck } from '../../services/admin.service'
import { fetchAdminSummary } from '../../services/dashboard.service'
import { getErrorMessage } from '../../utils/apiError'
import { formatPaise, initialsOf } from '../../utils/format'
import { ORDER_STATUS_DISPLAY } from '../../utils/statusLabels'

export default function AdminDashboardPage() {
  const showToast = useToast()
  const { data: summary, error, isLoading, reload } = useAsyncData(fetchAdminSummary, [])
  const [isCheckingRefills, setIsCheckingRefills] = useState(false)

  async function handleRunRefillCheck() {
    setIsCheckingRefills(true)
    try {
      const res = await runAdminRefillCheck()
      const ruleLabel = res.reminderMinutes ? `${res.reminderMinutes}-minute rule` : `${res.reminderDays}-day rule`
      showToast(
        res.sentCount > 0
          ? `Sent ${res.sentCount} refill reminder(s) (${res.emailedCount} emailed, ${res.whatsappCount} WhatsApp).`
          : `Checked all customers (${ruleLabel}) — no overdue refills due.`,
        'success',
      )
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to run refill check.'), 'error')
    } finally {
      setIsCheckingRefills(false)
    }
  }

  const fulfillmentPercent =
    summary && summary.totalOrders > 0 ? Math.round((summary.deliveredOrders / summary.totalOrders) * 100) : 0

  const refillIntervalLabel = summary?.refillReminderMinutes
    ? `${summary.refillReminderMinutes}-Minute Refill Reminders`
    : `${summary?.refillReminderDays ?? 25}-Day Refill Reminders`

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Live overview of your pharmacy orders and deliveries."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/admin/orders"
              className="inline-flex min-h-12 md:min-h-10 items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 font-heading text-[15px] md:text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-primary-dark active:scale-[0.98]"
            >
              <Plus className="size-4" aria-hidden="true" />
              Order Requests
            </Link>
            <OutlineButton
              icon={BellRing}
              isLoading={isCheckingRefills}
              onClick={handleRunRefillCheck}
              className="rounded-full"
            >
              {isCheckingRefills ? 'Checking...' : 'Run Refill Check'}
            </OutlineButton>
          </div>
        }
      />

      {error ? (
        <DashboardCard>
          <ErrorState message={getErrorMessage(error)} onRetry={reload} />
        </DashboardCard>
      ) : isLoading || !summary ? (
        <LoadingState label="Loading dashboard..." />
      ) : (
        <div className="space-y-5">
          {/* Row 1: 4 Bento KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              variant="hero"
              icon={ClipboardList}
              label="Total Orders"
              value={summary.totalOrders}
              hint={`${summary.newRequests} new • ${summary.totalCustomers} customers`}
            />
            <StatCard
              icon={CircleCheck}
              label="Delivered Orders"
              value={summary.deliveredOrders}
              tone="success"
              hint={summary.failedDeliveries > 0 ? `${summary.failedDeliveries} failed` : 'On track'}
            />
            <StatCard
              icon={Receipt}
              label="Pending Bills"
              value={summary.awaitingApproval}
              tone="warning"
              hint={`${summary.pendingPayments} unpaid`}
            />
            <StatCard
              icon={Bike}
              label="Active Riders"
              value={summary.activeRiders}
              tone="info"
              hint={`${summary.availableRiders ?? summary.activeRiders} available now`}
            />
          </div>

          {/* Row 2: Order Analytics • Refill Reminders • Recent Activity */}
          <div className="grid gap-4 lg:grid-cols-12">
            <DashboardCard
              title="Order Analytics"
              description="Last 7 days order volume"
              className="lg:col-span-5"
            >
              <WeeklyBarChart data={summary.weeklyOrderVolume ?? []} />
            </DashboardCard>

            <DashboardCard
              title={refillIntervalLabel}
              className="flex flex-col justify-between lg:col-span-4"
              action={
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    (summary.refillDueCount ?? 0) > 0
                      ? 'bg-warning-subtle text-warning'
                      : 'bg-primary-subtle text-success'
                  }`}
                >
                  {(summary.refillDueCount ?? 0) > 0 ? 'Due Today' : 'All Clear'}
                </span>
              }
            >
              <div className="space-y-4">
                <div>
                  <p className="font-heading text-2xl font-bold text-text tabular-nums">
                    {summary.refillDueCount ?? 0} {(summary.refillDueCount ?? 0) === 1 ? 'Patient Due' : 'Patients Due'}
                  </p>
                  <p className="mt-0.5 text-xs text-text-muted">
                    Automatic Email + In-App reminders active.
                  </p>
                </div>

                {summary.refillDuePreview && summary.refillDuePreview.length > 0 ? (
                  <ul className="space-y-2 border-t border-border pt-3">
                    {summary.refillDuePreview.map((item) => (
                      <li key={item.orderNumber} className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-medium text-text">{item.customerName}</span>
                        <span className="truncate text-text-muted">{item.medicinesText}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="rounded-control bg-primary-subtle/60 p-3 text-xs text-text-secondary">
                    No overdue refill reminders right now. New delivered orders will trigger automatically.
                  </p>
                )}

                <PrimaryButton
                  icon={BellRing}
                  isLoading={isCheckingRefills}
                  onClick={handleRunRefillCheck}
                  className="w-full rounded-full"
                >
                  {isCheckingRefills ? 'Sending...' : 'Send Reminders'}
                </PrimaryButton>
              </div>
            </DashboardCard>

            <DashboardCard
              title="Recent Activity"
              description="Latest order updates"
              className="lg:col-span-3"
              action={
                <Link
                  to="/admin/orders"
                  className="inline-flex size-8 items-center justify-center rounded-full border border-border text-text-secondary transition-colors hover:bg-primary-subtle hover:text-primary"
                  aria-label="Open all orders"
                >
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </Link>
              }
            >
              {summary.recentOrders && summary.recentOrders.length > 0 ? (
                <ul className="space-y-3">
                  {summary.recentOrders.slice(0, 4).map((order) => {
                    const statusInfo = ORDER_STATUS_DISPLAY[order.status]
                    const displayName = order.customerName || order.orderNumber
                    return (
                      <li key={order.id}>
                        <Link
                          to={`/admin/orders/${order.id}`}
                          className="flex items-center justify-between gap-2.5 rounded-control p-1.5 -mx-1.5 transition-colors hover:bg-primary-subtle/45"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-subtle font-heading text-xs font-bold text-primary">
                              {initialsOf(displayName)}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-text">{displayName}</p>
                              <p className="truncate text-[11px] text-text-muted tabular-nums">{order.orderNumber}</p>
                            </div>
                          </div>
                          <StatusBadge tone={statusInfo?.tone ?? 'neutral'}>
                            {statusInfo?.label?.split(' ')[0] ?? 'View'}
                          </StatusBadge>
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <EmptyState
                  icon={PackageOpen}
                  title="No orders yet"
                  message="Recent customer orders appear here."
                />
              )}
            </DashboardCard>
          </div>

          {/* Row 3: Delivery Fulfillment Gauge • Today's Revenue & Live Dispatch */}
          <div className="grid gap-4 lg:grid-cols-12">
            <DashboardCard
              title="Delivery Fulfillment"
              description="Completed vs total pharmacy orders"
              className="lg:col-span-6"
            >
              <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-subtle px-3 py-1 text-xs font-medium text-text tabular-nums">
                      <Truck className="size-3.5 text-primary-dark" aria-hidden="true" />
                      Assigned: {summary.assignedDeliveries}
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-text-secondary tabular-nums">
                      <Clock className="size-3.5 text-primary-medium" aria-hidden="true" />
                      In Transit: {summary.outForDelivery ?? 0}
                    </span>
                  </div>
                  <p className="max-w-xs text-xs leading-relaxed text-text-muted">
                    Track revenue, rider completion rates, and customer refill trends across dates.
                  </p>
                  <Link
                    to="/admin/reports"
                    className="inline-flex min-h-10 items-center justify-center rounded-full border border-primary-dark/40 bg-surface px-4 py-2 font-heading text-xs font-semibold text-primary transition-colors hover:bg-primary-subtle"
                  >
                    View Full Report
                  </Link>
                </div>

                <FulfillmentGauge percentage={fulfillmentPercent} label="Completed Rate" />
              </div>
            </DashboardCard>

            <section className="relative flex flex-col justify-between overflow-hidden rounded-card bg-gradient-to-br from-primary via-primary-dark to-primary-medium p-6 text-white shadow-card lg:col-span-6">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-12 size-56 rounded-full bg-white/10 blur-3xl"
              />
              <div className="relative z-10 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 font-heading text-sm font-semibold text-white/90">
                  <IndianRupee className="size-4" aria-hidden="true" />
                  Today&apos;s Revenue
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-primary-subtle">
                  <span className="relative flex size-2">
                    <span className="animate-auth-pulse-ring absolute inline-flex h-full w-full rounded-full bg-primary-subtle" />
                    <span className="relative inline-flex size-2 rounded-full bg-primary-subtle" />
                  </span>
                  Live Dispatch
                </span>
              </div>

              <div className="relative z-10 mt-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="font-heading text-4xl leading-none font-bold text-white tabular-nums">
                    {formatPaise(summary.todayRevenuePaise)}
                  </p>
                  <p className="mt-2.5 text-xs text-primary-subtle/90 tabular-nums">
                    {summary.outForDelivery ?? 0} in transit • {summary.assignedDeliveries} assigned
                    {summary.cashSettlementPendingPaise
                      ? ` • ${formatPaise(summary.cashSettlementPendingPaise)} cash pending`
                      : ''}
                  </p>
                </div>

                {/* Calm sage sparkline */}
                <svg viewBox="0 0 140 44" className="h-11 w-32 text-primary-subtle/80" fill="none" aria-hidden="true">
                  <path
                    d="M4 36 C24 34, 30 22, 48 24 C66 26, 74 14, 94 18 C112 22, 120 8, 136 6"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </section>
          </div>
        </div>
      )}
    </>
  )
}
