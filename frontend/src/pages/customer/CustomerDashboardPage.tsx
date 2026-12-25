import { CircleCheck, ClipboardList, Clock, PackageOpen, Pill, Plus, Receipt, RotateCw } from 'lucide-react'
import { Link } from 'react-router'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { NotificationPanel } from '../../components/common/NotificationPanel'
import { ChartTooltip } from '../../components/ui/ChartTooltip'
import { DashboardCard } from '../../components/ui/DashboardCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { KpiCard } from '../../components/ui/KpiCard'
import { LoadingState } from '../../components/ui/LoadingState'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useAuth } from '../../hooks/useAuth'
import { useNotifications } from '../../hooks/useNotifications'
import { fetchCustomerSummary } from '../../services/dashboard.service'
import { getErrorMessage } from '../../utils/apiError'
import { formatDateTime } from '../../utils/format'
import { ORDER_STATUS_DISPLAY } from '../../utils/statusLabels'

export default function CustomerDashboardPage() {
  const { user } = useAuth()
  const { data: summary, error, isLoading, reload } = useAsyncData(fetchCustomerSummary, [])
  const notifications = useNotifications({ pageSize: 5 })

  const weeklySeries = (summary?.weeklyOrderVolume ?? []).map((d) => ({
    day: d.day,
    Orders: d.count,
  }))
  const sparkCounts = weeklySeries.map((d) => d.Orders)

  return (
    <>
      <PageHeader
        title={`Hello, ${user?.fullName}`}
        description="Track your prescriptions, review bills, and reorder regular medicines in one click."
        actions={
          <Link
            to="/customer/requests/new"
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 font-heading text-xs font-semibold text-white shadow-card transition-all duration-150 hover:bg-primary-dark active:scale-[0.98]"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Request Medicines
          </Link>
        }
      />

      {error ? (
        <DashboardCard>
          <ErrorState message={getErrorMessage(error)} onRetry={reload} />
        </DashboardCard>
      ) : isLoading || !summary ? (
        <LoadingState label="Loading your dashboard..." />
      ) : (
        <div className="space-y-5">
          {/* 4 Sparkline KPI Cards */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              icon={ClipboardList}
              label="Total Orders"
              value={summary.totalOrders}
              deltaText="All time"
              tone="primary"
              sparkline={sparkCounts}
              to="/customer/orders"
            />
            <KpiCard
              icon={Clock}
              label="Active Requests"
              value={summary.activeOrders}
              deltaText={summary.activeOrders > 0 ? 'In progress' : 'None active'}
              deltaTone={summary.activeOrders > 0 ? 'positive' : 'neutral'}
              tone="info"
              to="/customer/orders"
            />
            <KpiCard
              icon={Receipt}
              label="Bills to Approve"
              value={summary.pendingApprovals}
              deltaText={summary.pendingApprovals > 0 ? 'Action needed' : 'All clear'}
              deltaTone={summary.pendingApprovals > 0 ? 'warning' : 'positive'}
              tone="warning"
              to="/customer/bills"
            />
            <KpiCard
              icon={CircleCheck}
              label="Completed Deliveries"
              value={summary.completedDeliveries}
              deltaText="Delivered"
              deltaTone="positive"
              tone="success"
              to="/customer/orders"
            />
          </div>

          {/* 8 + 4 Bento Activity & Quick Action */}
          <div className="grid gap-5 lg:grid-cols-12">
            <DashboardCard
              title="My Orders Activity"
              description="Recent 7-day medicine request activity"
              className="lg:col-span-8"
            >
              <div className="h-56 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={weeklySeries} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="customerOrdersGrad" x1="0" y1="0" x2="0" y2="1">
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
                      fill="url(#customerOrdersGrad)"
                      activeDot={{ r: 5, fill: '#2563EB', stroke: '#ffffff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </DashboardCard>

            <DashboardCard
              title="Quick Medicine Request"
              description="Upload a prescription or repeat a past order"
              className="flex flex-col justify-between lg:col-span-4"
            >
              <div className="space-y-3">
                <div className="flex items-start gap-3 rounded-xl border border-border bg-background/70 p-3.5">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                    <Pill className="size-4.5" aria-hidden="true" />
                  </span>
                  <p className="text-xs leading-relaxed text-text-secondary">
                    Snap a photo of your doctor&apos;s prescription or type your medicine names. CK Medical checks shelf stock and prepares your bill.
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-2">
                <Link
                  to="/customer/requests/new"
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 font-heading text-xs font-semibold text-white shadow-card transition-all hover:bg-primary-dark"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Request Medicines
                </Link>
                {summary.recentOrders[0] && (
                  <Link
                    to={`/customer/requests/new?reorder=${summary.recentOrders[0].id}`}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 font-heading text-xs font-semibold text-text-secondary transition-colors hover:border-primary hover:text-primary"
                  >
                    <RotateCw className="size-3.5" aria-hidden="true" />
                    Repeat Latest Order
                  </Link>
                )}
              </div>
            </DashboardCard>
          </div>

          {/* Recent Orders & Notifications */}
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <DashboardCard
              title="Recent Orders"
              action={
                <Link to="/customer/orders" className="text-xs font-semibold text-primary hover:text-primary-dark">
                  View All →
                </Link>
              }
            >
              {summary.recentOrders.length === 0 ? (
                <EmptyState
                  icon={PackageOpen}
                  title="No orders yet"
                  message="Your medicine requests and their progress will appear here."
                />
              ) : (
                <ul className="divide-y divide-border">
                  {summary.recentOrders.map((order) => {
                    const status = ORDER_STATUS_DISPLAY[order.status]
                    return (
                      <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <div className="min-w-0">
                          <Link
                            to={`/customer/orders/${order.id}`}
                            className="font-heading text-sm font-semibold text-text hover:text-primary hover:underline tabular-nums"
                          >
                            #{order.orderNumber}
                          </Link>
                          <p className="text-xs text-text-muted">{formatDateTime(order.createdAt)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                          <Link
                            to={`/customer/orders/${order.id}`}
                            className="rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-text-secondary transition-colors hover:border-primary hover:text-primary"
                          >
                            View
                          </Link>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </DashboardCard>

            <DashboardCard title="Notifications">
              <NotificationPanel {...notifications} />
            </DashboardCard>
          </div>
        </div>
      )}
    </>
  )
}
