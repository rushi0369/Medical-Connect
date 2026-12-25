import { Banknote, CircleAlert, CircleCheck, ClipboardList, Clock, PackageOpen, RefreshCw, Truck } from 'lucide-react'
import { Link } from 'react-router'
import { OutlineButton } from '../../components/ui/Button'
import { DashboardCard } from '../../components/ui/DashboardCard'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { KpiCard } from '../../components/ui/KpiCard'
import { LoadingState } from '../../components/ui/LoadingState'
import { PageHeader } from '../../components/ui/PageHeader'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useAuth } from '../../hooks/useAuth'
import { fetchRiderSummary } from '../../services/dashboard.service'
import { getErrorMessage } from '../../utils/apiError'
import { formatPaise } from '../../utils/format'

export default function RiderDashboardPage() {
  const { user } = useAuth()
  const { data: summary, error, isLoading, reload } = useAsyncData(fetchRiderSummary, [])

  return (
    <>
      <PageHeader
        title={`Hello, ${user?.fullName}`}
        description={`Rider ID: ${user?.riderProfile?.riderId ?? '—'}`}
        actions={
          <div className="flex items-center gap-2">
            <OutlineButton icon={RefreshCw} onClick={reload} className="min-h-10 px-3.5 text-xs">
              Refresh
            </OutlineButton>
            <Link
              to="/rider/deliveries"
              className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 font-heading text-xs font-semibold text-white shadow-card transition-all duration-150 hover:bg-primary-dark active:scale-[0.98]"
            >
              <Truck className="size-3.5" aria-hidden="true" />
              Assigned Queue
            </Link>
          </div>
        }
      />

      {error ? (
        <DashboardCard>
          <ErrorState message={getErrorMessage(error)} onRetry={reload} />
        </DashboardCard>
      ) : isLoading || !summary ? (
        <LoadingState label="Loading your deliveries..." />
      ) : (
        <div className="space-y-5">
          {/* 4 Primary Shift KPI Cards */}
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <KpiCard
              icon={ClipboardList}
              label="Assigned Today"
              value={summary.assignedDeliveries}
              deltaText={`${summary.pendingDeliveries} waiting`}
              deltaTone={summary.pendingDeliveries > 0 ? 'warning' : 'positive'}
              tone="primary"
              to="/rider/deliveries"
            />
            <KpiCard
              icon={Truck}
              label="Out for Delivery"
              value={summary.outForDelivery}
              deltaText="Active"
              deltaTone="neutral"
              tone="info"
              to="/rider/deliveries"
            />
            <KpiCard
              icon={CircleCheck}
              label="Completed"
              value={summary.completedDeliveries}
              deltaText={summary.failedDeliveries > 0 ? `${summary.failedDeliveries} failed` : 'On track'}
              deltaTone={summary.failedDeliveries > 0 ? 'negative' : 'positive'}
              tone="success"
              to="/rider/history"
            />
            <KpiCard
              icon={Banknote}
              label="Cash Collected"
              value={formatPaise(summary.cashCollectedPaise)}
              deltaText={
                summary.cashSettlementPendingPaise > 0
                  ? `${formatPaise(summary.cashSettlementPendingPaise)} pending`
                  : 'Settled'
              }
              deltaTone={summary.cashSettlementPendingPaise > 0 ? 'warning' : 'positive'}
              tone="success"
              to="/rider/history"
            />
          </div>

          <DashboardCard title="Active Delivery Queue">
            {summary.assignedDeliveries > 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-background/60 p-6 text-center">
                <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-primary-subtle text-primary">
                  <Truck className="size-6" />
                </div>
                <h3 className="font-heading text-base font-bold text-text">
                  You have {summary.assignedDeliveries} assigned{' '}
                  {summary.assignedDeliveries === 1 ? 'order' : 'orders'}
                </h3>
                <p className="mt-1 max-w-sm text-xs text-text-secondary">
                  View customer addresses, navigate with Google Maps, and collect Cash or Online UPI QR at the doorstep.
                </p>
                <div className="mt-4 flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                  <Link
                    to="/rider/deliveries"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 font-heading text-xs font-semibold text-white shadow-card transition-all duration-150 hover:bg-primary-dark active:scale-[0.98]"
                  >
                    Open Assigned Deliveries →
                  </Link>
                  <Link
                    to="/rider/history"
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 font-heading text-xs font-semibold text-text-secondary transition-colors hover:border-primary hover:text-primary"
                  >
                    <Clock className="size-3.5" aria-hidden="true" />
                    Delivery History
                  </Link>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={PackageOpen}
                title="No deliveries assigned"
                message="New delivery assignments from CK Medical will appear here in real time."
              />
            )}
          </DashboardCard>

          {summary.failedDeliveries > 0 && (
            <div className="flex items-center gap-2.5 rounded-xl border border-border bg-surface px-4 py-3 text-xs text-text-secondary">
              <CircleAlert className="size-4 text-danger" aria-hidden="true" />
              <span>
                You have <strong className="text-text">{summary.failedDeliveries}</strong> failed delivery record(s) in{' '}
                <Link to="/rider/history" className="font-semibold text-primary underline">
                  Delivery History
                </Link>
                .
              </span>
            </div>
          )}
        </div>
      )}
    </>
  )
}
