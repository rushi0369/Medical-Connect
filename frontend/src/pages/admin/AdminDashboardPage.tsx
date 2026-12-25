import {
  ArrowUpRight,
  BellRing,
  Bike,
  CircleCheck,
  ClipboardList,
  Download,
  IndianRupee,
  PackageOpen,
  Plus,
  Printer,
  Truck,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { OutlineButton, PrimaryButton } from '../../components/ui/Button'
import { ChartTooltip } from '../../components/ui/ChartTooltip'
import { DashboardCard } from '../../components/ui/DashboardCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { KpiCard } from '../../components/ui/KpiCard'
import { LoadingState } from '../../components/ui/LoadingState'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useToast } from '../../hooks/useToast'
import { runAdminRefillCheck } from '../../services/admin.service'
import { fetchAdminSummary } from '../../services/dashboard.service'
import { getErrorMessage } from '../../utils/apiError'
import { formatDateTime, formatPaise, initialsOf } from '../../utils/format'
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

  function handleExportCsv() {
    if (!summary) return
    const rows = [
      ['Metric', 'Value'],
      ['Total Orders', String(summary.totalOrders)],
      ['Delivered Orders', String(summary.deliveredOrders)],
      ['New Requests', String(summary.newRequests)],
      ['Awaiting Approval', String(summary.awaitingApproval)],
      ['Out for Delivery', String(summary.outForDelivery ?? 0)],
      ['Today Revenue', formatPaise(summary.todayRevenuePaise)],
      ['Active Riders', String(summary.activeRiders)],
      ['Refill Due Count', String(summary.refillDueCount ?? 0)],
    ]
    const csv = rows.map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ck-medical-summary-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    showToast('Dashboard summary CSV exported.', 'success')
  }

  const weeklySeries = (summary?.weeklyOrderVolume ?? []).map((d) => ({
    day: d.day,
    Orders: d.count,
  }))
  const sparkCounts = weeklySeries.map((d) => d.Orders)

  const pendingReview = (summary?.newRequests ?? 0) + (summary?.underReview ?? 0) + (summary?.awaitingApproval ?? 0)
  const inTransit = (summary?.assignedDeliveries ?? 0) + (summary?.outForDelivery ?? 0) + (summary?.confirmedOrders ?? 0)
  const delivered = summary?.deliveredOrders ?? 0
  const otherOrders = Math.max(0, (summary?.totalOrders ?? 0) - delivered - inTransit - pendingReview)

  const statusBreakdown = [
    { name: 'Delivered', value: delivered, color: '#2563EB' },
    { name: 'In Transit', value: inTransit, color: '#10B981' },
    { name: 'Pending / Review', value: pendingReview, color: '#F59E0B' },
    ...(otherOrders > 0 ? [{ name: 'Cancelled / Other', value: otherOrders, color: '#F43F5E' }] : []),
  ].filter((item) => item.value > 0)

  const refillIntervalLabel = summary?.refillReminderMinutes
    ? `${summary.refillReminderMinutes}-Minute Refill Reminders`
    : `${summary?.refillReminderDays ?? 25}-Day Refill Reminders`

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Live overview of CK Medical orders, billing, riders, and refill automation."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/admin/orders"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 font-heading text-xs font-semibold text-white shadow-card transition-all duration-150 hover:bg-primary-dark active:scale-[0.98]"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Order Requests
            </Link>
            <OutlineButton
              icon={BellRing}
              isLoading={isCheckingRefills}
              onClick={handleRunRefillCheck}
              className="min-h-10 px-3.5 text-xs"
            >
              {isCheckingRefills ? 'Checking...' : 'Run Refill Check'}
            </OutlineButton>
            <OutlineButton
              icon={Printer}
              onClick={() => window.print()}
              className="hidden min-h-10 px-3.5 text-xs sm:inline-flex"
            >
              Report
            </OutlineButton>
            <OutlineButton
              icon={Download}
              onClick={handleExportCsv}
              className="hidden min-h-10 px-3.5 text-xs sm:inline-flex"
            >
              CSV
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
          {/* Row 1: 4 Sparkline KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              icon={ClipboardList}
              label="Total Orders"
              value={summary.totalOrders}
              deltaText={`${summary.newRequests} new`}
              deltaTone={summary.newRequests > 0 ? 'warning' : 'positive'}
              hint={`${summary.totalCustomers} registered customers`}
              tone="primary"
              sparkline={sparkCounts}
              to="/admin/orders"
            />
            <KpiCard
              icon={IndianRupee}
              label="Today's Revenue"
              value={formatPaise(summary.todayRevenuePaise)}
              deltaText={`${summary.pendingPayments} unpaid`}
              deltaTone="positive"
              hint={
                (summary.cashSettlementPendingPaise ?? 0) > 0
                  ? `${formatPaise(summary.cashSettlementPendingPaise ?? 0)} cash to settle`
                  : 'All cash settled'
              }
              tone="success"
              to="/admin/payments"
            />
            <KpiCard
              icon={Bike}
              label="Active Riders"
              value={summary.activeRiders}
              deltaText={`${summary.availableRiders ?? summary.activeRiders} online`}
              deltaTone="positive"
              hint={`${summary.outForDelivery ?? 0} out for delivery`}
              tone="info"
              to="/admin/riders"
            />
            <KpiCard
              icon={BellRing}
              label="Refill Due"
              value={summary.refillDueCount ?? 0}
              deltaText={(summary.refillDueCount ?? 0) > 0 ? 'Action needed' : 'All clear'}
              deltaTone={(summary.refillDueCount ?? 0) > 0 ? 'negative' : 'positive'}
              hint={refillIntervalLabel}
              tone={(summary.refillDueCount ?? 0) > 0 ? 'danger' : 'success'}
              to="/admin/customers"
            />
          </div>

          {/* Row 2: 8 + 4 Recharts Trajectory & Donut Breakdown */}
          <div className="grid gap-5 lg:grid-cols-12">
            <DashboardCard
              title="Order Trajectory"
              description="Last 7 days medicine request volume"
              className="lg:col-span-8"
              action={
                <Link
                  to="/admin/reports"
                  className="text-xs font-semibold text-primary hover:text-primary-dark"
                >
                  Full Reports →
                </Link>
              }
            >
              <div className="h-64 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weeklySeries} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="adminOrdersGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--sd-border)" vertical={false} />
                    <XAxis
                      dataKey="day"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--sd-text-muted)', fontSize: 12 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--sd-text-muted)', fontSize: 12 }}
                    />
                    <Tooltip content={<ChartTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="Orders"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      fill="url(#adminOrdersGrad)"
                      activeDot={{ r: 5, fill: '#2563EB', stroke: '#ffffff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </DashboardCard>

            <DashboardCard
              title="Order Status Breakdown"
              description="Current distribution"
              className="lg:col-span-4"
            >
              {statusBreakdown.length > 0 ? (
                <div className="flex flex-col items-center">
                  <div className="relative h-48 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusBreakdown}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={76}
                          paddingAngle={3}
                          cornerRadius={4}
                        >
                          {statusBreakdown.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} stroke="none" />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="font-heading text-2xl font-bold text-text tabular-nums">
                        {summary.totalOrders}
                      </span>
                      <span className="text-[11px] font-medium text-text-muted">Total Orders</span>
                    </div>
                  </div>

                  <div className="mt-2 grid w-full grid-cols-2 gap-x-4 gap-y-2 border-t border-border pt-3 text-xs">
                    {statusBreakdown.map((item) => (
                      <div key={item.name} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 truncate text-text-secondary">
                          <span
                            className="size-2 shrink-0 rounded-full"
                            style={{ backgroundColor: item.color }}
                            aria-hidden="true"
                          />
                          <span className="truncate">{item.name}</span>
                        </span>
                        <span className="font-heading font-bold text-text tabular-nums">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState icon={CircleCheck} title="No orders yet" message="Status chart appears with your first order." />
              )}
            </DashboardCard>
          </div>

          {/* Row 3: Recent Order Requests + Automatic Refill Reminders */}
          <div className="grid gap-5 lg:grid-cols-12">
            <DashboardCard
              title="Recent Order Requests"
              description="Click any order to review prescriptions or assign a rider"
              className="lg:col-span-8"
              action={
                <Link
                  to="/admin/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary-dark"
                >
                  View All
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            >
              {summary.recentOrders && summary.recentOrders.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-[11px] font-semibold text-text-muted uppercase">
                      <tr>
                        <th className="py-2.5 pr-3">Order</th>
                        <th className="py-2.5 px-3">Customer</th>
                        <th className="hidden py-2.5 px-3 sm:table-cell">Updated</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 pl-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/70">
                      {summary.recentOrders.map((order) => {
                        const statusInfo = ORDER_STATUS_DISPLAY[order.status]
                        const displayName = order.customerName || 'Customer'
                        return (
                          <tr key={order.id} className="transition-colors hover:bg-surface-muted/50">
                            <td className="py-3 pr-3 font-heading font-semibold text-text tabular-nums">
                              #{order.orderNumber}
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2">
                                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-subtle font-heading text-[11px] font-bold text-primary">
                                  {initialsOf(displayName)}
                                </span>
                                <span className="truncate font-medium text-text">{displayName}</span>
                              </div>
                            </td>
                            <td className="hidden py-3 px-3 text-text-muted sm:table-cell">
                              {formatDateTime(order.updatedAt)}
                            </td>
                            <td className="py-3 px-3">
                              <StatusBadge tone={statusInfo?.tone ?? 'neutral'}>
                                {statusInfo?.label ?? order.status}
                              </StatusBadge>
                            </td>
                            <td className="py-3 pl-3 text-right">
                              <Link
                                to={`/admin/orders/${order.id}`}
                                className="inline-flex items-center rounded-lg border border-border px-2.5 py-1 font-semibold text-text-secondary transition-colors hover:border-primary hover:text-primary"
                              >
                                Review
                              </Link>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={PackageOpen}
                  title="No orders yet"
                  message="Recent customer orders appear here."
                />
              )}
            </DashboardCard>

            <DashboardCard
              title={refillIntervalLabel}
              className="flex flex-col justify-between lg:col-span-4"
              action={
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    (summary.refillDueCount ?? 0) > 0
                      ? 'bg-warning-subtle text-warning'
                      : 'bg-success-subtle text-success'
                  }`}
                >
                  {(summary.refillDueCount ?? 0) > 0 ? 'Due Today' : 'All Clear'}
                </span>
              }
            >
              <div className="space-y-4">
                <div>
                  <p className="font-heading text-2xl font-bold text-text tabular-nums">
                    {summary.refillDueCount ?? 0}{' '}
                    {(summary.refillDueCount ?? 0) === 1 ? 'Patient Due' : 'Patients Due'}
                  </p>
                  <p className="mt-0.5 text-xs text-text-muted">
                    Automatic Email, In-App &amp; WhatsApp Cloud API scheduler active.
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
                  <p className="rounded-xl border border-border bg-background/70 p-3 text-xs text-text-secondary">
                    No overdue refill reminders right now. Delivered orders automatically queue after{' '}
                    {summary.refillReminderMinutes
                      ? `${summary.refillReminderMinutes} minutes`
                      : `${summary.refillReminderDays ?? 25} days`}
                    .
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <PrimaryButton
                    icon={BellRing}
                    isLoading={isCheckingRefills}
                    onClick={handleRunRefillCheck}
                    className="flex-1 rounded-xl"
                  >
                    {isCheckingRefills ? 'Sending...' : 'Send Reminders'}
                  </PrimaryButton>
                  <Link
                    to="/admin/deliveries"
                    title="View live deliveries"
                    className="inline-flex size-10 items-center justify-center rounded-xl border border-border bg-surface text-text-secondary transition-colors hover:border-primary hover:text-primary"
                  >
                    <Truck className="size-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </DashboardCard>
          </div>
        </div>
      )}
    </>
  )
}
