import { AlertTriangle, Bike, Plus, Search, SearchX, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { DangerButton, SecondaryButton } from '../../components/ui/Button'
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { LoadingState } from '../../components/ui/LoadingState'
import { Modal } from '../../components/ui/Modal'
import { NumberedPagination, SortableHeader } from '../../components/ui/NumberedPagination'
import { ViewModeToggle } from '../../components/ui/ViewModeToggle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { useToast } from '../../hooks/useToast'
import { useViewMode } from '../../hooks/useViewMode'
import {
  bulkDeleteRiders,
  deleteRider,
  fetchRiders,
  resetRiderCredentials,
  setRiderActive,
  type RiderStatusFilter,
} from '../../services/rider.service'
import type { Rider, RiderListItem } from '../../types/user'
import { getErrorMessage } from '../../utils/apiError'
import { RiderRowMenu } from './RiderRowMenu'
import { TemporaryPasswordDialog } from './TemporaryPasswordDialog'

const PAGE_SIZE = 10

const FILTER_TABS: { key: RiderStatusFilter; label: string }[] = [
  { key: 'all', label: 'All Riders' },
  { key: 'active', label: 'Active' },
  { key: 'inactive', label: 'Inactive' },
]

type PendingAction = { type: 'status' | 'reset'; rider: RiderListItem }
type RiderSortKey =
  | 'name_asc'
  | 'name_desc'
  | 'phone_asc'
  | 'phone_desc'
  | 'vehicle_asc'
  | 'vehicle_desc'
  | 'assigned_asc'
  | 'assigned_desc'
  | 'completed_asc'
  | 'completed_desc'
  | 'status_asc'
  | 'status_desc'

export default function RidersPage() {
  const showToast = useToast()
  const navigate = useNavigate()
  const [searchText, setSearchText] = useState('')
  const [status, setStatus] = useState<RiderStatusFilter>('all')
  const [sortBy, setSortBy] = useState<RiderSortKey>('name_asc')
  const [viewMode, setViewMode] = useViewMode('ck-view:admin-riders')
  const [page, setPage] = useState(1)
  const [activeMenuRiderId, setActiveMenuRiderId] = useState<string | null>(null)
  const [pending, setPending] = useState<PendingAction | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [newCredentials, setNewCredentials] = useState<{ rider: Rider; temporaryPassword: string } | null>(null)

  // Selection & Deletion State
  const [selectedRiderIds, setSelectedRiderIds] = useState<string[]>([])
  const [riderToDelete, setRiderToDelete] = useState<RiderListItem | null>(null)
  const [isDeletingSingle, setIsDeletingSingle] = useState(false)
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)
  const [isDeletingBulk, setIsDeletingBulk] = useState(false)

  const search = useDebouncedValue(searchText.trim())
  const [appliedSearch, setAppliedSearch] = useState(search)

  if (search !== appliedSearch) {
    setAppliedSearch(search)
    setPage(1)
  }

  const { data, error, isLoading, reload } = useAsyncData(
    (signal) => fetchRiders({ page, pageSize: PAGE_SIZE, search, status }, signal),
    [page, search, status],
  )

  const sortedRiders = useMemo(() => {
    const list = [...(data?.riders ?? [])]
    list.sort((a, b) => {
      switch (sortBy) {
        case 'name_asc':
          return a.fullName.localeCompare(b.fullName)
        case 'name_desc':
          return b.fullName.localeCompare(a.fullName)
        case 'phone_asc':
          return a.phone.localeCompare(b.phone)
        case 'phone_desc':
          return b.phone.localeCompare(a.phone)
        case 'vehicle_asc':
          return (a.riderProfile.vehicleNumber ?? '').localeCompare(b.riderProfile.vehicleNumber ?? '')
        case 'vehicle_desc':
          return (b.riderProfile.vehicleNumber ?? '').localeCompare(a.riderProfile.vehicleNumber ?? '')
        case 'assigned_asc':
          return a.deliveryStats.assigned - b.deliveryStats.assigned
        case 'assigned_desc':
          return b.deliveryStats.assigned - a.deliveryStats.assigned
        case 'completed_asc':
          return a.deliveryStats.completed - b.deliveryStats.completed
        case 'completed_desc':
          return b.deliveryStats.completed - a.deliveryStats.completed
        case 'status_asc':
          return Number(b.isActive) - Number(a.isActive)
        case 'status_desc':
          return Number(a.isActive) - Number(b.isActive)
      }
    })
    return list
  }, [data?.riders, sortBy])

  const allCurrentIds = sortedRiders.map((r) => r.id)
  const isAllRidersSelected =
    allCurrentIds.length > 0 && allCurrentIds.every((id) => selectedRiderIds.includes(id))

  function toggleSort(ascKey: RiderSortKey, descKey: RiderSortKey) {
    setSortBy((current) => (current === ascKey ? descKey : ascKey))
  }

  function getSortDirection(ascKey: RiderSortKey, descKey: RiderSortKey): 'asc' | 'desc' | null {
    if (sortBy === ascKey) return 'asc'
    if (sortBy === descKey) return 'desc'
    return null
  }

  function toggleSelectAllRiders() {
    if (isAllRidersSelected) {
      setSelectedRiderIds(selectedRiderIds.filter((id) => !allCurrentIds.includes(id)))
    } else {
      setSelectedRiderIds(Array.from(new Set([...selectedRiderIds, ...allCurrentIds])))
    }
  }

  function toggleSelectOneRider(id: string) {
    if (selectedRiderIds.includes(id)) {
      setSelectedRiderIds(selectedRiderIds.filter((item) => item !== id))
    } else {
      setSelectedRiderIds([...selectedRiderIds, id])
    }
  }

  async function confirmPendingAction() {
    if (!pending) return

    setIsWorking(true)
    try {
      if (pending.type === 'status') {
        const result = await setRiderActive(pending.rider.id, !pending.rider.isActive)
        showToast(result.message)
      } else {
        setNewCredentials(await resetRiderCredentials(pending.rider.id))
      }
      setPending(null)
      reload()
    } catch (actionError) {
      showToast(getErrorMessage(actionError), 'error')
    } finally {
      setIsWorking(false)
    }
  }

  async function handleConfirmDeleteSingle() {
    if (!riderToDelete) return
    setIsDeletingSingle(true)
    try {
      await deleteRider(riderToDelete.id)
      showToast(`Rider "${riderToDelete.fullName}" deleted permanently from database.`, 'success')
      setSelectedRiderIds(selectedRiderIds.filter((id) => id !== riderToDelete.id))
      setRiderToDelete(null)
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete rider.'), 'error')
    } finally {
      setIsDeletingSingle(false)
    }
  }

  async function handleConfirmDeleteBulk() {
    if (selectedRiderIds.length === 0) return
    setIsDeletingBulk(true)
    try {
      await bulkDeleteRiders(selectedRiderIds)
      showToast(`Deleted ${selectedRiderIds.length} rider(s) permanently from database.`, 'success')
      setSelectedRiderIds([])
      setIsBulkDeleteModalOpen(false)
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete riders.'), 'error')
    } finally {
      setIsDeletingBulk(false)
    }
  }

  const isFiltered = Boolean(search) || status !== 'all'
  const isDeactivating = Boolean(pending?.type === 'status' && pending.rider.isActive)

  return (
    <div className="space-y-5">
      {/* Clean Toolbar (matching Orders & Customers) */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[28px]">
            Riders
          </h1>
          <p className="mt-0.5 text-sm text-text-muted">
            Manage delivery rider accounts, vehicles, and assignment workload.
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
              aria-label="Search riders"
              placeholder="Search name, phone, email, ID..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-surface pl-9 pr-3 text-sm text-text placeholder:text-text-muted focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <ViewModeToggle value={viewMode} onChange={setViewMode} />

          <Link
            to="/admin/riders/new"
            className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-primary-dark px-4 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary"
          >
            <Plus className="size-4" aria-hidden="true" />
            <span>Add Rider</span>
          </Link>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter riders">
        {FILTER_TABS.map((tab) => {
          const isActive = status === tab.key
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setStatus(tab.key)
                setPage(1)
                setSelectedRiderIds([])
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
      {selectedRiderIds.length > 0 && (
        <div className="animate-auth-fade-up flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-light bg-primary-subtle px-4 py-2.5">
          <span className="text-xs font-semibold text-primary-dark tabular-nums">
            {selectedRiderIds.length} rider(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedRiderIds([])}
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
      ) : isLoading && !data ? (
        <LoadingState label="Loading riders..." />
      ) : sortedRiders.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 shadow-card">
          {isFiltered ? (
            <EmptyState
              icon={SearchX}
              title="No riders match"
              message="Try clearing your search or switching to All Riders."
            />
          ) : (
            <EmptyState
              icon={Bike}
              title="No riders yet"
              message="Add your first rider to create their login."
              action={
                <Link
                  to="/admin/riders/new"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary-dark px-4 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary"
                >
                  <Plus className="size-4" aria-hidden="true" />
                  <span>Add Rider</span>
                </Link>
              }
            />
          )}
        </div>
      ) : (
        <>
          {/* Desktop Floating-Row Sortable Table (smooth like Customers & Orders) */}
          <div className={viewMode === 'list' ? 'hidden lg:block' : 'hidden'}>
            <div className="overflow-visible">
              {/* Header Row */}
              <div className="grid grid-cols-[36px_1.45fr_0.95fr_1.35fr_1fr_0.65fr_0.75fr_0.85fr_52px] items-center gap-3 px-5 py-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={isAllRidersSelected}
                    onChange={toggleSelectAllRiders}
                    aria-label="Select all riders on this page"
                    className="size-4 cursor-pointer rounded border-border-strong text-primary-dark focus:ring-primary"
                  />
                </div>
                <SortableHeader
                  label="Rider Name"
                  direction={getSortDirection('name_asc', 'name_desc')}
                  onClick={() => toggleSort('name_asc', 'name_desc')}
                />
                <SortableHeader
                  label="Phone"
                  direction={getSortDirection('phone_asc', 'phone_desc')}
                  onClick={() => toggleSort('phone_asc', 'phone_desc')}
                />
                <span className="font-heading text-xs font-semibold tracking-wide text-text">
                  Email
                </span>
                <SortableHeader
                  label="Vehicle"
                  direction={getSortDirection('vehicle_asc', 'vehicle_desc')}
                  onClick={() => toggleSort('vehicle_asc', 'vehicle_desc')}
                />
                <div className="flex justify-center">
                  <SortableHeader
                    label="Assigned"
                    direction={getSortDirection('assigned_asc', 'assigned_desc')}
                    onClick={() => toggleSort('assigned_asc', 'assigned_desc')}
                  />
                </div>
                <div className="flex justify-center">
                  <SortableHeader
                    label="Completed"
                    direction={getSortDirection('completed_asc', 'completed_desc')}
                    onClick={() => toggleSort('completed_asc', 'completed_desc')}
                  />
                </div>
                <SortableHeader
                  label="Status"
                  direction={getSortDirection('status_asc', 'status_desc')}
                  onClick={() => toggleSort('status_asc', 'status_desc')}
                />
                <span className="sr-only">Actions</span>
              </div>

              {/* Floating Rows */}
              <div className="space-y-1.5">
                {sortedRiders.map((rider) => {
                  const isSelected = selectedRiderIds.includes(rider.id)
                  const isRowElevated = activeMenuRiderId === rider.id

                  return (
                    <div
                      key={rider.id}
                      className={`grid grid-cols-[36px_1.45fr_0.95fr_1.35fr_1fr_0.65fr_0.75fr_0.85fr_52px] items-center gap-3 rounded-xl border bg-surface px-5 py-4 transition-all duration-150 ${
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
                          onChange={() => toggleSelectOneRider(rider.id)}
                          aria-label={`Select ${rider.fullName}`}
                          className="size-4 cursor-pointer rounded border-border-strong text-primary-dark focus:ring-primary"
                        />
                      </div>

                      <div className="flex min-w-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/riders/${rider.id}/edit`)}
                          className="truncate text-left font-heading text-[13px] font-semibold text-text transition-colors hover:text-primary"
                        >
                          {rider.fullName}
                        </button>
                        <span className="shrink-0 rounded-md bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-text-secondary whitespace-nowrap">
                          {rider.riderProfile.riderId}
                        </span>
                      </div>

                      <span className="truncate text-[13px] text-text-secondary tabular-nums whitespace-nowrap">
                        {rider.phone}
                      </span>

                      <span
                        title={rider.email || undefined}
                        className="truncate text-[13px] text-text-secondary"
                      >
                        {rider.email || '—'}
                      </span>

                      <span className="truncate text-[13px] font-medium text-text tabular-nums whitespace-nowrap">
                        {rider.riderProfile.vehicleNumber || '—'}
                      </span>

                      <span className="text-center text-[13px] font-semibold text-text tabular-nums">
                        {rider.deliveryStats.assigned}
                      </span>

                      <span className="text-center text-[13px] font-semibold text-text tabular-nums">
                        {rider.deliveryStats.completed}
                      </span>

                      <div>
                        <span
                          className={`inline-flex items-center justify-center rounded-md px-3 py-1.5 font-heading text-[11px] font-bold tracking-wider uppercase whitespace-nowrap ${
                            rider.isActive
                              ? 'bg-primary-subtle text-success'
                              : 'bg-surface-muted text-text-muted'
                          }`}
                        >
                          {rider.isActive ? 'ACTIVE' : 'INACTIVE'}
                        </span>
                      </div>

                      <RiderRowMenu
                        riderName={rider.fullName}
                        phone={rider.phone}
                        isActive={rider.isActive}
                        onOpenChange={(open) => setActiveMenuRiderId(open ? rider.id : null)}
                        onEdit={() => navigate(`/admin/riders/${rider.id}/edit`)}
                        onResetPassword={() => setPending({ type: 'reset', rider })}
                        onToggleActive={() => setPending({ type: 'status', rider })}
                        onDelete={() => setRiderToDelete(rider)}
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
            {sortedRiders.map((rider) => {
              const isSelected = selectedRiderIds.includes(rider.id)

              return (
                <div
                  key={rider.id}
                  className={`rounded-2xl border bg-surface p-4 shadow-card transition-colors ${
                    isSelected ? 'border-primary/50 bg-primary-subtle/20' : 'border-border'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOneRider(rider.id)}
                        aria-label={`Select ${rider.fullName}`}
                        className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-border-strong text-primary-dark"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigate(`/admin/riders/${rider.id}/edit`)}
                            className="truncate text-left font-heading text-sm font-bold text-text hover:text-primary"
                          >
                            {rider.fullName}
                          </button>
                          <span className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-text-secondary">
                            {rider.riderProfile.riderId}
                          </span>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-text-muted tabular-nums">
                          {rider.phone}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-md px-2.5 py-1 font-heading text-[10px] font-bold tracking-wider uppercase whitespace-nowrap ${
                          rider.isActive
                            ? 'bg-primary-subtle text-success'
                            : 'bg-surface-muted text-text-muted'
                        }`}
                      >
                        {rider.isActive ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                      <RiderRowMenu
                        riderName={rider.fullName}
                        phone={rider.phone}
                        isActive={rider.isActive}
                        onEdit={() => navigate(`/admin/riders/${rider.id}/edit`)}
                        onResetPassword={() => setPending({ type: 'reset', rider })}
                        onToggleActive={() => setPending({ type: 'status', rider })}
                        onDelete={() => setRiderToDelete(rider)}
                      />
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-xs">
                    <div className="min-w-0">
                      <p className="text-[11px] text-text-muted">Vehicle</p>
                      <p className="truncate font-medium text-text tabular-nums">
                        {rider.riderProfile.vehicleNumber || '—'}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-[11px] text-text-muted">Assigned</p>
                      <p className="font-semibold text-text tabular-nums">
                        {rider.deliveryStats.assigned}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-text-muted">Completed</p>
                      <p className="font-semibold text-text tabular-nums">
                        {rider.deliveryStats.completed}
                      </p>
                    </div>
                    {rider.email && (
                      <div className="col-span-3 min-w-0">
                        <p className="text-[11px] text-text-muted">Email</p>
                        <p className="truncate text-text-secondary">{rider.email}</p>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Bottom Numbered Pagination */}
          {data && (
            <NumberedPagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              totalItems={data.meta.totalItems}
              visibleCount={sortedRiders.length}
              onPageChange={setPage}
            />
          )}
        </>
      )}

      {/* Delete Single Rider Modal */}
      <Modal
        isOpen={Boolean(riderToDelete)}
        onClose={() => setRiderToDelete(null)}
        title="Delete Delivery Rider"
        footer={
          <div className="flex items-center justify-end gap-3">
            <SecondaryButton onClick={() => setRiderToDelete(null)}>Cancel</SecondaryButton>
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
              <p className="font-semibold">
                Permanently delete rider &ldquo;{riderToDelete?.fullName}&rdquo;?
              </p>
              <p className="mt-1">
                This will delete the rider account ({riderToDelete?.riderProfile.riderId}) from MongoDB Atlas and log them out immediately.
              </p>
            </div>
          </div>
        </div>
      </Modal>

      {/* Bulk Delete Riders Modal */}
      <Modal
        isOpen={isBulkDeleteModalOpen}
        onClose={() => setIsBulkDeleteModalOpen(false)}
        title="Delete Selected Riders"
        footer={
          <div className="flex items-center justify-end gap-3">
            <SecondaryButton onClick={() => setIsBulkDeleteModalOpen(false)}>Cancel</SecondaryButton>
            <DangerButton onClick={handleConfirmDeleteBulk} isLoading={isDeletingBulk}>
              Yes, Delete {selectedRiderIds.length} Riders
            </DangerButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-danger/30 bg-danger-subtle p-3 text-xs text-danger-text">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-semibold">
                Permanently delete {selectedRiderIds.length} selected rider(s)?
              </p>
              <p className="mt-1">
                This will delete the selected rider accounts from MongoDB Atlas and disconnect their sessions.
              </p>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmationDialog
        isOpen={pending?.type === 'status'}
        title={isDeactivating ? 'Deactivate this rider?' : 'Activate this rider?'}
        confirmLabel={isDeactivating ? 'Deactivate rider' : 'Activate rider'}
        isDestructive={isDeactivating}
        isLoading={isWorking}
        onConfirm={confirmPendingAction}
        onCancel={() => setPending(null)}
      >
        {isDeactivating
          ? `${pending?.rider.fullName} will be logged out immediately and will not be able to log in. Their delivery history stays safe.`
          : `${pending?.rider.fullName} will be able to log in again.`}
      </ConfirmationDialog>

      <ConfirmationDialog
        isOpen={pending?.type === 'reset'}
        title="Reset this rider's password?"
        confirmLabel="Reset password"
        isDestructive
        isLoading={isWorking}
        onConfirm={confirmPendingAction}
        onCancel={() => setPending(null)}
      >
        {pending?.rider.fullName} will be logged out and their current password will stop working. You will get a new temporary password to give them.
      </ConfirmationDialog>

      <TemporaryPasswordDialog
        title="New temporary password"
        rider={newCredentials?.rider ?? null}
        temporaryPassword={newCredentials?.temporaryPassword ?? null}
        onClose={() => setNewCredentials(null)}
      />
    </div>
  )
}
