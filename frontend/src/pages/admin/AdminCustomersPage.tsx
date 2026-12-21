import {
  AlertTriangle,
  BellRing,
  Check,
  Copy,
  Mail,
  MessageCircle,
  Search,
  Trash2,
  Users,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { DangerButton, PrimaryButton, SecondaryButton } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { controlClasses } from '../../components/ui/Field'
import { LoadingState } from '../../components/ui/LoadingState'
import { Modal } from '../../components/ui/Modal'
import { NumberedPagination, SortableHeader } from '../../components/ui/NumberedPagination'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { ViewModeToggle } from '../../components/ui/ViewModeToggle'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useToast } from '../../hooks/useToast'
import { useViewMode } from '../../hooks/useViewMode'
import {
  bulkDeleteAdminCustomers,
  deleteAdminCustomer,
  fetchAdminCustomerDetail,
  fetchAdminCustomers,
  fetchStoreSettings,
  resetAdminCustomerPassword,
  runAdminRefillCheck,
  sendAdminCustomerRefillEmail,
  sendAdminCustomerRefillWhatsApp,
  updateAdminCustomer,
  type AdminCustomerDetail,
  type AdminCustomerListItem,
  type CustomerListFilter,
  type CustomerListSort,
} from '../../services/admin.service'
import { getErrorMessage } from '../../utils/apiError'
import { formatDate, formatDateTime } from '../../utils/format'
import { ORDER_STATUS_DISPLAY } from '../../utils/statusLabels'
import { CustomerRowMenu } from './CustomerRowMenu'

const FILTER_TABS: { key: CustomerListFilter; label: string; countKey: 'all' | 'active' | 'refillDue' | 'reminded' | 'inactive' }[] = [
  { key: 'all', label: 'All Customers', countKey: 'all' },
  { key: 'active', label: 'Active', countKey: 'active' },
  { key: 'refill_due', label: 'Refill Due', countKey: 'refillDue' },
  { key: 'reminded', label: 'Reminded', countKey: 'reminded' },
  { key: 'inactive', label: 'Inactive', countKey: 'inactive' },
]

function getCustomerStatusBadge(c: AdminCustomerListItem) {
  if (!c.isActive) return { label: 'INACTIVE', classes: 'bg-surface-muted text-text-muted' }
  if (c.isRefillDue) return { label: 'REFILL DUE', classes: 'bg-warning-subtle text-warning' }
  if (c.lastRefillReminderAt) return { label: 'REMINDED', classes: 'bg-primary-subtle text-success' }
  return { label: 'ACTIVE', classes: 'bg-primary-subtle text-success' }
}

