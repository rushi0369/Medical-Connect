import { Bike, Hash, Mail, MapPin, Pencil, Phone, Plus, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { EmptyState } from '../../components/ui/EmptyState'
import { useAuth } from '../../hooks/useAuth'
import { ROLE_LABEL } from '../../routes/navigation'
import type { SavedAddress } from '../../types/user'
import { initialsOf } from '../../utils/format'
import { EditProfileModal } from './EditProfileModal'

function AddressCard({ address }: { address: SavedAddress }) {
  return (
    <li className="rounded-xl border border-border bg-background/50 p-4 transition-colors hover:border-border-strong">
      <div className="flex flex-wrap items-center gap-2">
        <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="font-heading text-sm font-bold text-text">{address.label}</span>
        {address.isDefault && (
          <span className="rounded-full bg-primary-subtle px-2.5 py-0.5 text-[10px] font-bold text-success ring-1 ring-primary-light">
            Default
          </span>
        )}
      </div>
      <p className="mt-2 text-xs leading-relaxed text-text">{address.fullAddress}</p>
      <p className="mt-0.5 text-xs text-text-secondary">
        {address.area}, {address.city}, {address.state} - {address.pincode}
      </p>
      {address.deliveryInstructions && (
        <p className="mt-2 rounded-lg bg-primary-subtle/60 px-2.5 py-1.5 text-[11px] text-text-secondary">
          <span className="font-semibold text-primary-dark">Note:</span> {address.deliveryInstructions}
        </p>
      )}
    </li>
  )
}

/** Clean profile page for all roles — password change form intentionally removed per user request. */
export default function AccountPage({ title }: { title: string }) {
  const { user } = useAuth()
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  if (!user) return null

  const isCustomer = user.role === 'CUSTOMER'

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-text sm:text-[28px]">
          {title}
        </h1>
        <p className="mt-0.5 text-sm text-text-muted">
          {isCustomer
            ? 'Manage your personal details and saved delivery addresses.'
            : 'View your account profile and contact information.'}
        </p>
      </div>

      <div className={`grid items-start gap-6 ${isCustomer ? 'lg:grid-cols-12' : 'max-w-xl'}`}>
        {/* Account Details Card */}
        <section
          className={`rounded-2xl border border-border bg-surface p-6 shadow-card ${
            isCustomer ? 'lg:col-span-5' : ''
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-subtle font-heading text-lg font-bold text-primary-dark ring-1 ring-primary-light">
                {initialsOf(user.fullName)}
              </span>
              <div className="min-w-0">
                <h2 className="truncate font-heading text-base font-bold text-text">
                  {user.fullName}
                </h2>
                <span className="mt-1 inline-flex rounded-full bg-primary-subtle px-2.5 py-0.5 text-[11px] font-bold text-primary-dark">
                  {ROLE_LABEL[user.role]}
                </span>
              </div>
            </div>

            {isCustomer && (
              <button
                type="button"
                onClick={() => setIsEditModalOpen(true)}
                className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-border-strong bg-surface px-3 text-xs font-semibold text-text transition-colors hover:bg-surface-muted"
              >
                <Pencil className="size-3.5 text-primary-dark" aria-hidden="true" />
                Edit Profile
              </button>
            )}
          </div>

          <div className="my-5 border-t border-border" />

          <dl className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-primary">
                <Phone className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-text-muted">Mobile Number</dt>
                <dd className="text-sm font-semibold text-text tabular-nums">{user.phone}</dd>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-primary">
                <Mail className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dt className="text-[11px] font-medium text-text-muted">Email Address</dt>
                <dd className="truncate text-sm font-semibold text-text">
                  {user.email ?? 'Not added'}
                </dd>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-primary">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <div>
                <dt className="text-[11px] font-medium text-text-muted">Account Status</dt>
                <dd className="mt-0.5">
                  <span className="inline-flex rounded-full bg-primary-subtle px-2.5 py-0.5 text-[11px] font-bold text-success">
                    Active &amp; Verified
                  </span>
                </dd>
              </div>
            </div>

            {user.riderProfile && (
              <>
                <div className="flex items-center gap-3 border-t border-border pt-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-primary">
                    <Hash className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <dt className="text-[11px] font-medium text-text-muted">Rider ID</dt>
                    <dd className="font-mono text-sm font-semibold text-text">
                      {user.riderProfile.riderId}
                    </dd>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-background text-primary">
                    <Bike className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <dt className="text-[11px] font-medium text-text-muted">Vehicle Number</dt>
                    <dd className="text-sm font-semibold text-text tabular-nums">
                      {user.riderProfile.vehicleNumber ?? 'Not added'}
                    </dd>
                  </div>
                </div>
              </>
            )}
          </dl>
        </section>

        {/* Saved Addresses Card (Customer only) */}
        {isCustomer && (
          <section className="rounded-2xl border border-border bg-surface p-6 shadow-card lg:col-span-7">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-base font-bold text-text">Saved Addresses</h2>
                <p className="mt-0.5 text-xs text-text-muted">
                  Addresses ready for fast medicine delivery.
                </p>
              </div>
              <Link
                to="/customer/addresses"
                className="shrink-0 text-xs font-semibold text-primary hover:underline"
              >
                Manage Addresses →
              </Link>
            </div>

            {user.addresses?.length ? (
              <ul className="space-y-3">
                {user.addresses.map((address) => (
                  <AddressCard key={address.id} address={address} />
                ))}
              </ul>
            ) : (
              <EmptyState icon={MapPin} title="No saved addresses yet" />
            )}

            <Link
              to="/customer/addresses"
              className="mt-4 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-border-strong bg-background/50 text-xs font-semibold text-primary-dark transition-colors hover:border-primary hover:bg-primary-subtle/60"
            >
              <Plus className="size-4" aria-hidden="true" />
              Add Another Address
            </Link>
          </section>
        )}
      </div>

      {isEditModalOpen && (
        <EditProfileModal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} />
      )}
    </div>
  )
}
