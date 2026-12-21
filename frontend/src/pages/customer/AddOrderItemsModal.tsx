import { Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Modal } from '../../components/ui/Modal'
import { useToast } from '../../hooks/useToast'
import { addItemsToCustomerOrder } from '../../services/customer.service'
import { getErrorMessage } from '../../utils/apiError'

interface AddOrderItemsModalProps {
  orderId: string | null
  orderNumber: string
  existingItems?: { description: string; quantity: number }[]
  onClose: () => void
  onAdded: () => void
}

const INPUT_BASE =
  'h-10 rounded-[10px] border border-border-strong bg-surface px-3 text-sm text-text placeholder:text-text-muted transition-colors focus:border-primary-dark focus:outline-none focus:ring-2 focus:ring-primary/20'

export function AddOrderItemsModal({
  orderId,
  orderNumber,
  existingItems,
  onClose,
  onAdded,
}: AddOrderItemsModalProps) {
  const showToast = useToast()
  const [rows, setRows] = useState<{ description: string; quantity: number }[]>([
    { description: '', quantity: 1 },
  ])
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleClose() {
    if (isSaving) return
    setRows([{ description: '', quantity: 1 }])
    setError(null)
    onClose()
  }

  function addRow() {
    setRows([...rows, { description: '', quantity: 1 }])
  }

  function updateRow(index: number, changes: Partial<{ description: string; quantity: number }>) {
    const next = [...rows]
    next[index] = { ...next[index], ...changes }
    setRows(next)
    setError(null)
  }

  function removeRow(index: number) {
    setRows(rows.filter((_, i) => i !== index))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!orderId) return

    const valid = rows
      .map((r) => ({ description: r.description.trim(), quantity: Math.max(1, r.quantity || 1) }))
      .filter((r) => r.description.length > 0)

    if (valid.length === 0) {
      setError('Enter at least one medicine name.')
      return
    }

    setIsSaving(true)
    setError(null)
    try {
      await addItemsToCustomerOrder(orderId, valid)
      showToast(`Added ${valid.length} medicine(s) to #${orderNumber}.`, 'success')
      setRows([{ description: '', quantity: 1 }])
      onAdded()
      onClose()
    } catch (err) {
      setError(getErrorMessage(err, 'Could not add medicines to this order.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Modal
      isOpen={Boolean(orderId)}
      onClose={handleClose}
      title={`Add Medicine to #${orderNumber}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-xs text-text-muted">
          Your order is still waiting for store review — add extra medicines right here without placing a new order.
        </p>

        {existingItems && existingItems.length > 0 && (
          <div className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-text-secondary">Already requested: </span>
            <span className="text-text">
              {existingItems.map((i) => `${i.description} ×${i.quantity}`).join(', ')}
            </span>
          </div>
        )}

        {error && (
          <p role="alert" className="rounded-xl bg-danger-subtle px-3 py-2 text-xs font-medium text-danger-text">
            {error}
          </p>
        )}

        <div className="space-y-2.5">
          {rows.map((row, idx) => (
            <div key={idx} className="grid grid-cols-[minmax(0,1fr)_72px_36px] items-center gap-2">
              <input
                placeholder="e.g. Dolo 650mg Tablet"
                aria-label={`Medicine name ${idx + 1}`}
                value={row.description}
                onChange={(e) => updateRow(idx, { description: e.target.value })}
                className={`${INPUT_BASE} w-full`}
                maxLength={200}
                required
              />
              <input
                type="number"
                min={1}
                max={999}
                aria-label={`Quantity ${idx + 1}`}
                value={row.quantity}
                onChange={(e) =>
                  updateRow(idx, { quantity: Math.max(1, parseInt(e.target.value, 10) || 1) })
                }
                className={`${INPUT_BASE} w-full px-2 text-center font-semibold tabular-nums`}
                required
              />
              {rows.length > 1 ? (
                <button
                  type="button"
                  onClick={() => removeRow(idx)}
                  aria-label={`Remove row ${idx + 1}`}
                  className="inline-flex size-9 items-center justify-center rounded-lg text-text-muted transition-colors hover:bg-danger-subtle hover:text-danger-text"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                </button>
              ) : (
                <span />
              )}
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addRow}
          className="flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] border border-dashed border-border-strong bg-background/50 text-xs font-semibold text-primary-dark transition-colors hover:border-primary hover:bg-primary-subtle/60"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          Add Another Row
        </button>

        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-3">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSaving}
            className="inline-flex h-10 items-center justify-center rounded-[10px] border border-border-strong bg-surface px-4 font-heading text-xs font-semibold text-text-secondary transition-colors hover:bg-surface-muted"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-[10px] bg-primary-dark px-4 font-heading text-xs font-semibold text-white shadow-card transition-colors hover:bg-primary disabled:opacity-60"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            {isSaving ? 'Adding...' : 'Add to Order'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