export default function AdminCustomersPage() {
  const showToast = useToast()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<CustomerListFilter>('all')
  const [sortBy, setSortBy] = useState<CustomerListSort>('newest')
  const [viewMode, setViewMode] = useViewMode('ck-view:admin-customers')
  const [activeMenuCustomerId, setActiveMenuCustomerId] = useState<string | null>(null)

  const { data, error, isLoading, reload } = useAsyncData(
    () =>
      fetchAdminCustomers({
        page,
        pageSize: 10,
        search: search.trim() || undefined,
        filter: statusFilter,
        sort: sortBy,
      }),
    [page, search, statusFilter, sortBy],
  )

  const customers = data?.data ?? []
  const meta = data?.meta
  const counts = meta?.counts

  // Modal customer detail state
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
  const [customerDetail, setCustomerDetail] = useState<AdminCustomerDetail | null>(null)
  const [loadingDetail, setLoadingDetail] = useState(false)

  // Edit Customer State
  const [editingCustomer, setEditingCustomer] = useState<AdminCustomerListItem | null>(null)
  const [editForm, setEditForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    isActive: true,
  })
  const [savingEdit, setSavingEdit] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  // Delete Customer State
  const [deletingCustomer, setDeletingCustomer] = useState<AdminCustomerListItem | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Selection & Bulk Delete State
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([])
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false)
  const [isDeletingBulk, setIsDeletingBulk] = useState(false)

  // Refill Reminder State
  const [refillCustomer, setRefillCustomer] = useState<AdminCustomerListItem | null>(null)
  const [sendingRefillEmail, setSendingRefillEmail] = useState(false)
  const [sendingRefillWhatsApp, setSendingRefillWhatsApp] = useState(false)
  const [isWhatsAppApiReady, setIsWhatsAppApiReady] = useState(false)
  const [runningRefillCheck, setRunningRefillCheck] = useState(false)
  const [refillMedicines, setRefillMedicines] = useState('Dolo – 10 Tablets')
  const [storePhone, setStorePhone] = useState('9876543210')
  const [loadingRefillData, setLoadingRefillData] = useState(false)
  const [isCopied, setIsCopied] = useState(false)

  // Customer Password Reset State
  const [resettingCustomer, setResettingCustomer] = useState<AdminCustomerListItem | null>(null)
  const [tempPassword, setTempPassword] = useState<string | null>(null)
  const [isResettingPassword, setIsResettingPassword] = useState(false)
  const [isPasswordCopied, setIsPasswordCopied] = useState(false)

  async function handleResetPassword(c: AdminCustomerListItem) {
    try {
      setIsResettingPassword(true)
      const res = await resetAdminCustomerPassword(c.id)
      setResettingCustomer(c)
      setTempPassword(res.temporaryPassword)
      showToast(`Temporary password generated for ${c.fullName}!`, 'success')
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to reset customer password.'), 'error')
    } finally {
      setIsResettingPassword(false)
    }
  }

  function handleSendPasswordWhatsApp() {
    if (!resettingCustomer || !tempPassword) return
    const cleanPhone = resettingCustomer.phone.replace(/\D/g, '')
    const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone
    const msg = `🔑 *CK MEDICAL STORE* | *Customer Account Password Reset*

Hello *${resettingCustomer.fullName}*,
Your temporary login password has been generated by the pharmacy:

📱 *Login Mobile:* ${resettingCustomer.phone}
🔐 *Temporary Password:* ${tempPassword}
🌐 *Portal:* ${window.location.origin}/login

Please log in and set your new permanent password.`

    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, '_blank')
  }

  function handleCopyPassword() {
    if (!tempPassword) return
    navigator.clipboard.writeText(tempPassword)
    setIsPasswordCopied(true)
    showToast('Temporary password copied!', 'success')
    setTimeout(() => setIsPasswordCopied(false), 2000)
  }

  function buildRefillMessage(customerName: string, medicineDetails: string, phone: string) {
    return `🏥 *CK MEDICAL STORE* | 💊 *દવા રિફિલ રિમાઇન્ડર*

નમસ્તે *${customerName}*,
તમારા અગાઉના ઓર્ડર મુજબ તમે *${medicineDetails.trim() || 'નિયમિત દવાઓ'}* ખરીદી હતી.

📦 આગામી મહિના માટે ફરી આ દવાની જરૂર છે? *YES* લખીને જવાબ આપો. અમે ઉપલબ્ધતા ચકાસીને અગાઉથી વ્યવસ્થા કરીશું.

બીજી દવા ઉમેરવી હોય તો તેનું નામ અથવા પ્રિસ્ક્રિપ્શનનો ફોટો મોકલો.

🙏 *અમે માત્ર નિમિત્ત છીએ, ઉપચાર તો ઈશ્વરની કૃપાથી જ થાય છે.*

━━━━━━━━━━━━━━━━━━━━

🏥 *CK MEDICAL STORE* | 💊 *Medicine Refill Reminder*

Dear *${customerName}*,
As per your previous order, you purchased *${medicineDetails.trim() || 'your regular medicines'}*.

📦 Would you need this medicine again next month? Reply *YES* and we'll check availability and arrange it in advance.

To add other medicines, simply send their names or a prescription photo.

🙏 *“We are only instruments of God; He is the ultimate healer.”*

📞 *Helpline: ${phone}*`
  }

  async function openRefillModal(c: AdminCustomerListItem) {
    setRefillCustomer(c)
    setLoadingRefillData(true)
    setIsCopied(false)

    try {
      const [detailRes, settingsRes] = await Promise.all([
        fetchAdminCustomerDetail(c.id).catch(() => null),
        fetchStoreSettings().catch(() => null),
      ])

      if (settingsRes?.contactPhone) {
        setStorePhone(settingsRes.contactPhone)
      }
      setIsWhatsAppApiReady(Boolean(settingsRes?.isWhatsAppConfigured))

      if (detailRes && detailRes.orders && detailRes.orders.length > 0) {
        const latestOrder = detailRes.orders[0]
        const orderItems =
          latestOrder.requestedItems && latestOrder.requestedItems.length > 0
            ? latestOrder.requestedItems
            : latestOrder.lineItems && latestOrder.lineItems.length > 0
              ? latestOrder.lineItems
              : []

        if (orderItems.length > 0) {
          const medText = orderItems
            .map((i: any) => `${i.description} – ${i.quantity} Tablets`)
            .join(', ')
          setRefillMedicines(medText)
        } else {
          setRefillMedicines('Dolo – 10 Tablets')
        }
      } else {
        setRefillMedicines('Dolo – 10 Tablets')
      }
    } catch {
      setRefillMedicines('Dolo – 10 Tablets')
    } finally {
      setLoadingRefillData(false)
    }
  }

  function handleSendWhatsApp() {
    if (!refillCustomer) return
    const message = buildRefillMessage(refillCustomer.fullName, refillMedicines, storePhone)
    const cleanPhone = refillCustomer.phone.replace(/\D/g, '')
    const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone
    window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`, '_blank')
    showToast(`WhatsApp chat opened for ${refillCustomer.fullName}!`, 'success')
  }

  function handleCopyMessage() {
    if (!refillCustomer) return
    const message = buildRefillMessage(refillCustomer.fullName, refillMedicines, storePhone)
    navigator.clipboard.writeText(message)
    setIsCopied(true)
    showToast('Refill reminder copied to clipboard!', 'success')
    setTimeout(() => setIsCopied(false), 2500)
  }

  async function handleSendRefillEmail() {
    if (!refillCustomer) return
    setSendingRefillEmail(true)
    try {
      const res = await sendAdminCustomerRefillEmail(refillCustomer.id, {
        medicinesText: refillMedicines,
        helplinePhone: storePhone,
      })
      showToast(`Refill reminder email sent to ${res.email}!`, 'success')
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to send refill email.'), 'error')
    } finally {
      setSendingRefillEmail(false)
    }
  }

  async function handleSendRefillWhatsAppApi() {
    if (!refillCustomer) return
    setSendingRefillWhatsApp(true)
    try {
      const res = await sendAdminCustomerRefillWhatsApp(refillCustomer.id, {
        medicinesText: refillMedicines,
        helplinePhone: storePhone,
      })
      showToast(`WhatsApp refill sent automatically to ${res.phone}!`, 'success')
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to send WhatsApp via Cloud API.'), 'error')
    } finally {
      setSendingRefillWhatsApp(false)
    }
  }

  async function handleRunAutoRefillCheck() {
    setRunningRefillCheck(true)
    try {
      const res = await runAdminRefillCheck()
      const ruleLabel = res.reminderMinutes ? `${res.reminderMinutes}-minute rule` : `${res.reminderDays}-day rule`
      showToast(
        res.sentCount > 0
          ? `Sent ${res.sentCount} refill reminder(s) (${res.emailedCount} emailed, ${res.whatsappCount} WhatsApp).`
          : `Checked all customers (${ruleLabel}) — no overdue refills due right now.`,
        'success',
      )
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to run auto-refill check.'), 'error')
    } finally {
      setRunningRefillCheck(false)
    }
  }

  async function openCustomerDetail(c: AdminCustomerListItem) {
    setSelectedCustomerId(c.id)
    setLoadingDetail(true)
    try {
      const res = await fetchAdminCustomerDetail(c.id)
      setCustomerDetail(res)
    } catch {
      // Handled in modal
    } finally {
      setLoadingDetail(false)
    }
  }

  function handleStartEdit(c: AdminCustomerListItem) {
    setEditingCustomer(c)
    setEditForm({
      fullName: c.fullName,
      phone: c.phone,
      email: c.email || '',
      isActive: c.isActive,
    })
    setEditError(null)
  }

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault()
    if (!editingCustomer) return
    if (!editForm.fullName.trim()) {
      setEditError('Customer name cannot be empty.')
      return
    }
    if (!/^[0-9]{10}$/.test(editForm.phone.trim())) {
      setEditError('Mobile number must be exactly 10 digits.')
      return
    }

    setSavingEdit(true)
    setEditError(null)
    try {
      await updateAdminCustomer(editingCustomer.id, {
        fullName: editForm.fullName.trim(),
        phone: editForm.phone.trim(),
        email: editForm.email.trim() ? editForm.email.trim() : null,
        isActive: editForm.isActive,
      })
      showToast(`Customer "${editForm.fullName.trim()}" updated successfully!`, 'success')
      setEditingCustomer(null)
      reload()
    } catch (err) {
      setEditError(getErrorMessage(err, 'Failed to update customer.'))
    } finally {
      setSavingEdit(false)
    }
  }

  function handleStartDelete(c: AdminCustomerListItem) {
    setDeletingCustomer(c)
  }

  async function handleToggleCustomerActive(c: AdminCustomerListItem) {
    try {
      await updateAdminCustomer(c.id, { isActive: !c.isActive })
      showToast(
        c.isActive
          ? `${c.fullName} set to Inactive.`
          : `${c.fullName} set to Active.`,
        'success',
      )
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to update customer status.'), 'error')
    }
  }

  async function handleConfirmDelete() {
    if (!deletingCustomer) return
    setDeleting(true)
    try {
      await deleteAdminCustomer(deletingCustomer.id)
      showToast(`Customer "${deletingCustomer.fullName}" and all associated data permanently deleted.`, 'success')
      setDeletingCustomer(null)
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete customer.'), 'error')
    } finally {
      setDeleting(false)
    }
  }

  const allCurrentCustomerIds = customers.map((c) => c.id)
  const isAllCustomersSelected = allCurrentCustomerIds.length > 0 && allCurrentCustomerIds.every((id) => selectedCustomerIds.includes(id))

  function toggleSelectAllCustomers() {
    if (isAllCustomersSelected) {
      setSelectedCustomerIds(selectedCustomerIds.filter((id) => !allCurrentCustomerIds.includes(id)))
    } else {
      setSelectedCustomerIds(Array.from(new Set([...selectedCustomerIds, ...allCurrentCustomerIds])))
    }
  }

  function toggleSelectOneCustomer(id: string) {
    if (selectedCustomerIds.includes(id)) {
      setSelectedCustomerIds(selectedCustomerIds.filter((item) => item !== id))
    } else {
      setSelectedCustomerIds([...selectedCustomerIds, id])
    }
  }

  async function handleConfirmDeleteBulk() {
    if (selectedCustomerIds.length === 0) return
    setIsDeletingBulk(true)
    try {
      await bulkDeleteAdminCustomers(selectedCustomerIds)
      showToast(`Deleted ${selectedCustomerIds.length} customer(s) permanently from database.`, 'success')
      setSelectedCustomerIds([])
      setIsBulkDeleteModalOpen(false)
      reload()
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete customers.'), 'error')
    } finally {
      setIsDeletingBulk(false)
    }
  }

  function toggleSort(ascKey: CustomerListSort, descKey: CustomerListSort) {
    setPage(1)
    setSortBy((current) => (current === ascKey ? descKey : ascKey))
  }

  function getSortDirection(ascKey: CustomerListSort, descKey: CustomerListSort): 'asc' | 'desc' | null {
    if (sortBy === ascKey) return 'asc'
    if (sortBy === descKey) return 'desc'
    return null
  }

  return (
    <div className="space-y-5">
      {/* Clean Toolbar (matching Order Management UI) */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[28px]">
            Customers
          </h1>
          <p className="mt-0.5 text-sm text-text-muted">
            View registered customers, order counts, locations, and refill reminders.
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
              aria-label="Search customers"
              placeholder="Search name, phone, email..."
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
            onClick={handleRunAutoRefillCheck}
            disabled={runningRefillCheck}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-primary-dark/30 bg-primary-dark px-4 text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary disabled:opacity-60"
          >
            <BellRing className="size-3.5" aria-hidden="true" />
            <span>{runningRefillCheck ? 'Checking...' : 'Run Refill Check'}</span>
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Filter customers">
        {FILTER_TABS.map((tab) => {
          const isActive = statusFilter === tab.key
          const tabCount = counts?.[tab.countKey]
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setStatusFilter(tab.key)
                setPage(1)
                setSelectedCustomerIds([])
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                isActive
                  ? 'bg-primary-dark text-white shadow-card'
                  : 'border border-border bg-surface text-text-secondary hover:border-border-strong hover:text-text'
              }`}
            >
              <span>{tab.label}</span>
              {tabCount !== undefined && (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                    isActive ? 'bg-white/20 text-white' : 'bg-surface-muted text-text-muted'
                  }`}
                >
                  {tabCount}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Floating Bulk Selection Bar */}
      {selectedCustomerIds.length > 0 && (
        <div className="animate-auth-fade-up flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary-light bg-primary-subtle px-4 py-2.5">
          <span className="text-xs font-semibold text-primary-dark tabular-nums">
            {selectedCustomerIds.length} customer(s) selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCustomerIds([])}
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

      {error ? (
        <ErrorState message={getErrorMessage(error)} onRetry={reload} />
      ) : isLoading ? (
        <LoadingState label="Loading customers..." />
      ) : customers.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 shadow-card">
          <EmptyState
            icon={Users}
            title={search || statusFilter !== 'all' ? 'No customers match this filter' : 'No registered customers yet'}
            message={
              search || statusFilter !== 'all'
                ? 'Try clearing your search or switching to All Customers.'
                : 'Customers who create an account or place requests will appear here.'
            }
          />
        </div>
      ) : (
        <>
          {/* Desktop Floating-Row Sortable Table (identical style to Orders) */}
          <div className={viewMode === 'list' ? 'hidden lg:block' : 'hidden'}>
            <div className="overflow-visible">
              {/* Header Row */}
              <div className="grid grid-cols-[36px_1.25fr_1fr_1.4fr_1.05fr_0.75fr_0.95fr_52px] items-center gap-3 px-5 py-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={isAllCustomersSelected}
                    onChange={toggleSelectAllCustomers}
                    aria-label="Select all customers on this page"
                    className="size-4 cursor-pointer rounded border-border-strong text-primary-dark focus:ring-primary"
                  />
                </div>
                <SortableHeader
                  label="Customer Name"
                  direction={getSortDirection('name_asc', 'name_desc')}
                  onClick={() => toggleSort('name_asc', 'name_desc')}
                />
                <SortableHeader
                  label="Phone"
                  direction={getSortDirection('oldest', 'newest')}
                  onClick={() => toggleSort('oldest', 'newest')}
                />
                <span className="font-heading text-xs font-semibold tracking-wide text-text">
                  Email
                </span>
                <SortableHeader
                  label="Location"
                  direction={getSortDirection('location_asc', 'location_desc')}
                  onClick={() => toggleSort('location_asc', 'location_desc')}
                />
                <SortableHeader
                  label="Orders"
                  direction={getSortDirection('orders_asc', 'orders_desc')}
                  onClick={() => toggleSort('orders_asc', 'orders_desc')}
                />
                <SortableHeader
                  label="Status"
                  direction={getSortDirection('status_asc', 'status_desc')}
                  onClick={() => toggleSort('status_asc', 'status_desc')}
                />
                <span className="sr-only">Actions</span>
              </div>

              {/* Floating Rows */}
              <div className="space-y-1.5">
                {customers.map((c) => {
                  const badge = getCustomerStatusBadge(c)
                  const isSelected = selectedCustomerIds.includes(c.id)
                  const isRowElevated = activeMenuCustomerId === c.id

                  return (
                    <div
                      key={c.id}
                      className={`grid grid-cols-[36px_1.25fr_1fr_1.4fr_1.05fr_0.75fr_0.95fr_52px] items-center gap-3 rounded-xl border bg-surface px-5 py-4 transition-all duration-150 ${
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
                          onChange={() => toggleSelectOneCustomer(c.id)}
                          aria-label={`Select ${c.fullName}`}
                          className="size-4 cursor-pointer rounded border-border-strong text-primary-dark focus:ring-primary"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => openCustomerDetail(c)}
                        className="truncate text-left font-heading text-[13px] font-semibold text-text transition-colors hover:text-primary"
                      >
                        {c.fullName}
                      </button>

                      <span className="truncate text-[13px] text-text-secondary tabular-nums">
                        {c.phone}
                      </span>

                      <span className="truncate text-[13px] text-text-secondary">
                        {c.email || '—'}
                      </span>

                      <span className="truncate text-[13px] text-text-secondary">
                        {c.location || '—'}
                      </span>

                      <span className="truncate text-[13px] font-semibold text-text tabular-nums">
                        {c.orderCount}
                      </span>

                      <div>
                        <span
                          className={`inline-flex items-center justify-center rounded-md px-3 py-1.5 font-heading text-[11px] font-bold tracking-wider uppercase whitespace-nowrap ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <CustomerRowMenu
                        customerName={c.fullName}
                        phone={c.phone}
                        isActive={c.isActive}
                        isResettingPassword={isResettingPassword}
                        onOpenChange={(open) => setActiveMenuCustomerId(open ? c.id : null)}
                        onSendRefill={() => openRefillModal(c)}
                        onViewHistory={() => openCustomerDetail(c)}
                        onEdit={() => handleStartEdit(c)}
                        onResetPassword={() => handleResetPassword(c)}
                        onToggleActive={() => handleToggleCustomerActive(c)}
                        onDelete={() => handleStartDelete(c)}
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
            {customers.map((c) => {
              const badge = getCustomerStatusBadge(c)
              const isSelected = selectedCustomerIds.includes(c.id)

              return (
                <div
                  key={c.id}
                  className={`rounded-2xl border bg-surface p-4 shadow-card transition-colors ${
                    isSelected ? 'border-primary/50 bg-primary-subtle/20' : 'border-border'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-2.5">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectOneCustomer(c.id)}
                        aria-label={`Select ${c.fullName}`}
                        className="mt-0.5 size-4 shrink-0 cursor-pointer rounded border-border-strong text-primary-dark"
                      />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => openCustomerDetail(c)}
                          className="block truncate text-left font-heading text-sm font-bold text-text hover:text-primary"
                        >
                          {c.fullName}
                        </button>
                        <p className="mt-0.5 truncate text-xs text-text-muted tabular-nums">
                          {c.phone}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`inline-flex items-center rounded-md px-2.5 py-1 font-heading text-[10px] font-bold tracking-wider uppercase whitespace-nowrap ${badge.classes}`}
                      >
                        {badge.label}
                      </span>
                      <CustomerRowMenu
                        customerName={c.fullName}
                        phone={c.phone}
                        isActive={c.isActive}
                        isResettingPassword={isResettingPassword}
                        onSendRefill={() => openRefillModal(c)}
                        onViewHistory={() => openCustomerDetail(c)}
                        onEdit={() => handleStartEdit(c)}
                        onResetPassword={() => handleResetPassword(c)}
                        onToggleActive={() => handleToggleCustomerActive(c)}
                        onDelete={() => handleStartDelete(c)}
                      />
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 border-t border-border pt-3 text-xs">
                    <div className="min-w-0">
                      <p className="text-[11px] text-text-muted">Location</p>
                      <p className="truncate font-medium text-text-secondary">{c.location || '—'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-text-muted">Orders</p>
                      <p className="font-semibold text-text tabular-nums">{c.orderCount}</p>
                    </div>
                    {c.email && (
                      <div className="col-span-2 min-w-0">
                        <p className="text-[11px] text-text-muted">Email</p>
                        <p className="truncate text-text-secondary">{c.email}</p>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Bottom Numbered Pagination */}
          <NumberedPagination
            page={meta?.page ?? page}
            totalPages={meta?.totalPages ?? 1}
            totalItems={meta?.totalItems ?? customers.length}
            visibleCount={customers.length}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Edit Customer Modal */}
      <Modal
        isOpen={Boolean(editingCustomer)}
        onClose={() => {
          if (!savingEdit) setEditingCustomer(null)
        }}
        title={`Edit Customer: ${editingCustomer?.fullName || ''}`}
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <SecondaryButton onClick={() => setEditingCustomer(null)} disabled={savingEdit}>
              Cancel
            </SecondaryButton>
            <PrimaryButton onClick={handleSaveEdit} isLoading={savingEdit}>
              Save Changes
            </PrimaryButton>
          </div>
        }
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          {editError && (
            <div className="rounded-control bg-danger-subtle p-3 text-xs text-danger font-medium">
              {editError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-semibold text-text">
              Full Name <span className="text-danger">*</span>
            </label>
            <input
              type="text"
              required
              value={editForm.fullName}
              onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
              className={`h-10 ${controlClasses}`}
              placeholder="e.g. Ramesh Kumar"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-text">
              Mobile Number (10 digits) <span className="text-danger">*</span>
            </label>
            <input
              type="tel"
              required
              maxLength={10}
              value={editForm.phone}
              onChange={(e) =>
                setEditForm({ ...editForm, phone: e.target.value.replace(/\D/g, '') })
              }
              className={`h-10 ${controlClasses}`}
              placeholder="e.g. 9876543210"
            />
            <p className="mt-1 text-[11px] text-text-secondary">
              Must be exactly 10 digits used for login and WhatsApp billing.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-text">
              Email Address <span className="text-text-secondary font-normal">(optional)</span>
            </label>
            <input
              type="email"
              value={editForm.email}
              onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
              className={`h-10 ${controlClasses}`}
              placeholder="e.g. customer@example.com"
            />
          </div>

          <div className="pt-2">
            <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-semibold text-text">
              <input
                type="checkbox"
                checked={editForm.isActive}
                onChange={(e) => setEditForm({ ...editForm, isActive: e.target.checked })}
                className="size-4 rounded border-border text-primary focus:ring-primary"
              />
              <span>Account Active (Allowed to log in and place orders)</span>
            </label>
            {!editForm.isActive && (
              <p className="mt-1 text-[11px] text-danger">
                Deactivating will disconnect any active sessions for this customer.
              </p>
            )}
          </div>
        </form>
      </Modal>

      {/* Delete Customer Confirmation Modal */}
      <Modal
        isOpen={isBulkDeleteModalOpen}
        onClose={() => setIsBulkDeleteModalOpen(false)}
        title="Delete Selected Customers"
        footer={
          <div className="flex items-center justify-end gap-3">
            <SecondaryButton onClick={() => setIsBulkDeleteModalOpen(false)}>Cancel</SecondaryButton>
            <DangerButton onClick={handleConfirmDeleteBulk} isLoading={isDeletingBulk}>
              Yes, Delete {selectedCustomerIds.length} Customers
            </DangerButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-control border border-danger/30 bg-danger-subtle/30 p-3 text-xs text-danger">
            <AlertTriangle className="size-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Permanent Database Deletion</p>
              <p className="mt-0.5 text-text-secondary">
                Are you sure you want to permanently delete {selectedCustomerIds.length} selected customer(s) from MongoDB?
              </p>
            </div>
          </div>
          <p className="text-xs text-text-secondary">
            This will permanently remove the selected customers, their orders, and their stored prescriptions.
          </p>
        </div>
      </Modal>

      {/* Delete Customer Confirmation Modal */}
      <Modal
        isOpen={Boolean(deletingCustomer)}
        onClose={() => {
          if (!deleting) setDeletingCustomer(null)
        }}
        title="Delete Customer Account"
        footer={
          <div className="flex w-full items-center justify-end gap-2">
            <SecondaryButton onClick={() => setDeletingCustomer(null)} disabled={deleting}>
              Cancel
            </SecondaryButton>
            <DangerButton onClick={handleConfirmDelete} isLoading={deleting}>
              Delete Permanently
            </DangerButton>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-control border border-danger/30 bg-danger-subtle/30 p-3 text-xs text-danger">
            <AlertTriangle className="size-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Permanent Database Deletion</p>
              <p className="mt-0.5 text-text-secondary">
                Are you sure you want to delete customer{' '}
                <strong className="text-text font-semibold">{deletingCustomer?.fullName}</strong>?
              </p>
            </div>
          </div>

          <div className="rounded-control bg-surface-muted p-3 text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-text-secondary">Mobile:</span>
              <span className="font-semibold text-text">{deletingCustomer?.phone}</span>
            </div>
            {deletingCustomer?.email && (
              <div className="flex justify-between">
                <span className="text-text-secondary">Email:</span>
                <span className="font-semibold text-text">{deletingCustomer.email}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-text-secondary">Total Orders Placed:</span>
              <span className="font-semibold text-text">{deletingCustomer?.orderCount ?? 0}</span>
            </div>
          </div>

          <p className="text-xs text-text-secondary">
            This will permanently remove this customer, all their past orders, invoices, and prescription images from MongoDB Atlas. This action cannot be reversed.
          </p>
        </div>
      </Modal>

      {/* Customer Full History Modal */}
      <Modal
        isOpen={Boolean(selectedCustomerId)}
        onClose={() => {
          setSelectedCustomerId(null)
          setCustomerDetail(null)
        }}
        title="Customer Record & History"
        footer={
          <SecondaryButton onClick={() => setSelectedCustomerId(null)}>
            Close
          </SecondaryButton>
        }
      >
        {loadingDetail || !customerDetail ? (
          <LoadingState label="Loading customer details..." />
        ) : (
          <div className="space-y-5 max-h-[70vh] overflow-y-auto pr-1">
            {/* Customer Summary */}
            <div className="rounded-control bg-surface-muted p-4 space-y-1 text-xs">
              <h4 className="font-heading font-bold text-sm text-text">
                {customerDetail.customer.fullName}
              </h4>
              <p className="text-text-secondary">📱 Mobile: {customerDetail.customer.phone}</p>
              {customerDetail.customer.email && (
                <p className="text-text-secondary">✉️ Email: {customerDetail.customer.email}</p>
              )}
              <p className="text-text-secondary">
                Joined on {formatDate(customerDetail.customer.createdAt)}
              </p>
            </div>

            {/* Saved Addresses */}
            <div>
              <h5 className="font-semibold text-xs text-text mb-2">Saved Addresses</h5>
              {customerDetail.customer.addresses && customerDetail.customer.addresses.length > 0 ? (
                <div className="space-y-2">
                  {customerDetail.customer.addresses.map((addr) => (
                    <div key={addr.id} className="rounded-control border border-border p-2.5 text-xs">
                      <div className="flex items-center justify-between font-semibold text-text">
                        <span>{addr.label || 'Address'}</span>
                        {addr.isDefault && <StatusBadge tone="success">Default</StatusBadge>}
                      </div>
                      <p className="mt-1 text-text-secondary">{addr.fullAddress}</p>
                      <p className="text-text-secondary">
                        {addr.area}, {addr.city} {addr.pincode}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs italic text-text-secondary">No saved addresses.</p>
              )}
            </div>

            {/* Past Orders */}
            <div>
              <h5 className="font-semibold text-xs text-text mb-2">
                Order History ({customerDetail.orders.length})
              </h5>
              {customerDetail.orders.length > 0 ? (
                <div className="divide-y divide-border rounded-control border border-border">
                  {customerDetail.orders.map((o) => (
                    <div key={o.id} className="p-3 text-xs flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-text">{o.orderNumber}</div>
                        <div className="text-[11px] text-text-secondary">
                          {formatDateTime(o.createdAt)}
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge tone={ORDER_STATUS_DISPLAY[o.status]?.tone ?? 'neutral'}>
                          {ORDER_STATUS_DISPLAY[o.status]?.label ?? o.status}
                        </StatusBadge>
                        <Link
                          to={`/admin/orders/${o.id}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          View →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs italic text-text-secondary">No orders placed yet.</p>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Monthly Medicine Refill Reminder Modal */}
      <Modal
        isOpen={Boolean(refillCustomer)}
        onClose={() => setRefillCustomer(null)}
        title="Send Monthly Medicine Refill Reminder"
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2">
            <SecondaryButton onClick={handleCopyMessage} icon={isCopied ? Check : Copy}>
              {isCopied ? 'Copied!' : 'Copy Text'}
            </SecondaryButton>
            <div className="flex flex-wrap items-center gap-2">
              <SecondaryButton onClick={() => setRefillCustomer(null)}>Close</SecondaryButton>
              {refillCustomer?.email && (
                <PrimaryButton
                  icon={Mail}
                  onClick={handleSendRefillEmail}
                  isLoading={sendingRefillEmail}
                >
                  {sendingRefillEmail ? 'Sending...' : 'Send Email'}
                </PrimaryButton>
              )}
              {isWhatsAppApiReady && (
                <PrimaryButton
                  icon={MessageCircle}
                  onClick={handleSendRefillWhatsAppApi}
                  isLoading={sendingRefillWhatsApp}
                >
                  {sendingRefillWhatsApp ? 'Sending...' : 'Auto WhatsApp'}
                </PrimaryButton>
              )}
              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-control bg-[#25D366] hover:bg-[#20ba59] px-4 py-2 text-xs font-semibold text-white shadow-sm transition"
              >
                <MessageCircle className="size-4" />
                <span>{isWhatsAppApiReady ? 'Open wa.me' : 'Open in WhatsApp'}</span>
              </button>
            </div>
          </div>
        }
      >
        {loadingRefillData ? (
          <LoadingState label="Preparing refill reminder..." />
        ) : refillCustomer ? (
          <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
            {/* Customer Summary Card */}
            <div className="rounded-control bg-surface-muted/70 p-3.5 text-xs flex flex-wrap items-center justify-between gap-3 border border-border">
              <div>
                <span className="font-heading font-bold text-sm text-text">
                  {refillCustomer.fullName}
                </span>
                <p className="text-text-secondary mt-0.5">📱 Mobile: {refillCustomer.phone}</p>
              </div>
              <div className="text-right">
                <span className="text-[11px] text-text-secondary">Last Order Date:</span>
                <p className="font-semibold text-text">
                  {refillCustomer.lastOrderAt ? formatDateTime(refillCustomer.lastOrderAt) : 'No past orders'}
                </p>
              </div>
            </div>

            {/* Medicine details input to customize if needed */}
            <div>
              <label className="block text-xs font-semibold text-text mb-1">
                Purchased Medicine(s) to Remind:
              </label>
              <input
                type="text"
                value={refillMedicines}
                onChange={(e) => setRefillMedicines(e.target.value)}
                placeholder="e.g. Dolo – 10 Tablets"
                className={`h-10 ${controlClasses}`}
              />
              <p className="mt-1 text-[11px] text-text-secondary">
                Auto-extracted from customer's latest order. You can edit or add items if needed.
              </p>
            </div>

            {/* Store Helpline Number */}
            <div>
              <label className="block text-xs font-semibold text-text mb-1">
                Store Helpline Number:
              </label>
              <input
                type="text"
                value={storePhone}
                onChange={(e) => setStorePhone(e.target.value)}
                placeholder="e.g. 9876543210"
                className={`h-10 ${controlClasses}`}
              />
            </div>

            {/* Bilingual Message Preview Box */}
            <div>
              <label className="block text-xs font-semibold text-text mb-1.5 flex items-center justify-between">
                <span>WhatsApp Message Preview (Bilingual Gujarati & English):</span>
                <span className="text-[11px] text-text-secondary font-normal">
                  Exact template with sacred blessings
                </span>
              </label>
              <div className="rounded-control border border-[#25D366]/40 bg-[#f0fdf4] p-4 text-xs font-sans text-text whitespace-pre-wrap leading-relaxed shadow-inner">
                {buildRefillMessage(refillCustomer.fullName, refillMedicines, storePhone)}
              </div>
            </div>

            <div className="rounded-control bg-surface-muted/50 p-3 text-[11px] text-text-secondary flex items-start gap-2 border border-border">
              <span className="text-primary font-bold">ℹ️ Tip:</span>
              <span>
                When the customer replies <strong>"YES"</strong> on WhatsApp, you can repeat their order or review any new medicines they requested. If they want to add new medicines or send a prescription photo, they can reply directly on WhatsApp.
              </span>
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Customer Temporary Password Modal */}
      <Modal
        isOpen={Boolean(resettingCustomer && tempPassword)}
        onClose={() => {
          setResettingCustomer(null)
          setTempPassword(null)
        }}
        title={`New Temporary Password: ${resettingCustomer?.fullName || ''}`}
        footer={
          <div className="flex w-full items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleSendPasswordWhatsApp}
              className="inline-flex items-center gap-1.5 rounded-control bg-[#25D366] hover:bg-[#20ba59] px-4 py-2 text-xs font-semibold text-white shadow-sm transition"
            >
              <MessageCircle className="size-4" />
              <span>Send via WhatsApp</span>
            </button>
            <PrimaryButton
              onClick={() => {
                setResettingCustomer(null)
                setTempPassword(null)
              }}
            >
              Done
            </PrimaryButton>
          </div>
        }
      >
        {resettingCustomer && tempPassword ? (
          <div className="space-y-4">
            <p className="text-xs text-text-secondary">
              A temporary password has been set for <strong>{resettingCustomer.fullName}</strong>. They will be required
              to choose their own permanent password upon logging in.
            </p>

            <div className="rounded-control bg-surface-muted p-4 border border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-text-secondary font-medium">Customer Mobile:</span>
                <span className="text-sm font-semibold text-text">{resettingCustomer.phone}</span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-border">
                <span className="text-xs text-text-secondary font-medium">Temporary Password:</span>
                <div className="flex items-center gap-2">
                  <code className="text-base font-mono font-bold text-primary bg-surface px-2.5 py-1 rounded border border-border">
                    {tempPassword}
                  </code>
                  <SecondaryButton
                    type="button"
                    onClick={handleCopyPassword}
                    icon={isPasswordCopied ? Check : Copy}
                    className="text-xs py-1 px-2"
                  >
                    {isPasswordCopied ? 'Copied' : 'Copy'}
                  </SecondaryButton>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-text-secondary">
              Click <strong>Send via WhatsApp</strong> to immediately send the temporary login credentials directly to the customer's phone.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
