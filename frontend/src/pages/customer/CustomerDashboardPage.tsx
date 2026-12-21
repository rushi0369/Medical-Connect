import { CircleCheck, ClipboardList, Clock, PackageOpen, Pill, Receipt } from 'lucide-react'
import { Link } from 'react-router'
import { NotificationPanel } from '../../components/common/NotificationPanel'
import { DashboardCard } from '../../components/ui/DashboardCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { LoadingState } from '../../components/ui/LoadingState'
import { PageHeader } from '../../components/ui/PageHeader'
import { StatCard } from '../../components/ui/StatCard'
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

  return (
    <>
      <PageHeader title={`Hello, ${user?.fullName}`} description="Here is what is happening with your orders." />

      <section className="relative mb-6 flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-card bg-gradient-to-br from-primary via-primary-dark to-primary-medium p-5 text-white shadow-card sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-12 -right-12 size-48 rounded-full bg-white/10 blur-2xl"
        />
        <div className="relative z-10 flex min-w-0 flex-1 basis-64 items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-white/15 text-primary-subtle">
            <Pill className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-lg md:text-[1.375rem] leading-[1.3] font-semibold text-white">
              Request medicines
            </h2>
            <p className="mt-0.5 text-sm text-primary-subtle/90">
              Send a photo or type what you need. The store checks availability and prepares your bill.
            </p>
          </div>
        </div>
        <Link
          to="/customer/requests/new"
          className="relative z-10 inline-flex min-h-12 md:min-h-10 w-full sm:w-auto items-center justify-center rounded-full bg-white px-5 py-2.5 font-heading text-[15px] md:text-sm font-semibold text-primary transition-all duration-150 hover:bg-primary-subtle active:scale-[0.98]"
        >
          Request Medicines →
        </Link>
      </section>

      {error ? (
        <DashboardCard>
          <ErrorState message={getErrorMessage(error)} onRetry={reload} />
        </DashboardCard>
      ) : isLoading || !summary ? (
        <LoadingState label="Loading your dashboard..." />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={ClipboardList} label="Total orders" value={summary.totalOrders} />
            <StatCard icon={Clock} label="Active orders" value={summary.activeOrders} tone="info" />
            <StatCard icon={Receipt} label="Bills to approve" value={summary.pendingApprovals} tone="warning" />
            <StatCard icon={CircleCheck} label="Completed deliveries" value={summary.completedDeliveries} tone="success" />
          </div>

          <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
            <DashboardCard title="Recent order activity">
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
                            className="text-sm font-semibold text-text hover:text-primary-dark hover:underline"
                          >
                            {order.orderNumber}
                          </Link>
                          <p className="text-xs text-text-muted">{formatDateTime(order.createdAt)}</p>
                        </div>
                        <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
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
        </>
      )}
    </>
  )
}
