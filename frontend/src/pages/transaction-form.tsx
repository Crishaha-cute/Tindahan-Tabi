import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Barcode, Filter, Package, Plus, Trash2, User, X } from 'lucide-react'
import api from '../api/axios'
import { apiProblem, recordTransaction } from '../api/ledger'
import BarcodeScannerModal from '../components/barcode-scanner-modal'
import { useNotice } from '../components/ledger-context'
import { ErrorState, Pagination, Skeleton } from '../components/ledger-ui'
import { useDebounced, useLedgerQuery } from '../hooks/use-ledger-query'
import type {
  Customer,
  Page,
  Product,
  Result,
  TransactionInput,
  TransactionType,
} from '../types/ledger'
import { calendarDate, money, previewCents } from '../utils/format'

function CustomerPicker({
  onSelect,
  payment,
}: {
  onSelect: (id: string) => void
  payment: boolean
}) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<'name' | 'balance' | 'date'>('name')
  const [order, setOrder] = useState<'asc' | 'desc'>('asc')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [page, setPage] = useState(1)
  const hasActiveFilters = sort !== 'name' || order !== 'asc' || Boolean(dateFrom) || Boolean(dateTo)
  const term = useDebounced(search)
  const params = new URLSearchParams({
    search: term,
    status: payment ? 'all' : 'active',
    sort,
    order,
    page: String(page),
  })
  if (dateFrom) params.set('date_from', dateFrom)
  if (dateTo) params.set('date_to', dateTo)
  const query = useLedgerQuery<Page<Customer>>(
    `/api/customers?${params}`,
  )
  return (
    <section className="ledger-card">
      <div className="ledger-pick-header">
        <h2>Select customer</h2>
        {!payment && (
          <Link className="ledger-button" to="/customers/new">
            <Plus size={16} aria-hidden="true" />
            Add Customer
          </Link>
        )}
      </div>
      <div className="ledger-field">
        <label htmlFor="customer-picker-search">Search name or phone</label>
        <div className="ledger-pick-search-row">
          <button
            type="button"
            className={`ledger-pick-filter-btn ${hasActiveFilters ? 'active' : ''}`}
            onClick={() => setShowFilters(true)}
            title="Filters"
            aria-label="Open filters"
            aria-expanded={showFilters}
            aria-controls="customer-filter-modal"
          >
            <Filter size={18} />
          </button>
          <input
            id="customer-picker-search"
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
            placeholder="Find a customer"
          />
        </div>
      </div>
      {showFilters && (
        <div
          className="ledger-filter-modal-backdrop"
          onClick={() => setShowFilters(false)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') setShowFilters(false)
          }}
        >
          <div
            id="customer-filter-modal"
            className="ledger-filter-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-filter-modal-title"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="ledger-filter-modal-header">
              <div className="ledger-filter-modal-title-wrap">
                <Filter size={18} aria-hidden="true" />
                <h3 id="customer-filter-modal-title">Filter Customers</h3>
              </div>
              <button
                type="button"
                className="ledger-filter-modal-close"
                onClick={() => setShowFilters(false)}
                aria-label="Close filters"
              >
                <X size={18} />
              </button>
            </div>
            <div className="ledger-filter-modal-body">
              <label className="ledger-pick-filter">
                <span>Sort</span>
                <select
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value as 'name' | 'balance' | 'date')
                    setPage(1)
                  }}
                >
                  <option value="name">Name</option>
                  <option value="balance">Balance</option>
                  <option value="date">Date</option>
                </select>
              </label>
              <label className="ledger-pick-filter">
                <span>Order</span>
                <select
                  value={order}
                  onChange={(event) => {
                    setOrder(event.target.value as 'asc' | 'desc')
                    setPage(1)
                  }}
                >
                  <option value="asc">Ascending</option>
                  <option value="desc">Descending</option>
                </select>
              </label>
              <label className="ledger-pick-filter">
                <span>From</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(event) => {
                    setDateFrom(event.target.value)
                    setPage(1)
                  }}
                />
              </label>
              <label className="ledger-pick-filter">
                <span>To</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(event) => {
                    setDateTo(event.target.value)
                    setPage(1)
                  }}
                />
              </label>
            </div>
            <div className="ledger-filter-modal-footer">
              <button
                type="button"
                className="ledger-pick-clear"
                onClick={() => {
                  setSort('name')
                  setOrder('asc')
                  setDateFrom('')
                  setDateTo('')
                  setPage(1)
                }}
              >
                Reset
              </button>
              <button
                type="button"
                className="ledger-button"
                onClick={() => setShowFilters(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
      {query.loading ? (
        <Skeleton />
      ) : query.error ? (
        <ErrorState message={query.error} retry={query.refresh} />
      ) : (
        query.data && (
          <>
            {query.data.data.length ? (
              <ul className="ledger-pick-list">
                {query.data.data.map((customer) => (
                  <li key={customer.id}>
                    <button onClick={() => onSelect(String(customer.id))}>
                      <span className="ledger-pick-customer">
                        <span className="ledger-pick-avatar" aria-hidden="true">
                          <User size={18} />
                        </span>
                        <span className="ledger-pick-name">
                          {customer.name}
                          {customer.archived_at && <small> · Archived</small>}
                        </span>
                      </span>
                      <strong>{money(customer.outstanding_balance)}</strong>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ledger-empty">
                No customers found.{' '}
                <Link to="/customers/new">Add Customer</Link>
              </p>
            )}
            <Pagination meta={query.data.meta} onPage={setPage} />
          </>
        )
      )}
    </section>
  )
}

function EntryForm({
  customer,
  type,
}: {
  customer: Customer
  type: TransactionType
}) {
  const payment = type === 'PAYMENT'
  const navigate = useNavigate()
  const notify = useNotice()
  const [amount, setAmount] = useState('')
  const [entryMode, setEntryMode] = useState<'amount' | 'items'>('amount')
  const [items, setItems] = useState<
    Array<{
      key: number
      productId: number
      sku: string
      name: string
      unit: string
      quantity: string
      unitPrice: string
      stock: number
      imageUrl?: string | null
    }>
  >([])
  const [scannerOpen, setScannerOpen] = useState(false)
  const [scanLookupBusy, setScanLookupBusy] = useState(false)
  const [scanError, setScanError] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [notes, setNotes] = useState('')
  const [creditLimitOverride, setCreditLimitOverride] = useState(false)
  const [creditLimitReason, setCreditLimitReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const inFlight = useRef(false)
  const request = useRef<{ fingerprint: string; id: string } | null>(null)
  const confirmation = useRef<HTMLDialogElement>(null)
  const itemCents = items.reduce((total, item) => {
    const quantity = /^\d{1,6}$/.test(item.quantity) ? Number(item.quantity) : 0
    return total + previewCents(item.unitPrice) * quantity
  }, 0)
  const cents = !payment && entryMode === 'items' ? itemCents : previewCents(amount)
  const balance = previewCents(customer.outstanding_balance)
  const creditLimit = customer.credit_limit ? previewCents(customer.credit_limit) : null
  const balanceAfterUtang = balance + cents
  const exceedsCreditLimit = !payment && creditLimit !== null && balanceAfterUtang > creditLimit
  const blocked = payment ? balance === 0 : !!customer.archived_at
  const validItems = items.length > 0 && items.every((item) => {
    const quantity = Number(item.quantity)
    return Boolean(item.name.trim()) &&
      /^\d{1,6}$/.test(item.quantity) &&
      quantity >= 1 &&
      quantity <= item.stock &&
      previewCents(item.unitPrice) > 0
  })
  const canRecord = !blocked &&
    cents > 0 &&
    (!payment || cents <= balance) &&
    (!exceedsCreditLimit || (creditLimitOverride && creditLimitReason.trim().length > 0)) &&
    (payment || entryMode === 'amount' || validItems)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current || !canRecord) return
    confirmation.current?.showModal()
  }

  async function saveTransaction() {
    if (inFlight.current || !canRecord) return
    inFlight.current = true
    confirmation.current?.close()
    setBusy(true)
    setError('')
    setErrors({})
    const payload = {
      customer_id: customer.id,
      type,
      notes,
      ...(!payment && exceedsCreditLimit
        ? {
            credit_limit_override: creditLimitOverride,
            credit_limit_override_reason: creditLimitReason.trim(),
          }
        : {}),
      ...(payment || entryMode === 'amount'
        ? { amount }
        : {
            items: items.map((item) => ({
              product_id: item.productId,
              name: item.name.trim(),
              quantity: Number(item.quantity),
              unit_price: item.unitPrice,
            })),
          }),
      ...(!payment ? { due_date: dueDate || null } : {}),
    }
    const fingerprint = JSON.stringify(payload)
    if (request.current?.fingerprint !== fingerprint)
      request.current = { fingerprint, id: crypto.randomUUID() }
    try {
      const result = await recordTransaction({
        ...payload,
        request_id: request.current.id,
      } as TransactionInput)
      notify({
        type: 'success',
        title: payment ? 'Payment Recorded' : 'Utang Recorded',
        message: payment
          ? `${money(result.data.amount)} payment received from ${customer.name}.`
          : `${money(result.data.amount)} was added to ${customer.name}.`,
      })
      navigate(`/customers/${customer.id}`, { replace: true })
    } catch (caught) {
      const problem = apiProblem(caught)
      if (problem.unauthenticated) navigate('/login', { replace: true })
      setError(problem.message)
      setErrors(problem.fields)
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }

  function updateItemQuantity(key: number, value: string) {
    setItems((current) => current.map((item) => item.key === key ? { ...item, quantity: value } : item))
    setErrors((current) => ({ ...current, items: '' }))
  }

  async function handleBarcodeDetected(rawCode: string) {
    const code = rawCode.trim()
    if (!code) return

    setScanLookupBusy(true)
    setScanError('')
    setErrors((current) => ({ ...current, items: '' }))

    try {
      const { data } = await api.get<Page<Product>>('/api/products', {
        params: { search: code, status: 'active', page: 1 },
      })

      const normalized = code.toLowerCase()
      const matched =
        data.data.find((product) => product.sku?.trim().toLowerCase() === normalized) ??
        (data.data.length === 1 ? data.data[0] : undefined)

      if (!matched) {
        setScanError(`No active product found with barcode "${code}". Make sure the product is saved with this SKU/barcode.`)
        return
      }

      if (previewCents(matched.price) <= 0) {
        setScanError(`"${matched.name}" has a price of ₱0.00. Please set its price in Products first.`)
        return
      }

      if (matched.stock <= 0) {
        setScanError(`"${matched.name}" is out of stock (0 ${matched.unit} left).`)
        return
      }

      setItems((current) => {
        const existing = current.find((entry) => entry.productId === matched.id)
        if (existing) {
          const currentQty = Number(existing.quantity) || 0
          if (currentQty >= matched.stock) {
            setScanError(`Only ${matched.stock} ${matched.unit} available for "${matched.name}".`)
            return current
          }
          return current.map((entry) =>
            entry.productId === matched.id
              ? { ...entry, quantity: String(currentQty + 1), stock: matched.stock, imageUrl: matched.image_url }
              : entry,
          )
        }

        const nextKey = Math.max(0, ...current.map((entry) => entry.key)) + 1
        return [
          ...current,
          {
            key: nextKey,
            productId: matched.id,
            sku: matched.sku ?? code,
            name: matched.name,
            unit: matched.unit,
            quantity: '1',
            unitPrice: matched.price,
            stock: matched.stock,
            imageUrl: matched.image_url,
          },
        ]
      })
    } catch (caught) {
      const problem = apiProblem(caught)
      if (problem.unauthenticated) {
        navigate('/login', { replace: true })
        return
      }
      setScanError(problem.message)
    } finally {
      setScanLookupBusy(false)
    }
  }

  return (
    <>
      <form className="ledger-card ledger-form transaction-entry" onSubmit={submit} aria-busy={busy}>
        <div className="transaction-customer">
          <div className="transaction-customer__info">
            <span className="ledger-pick-avatar ledger-pick-avatar--lg" aria-hidden="true">
              <User size={20} />
            </span>
            <div>
              <p className="dashboard__eyebrow">Customer</p>
              <h2>{customer.name}</h2>
            </div>
          </div>
          <div className="transaction-customer__balance">
            <span>Current balance</span>
            <strong>{money(customer.outstanding_balance)}</strong>
          </div>
        </div>
          {!payment && creditLimit !== null && (
            <div className="ledger-review" aria-label="Credit limit summary">
              <div><span>Credit limit</span><strong>{money(creditLimit / 100)}</strong></div>
              <div><span>Available credit</span><strong>{money(Math.max(0, creditLimit - balance) / 100)}</strong></div>
            </div>
          )}
          {!payment && exceedsCreditLimit && (
            <fieldset className="ledger-line-item">
              <legend>Credit limit exception</legend>
              <p className="ledger-field-error" role="alert">
                This utang will exceed {customer.name}’s credit limit.
              </p>
              <label className="ledger-field">
                <input
                  type="checkbox"
                  checked={creditLimitOverride}
                  onChange={(event) => setCreditLimitOverride(event.target.checked)}
                  disabled={busy}
                />
                {' '}Authorize this exception
              </label>
              <label className="ledger-field">
                Reason for exception
                <textarea
                  value={creditLimitReason}
                  onChange={(event) => setCreditLimitReason(event.target.value)}
                  maxLength={500}
                  rows={3}
                  disabled={busy || !creditLimitOverride}
                  required={creditLimitOverride}
                  placeholder="Explain why this utang is allowed"
                />
              </label>
            </fieldset>
          )}
        {blocked && (
          <p className="ledger-error" role="alert">
            {payment
              ? 'This customer has no outstanding balance to pay.'
              : 'Archived customers cannot receive new utang.'}
          </p>
        )}

        {!payment && (
          <div className="entry-mode" role="group" aria-label="Utang entry type">
            <button type="button" className={entryMode === 'amount' ? 'is-selected' : ''} aria-pressed={entryMode === 'amount'} onClick={() => setEntryMode('amount')}>
              Enter total
            </button>
            <button type="button" className={entryMode === 'items' ? 'is-selected' : ''} aria-pressed={entryMode === 'items'} onClick={() => setEntryMode('items')}>
              Itemized purchase
            </button>
          </div>
        )}

        {!payment && entryMode === 'items' ? (
          <section className="entry-items" aria-labelledby="entry-items-title">
            <div className="entry-items__heading">
              <div>
                <h3 id="entry-items-title">Purchase items</h3>
                <p>Scan a product barcode to load its details automatically.</p>
              </div>
              <button
                className="ledger-button ledger-button--secondary"
                type="button"
                onClick={() => {
                  setScanError('')
                  setScannerOpen(true)
                }}
                disabled={busy || blocked || scanLookupBusy}
              >
                <Barcode size={16} aria-hidden="true" />{' '}
                {scanLookupBusy ? 'Looking up…' : 'Scan Barcode'}
              </button>
            </div>
            {scanError && (
              <p className="ledger-field-error" role="alert">
                {scanError}
              </p>
            )}
            {items.length === 0 ? (
              <p className="ledger-empty">
                No items scanned yet. Click <strong>Scan Barcode</strong> to add products.
              </p>
            ) : (
              items.map((item, index) => {
                const quantity = /^\d{1,6}$/.test(item.quantity) ? Number(item.quantity) : 0
                const subtotal = previewCents(item.unitPrice) * quantity
                return (
                  <fieldset className="ledger-line-item" key={item.key}>
                    <legend>Item {index + 1}</legend>
                    <div className="ledger-review" aria-label="Scanned product details">
                      <div>
                        <span>Product</span>
                        <strong className="ledger-item-row">
                          {item.imageUrl ? (
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="ledger-item-thumb"
                              loading="lazy"
                            />
                          ) : (
                            <span className="ledger-item-thumb ledger-item-thumb--empty" aria-hidden="true">
                              <Package size={16} />
                            </span>
                          )}
                          <span>{item.name}</span>
                        </strong>
                      </div>
                      <div>
                        <span>Barcode / SKU</span>
                        <strong>{item.sku}</strong>
                      </div>
                      <div>
                        <span>Unit price</span>
                        <strong>
                          {money(item.unitPrice)} / {item.unit}
                        </strong>
                      </div>
                      <div>
                        <span>Available stock</span>
                        <strong>
                          {item.stock} {item.unit}
                        </strong>
                      </div>
                    </div>
                    <div className="ledger-line-item__fields">
                      <label className="ledger-field">
                        Quantity ({item.unit})
                        <input
                          type="number"
                          min="1"
                          max={item.stock}
                          step="1"
                          value={item.quantity}
                          onChange={(event) => updateItemQuantity(item.key, event.target.value)}
                          required
                          disabled={busy || blocked}
                        />
                      </label>
                      <div className="ledger-line-item__subtotal">
                        <span>Subtotal</span>
                        <strong>{money(subtotal / 100)}</strong>
                      </div>
                    </div>
                    {quantity > item.stock && (
                      <p className="ledger-field-error" role="alert">
                        Quantity exceeds available stock ({item.stock} {item.unit}).
                      </p>
                    )}
                    <button
                      className="ledger-line-item__remove"
                      type="button"
                      onClick={() =>
                        setItems((current) => current.filter((entry) => entry.key !== item.key))
                      }
                      disabled={busy || blocked}
                      aria-label={`Remove ${item.name}`}
                    >
                      <Trash2 size={16} aria-hidden="true" /> Remove
                    </button>
                  </fieldset>
                )
              })
            )}
            {errors.items && <p className="ledger-field-error" role="alert">{errors.items}</p>}
            <div className="entry-total" aria-live="polite">
              <span>Total utang</span>
              <strong>{money(cents / 100)}</strong>
            </div>
          </section>
        ) : (
          <div className="ledger-field">
            <label htmlFor="amount">{payment ? 'Payment amount (₱)' : 'Utang amount (₱)'}</label>
            <input id="amount" name="amount" type="text" inputMode="decimal" pattern="[0-9]{1,10}(\.[0-9]{1,2})?" placeholder="0.00" maxLength={13} required value={amount} disabled={busy || blocked} onChange={(event) => setAmount(event.target.value)} aria-invalid={!!errors.amount} aria-describedby={errors.amount ? 'amount-error' : undefined} />
            {errors.amount && <p className="ledger-field-error" id="amount-error">{errors.amount}</p>}
            {payment && cents > balance && <p className="ledger-field-error" role="alert">Payment cannot be greater than the outstanding balance.</p>}
          </div>
        )}

        {!payment && (
          <div className="ledger-field">
            <label htmlFor="due-date">Due date <span>(optional)</span></label>
            <input id="due-date" type="date" value={dueDate} disabled={busy} onChange={(event) => setDueDate(event.target.value)} aria-invalid={!!errors.due_date} />
            {errors.due_date && <p className="ledger-field-error">{errors.due_date}</p>}
          </div>
        )}
        <div className="ledger-field">
          <label htmlFor="notes">Notes <span>(optional)</span></label>
          <textarea id="notes" value={notes} rows={3} maxLength={5000} disabled={busy} onChange={(event) => setNotes(event.target.value)} />
        </div>

        <section className="ledger-review" aria-label="Transaction summary">
          <h3>{payment ? 'Payment summary' : 'Utang summary'}</h3>
          <div><span>Current balance</span><strong>{money(balance / 100)}</strong></div>
          <div><span>{payment ? 'Payment amount' : 'New utang'}</span><strong>{money(cents / 100)}</strong></div>
          {payment ? (
            <div className="ledger-review__remaining"><span>Balance after payment</span><strong>{money(Math.max(0, balance - cents) / 100)}</strong></div>
          ) : (
            <div className="ledger-review__remaining"><span>Balance after utang</span><strong>{money((balance + cents) / 100)}</strong></div>
          )}
          {dueDate && !payment && <div><span>Due date</span><strong>{calendarDate(dueDate)}</strong></div>}
          <p className="ledger-help">
            {payment
              ? 'The payment date is recorded when you save. Payments settle the oldest utang first.'
              : 'Review the details before saving. Saved financial records cannot be edited.'}
          </p>
        </section>
        {error && <p className="ledger-error" role="alert">{error}</p>}
        <div className="ledger-actions transaction-entry__actions">
          <button className="ledger-button" type="submit" disabled={busy || blocked || !canRecord}>
            {busy ? 'Saving…' : payment ? 'Review payment' : 'Review utang'}
          </button>
          <Link className="ledger-button ledger-button--secondary" to={`/customers/${customer.id}`}>Cancel</Link>
        </div>
      </form>

      <dialog className="ledger-dialog transaction-confirmation" ref={confirmation} aria-labelledby="transaction-confirm-title" aria-describedby="transaction-confirm-description">
        <p className="dashboard__eyebrow">Confirm before saving</p>
        <h2 id="transaction-confirm-title">Record this {payment ? 'payment' : 'utang'}?</h2>
        <p id="transaction-confirm-description">
          {payment
            ? `${money(cents / 100)} will be recorded for ${customer.name}. The remaining balance will be ${money(Math.max(0, balance - cents) / 100)}.`
            : `${money(cents / 100)} will be added to ${customer.name}’s ledger.`}
        </p>
        <div className="ledger-actions">
          <button className="ledger-button ledger-button--secondary" type="button" onClick={() => confirmation.current?.close()} disabled={busy}>Go back</button>
          <button className="ledger-button" type="button" onClick={() => void saveTransaction()} disabled={busy}>
            {busy ? 'Saving…' : 'Confirm & Record'}
          </button>
        </div>
      </dialog>

      <BarcodeScannerModal
        open={scannerOpen}
        title="Scan Product Barcode"
        onClose={() => setScannerOpen(false)}
        onDetected={(code) => void handleBarcodeDetected(code)}
      />
    </>
  )
}

export default function TransactionForm({ type }: { type: TransactionType }) {
  const [params, setParams] = useSearchParams()
  const customerId = params.get('customer')
  const query = useLedgerQuery<Result<Customer>>(
    customerId ? `/api/customers/${customerId}` : null,
  )
  return (
    <>
      <header className="ledger-page-heading">
        <div>
          <h1>{type === 'PAYMENT' ? 'Record payment' : 'Add utang'}</h1>
          <p>
            {type === 'PAYMENT'
              ? 'Keep every payment and remaining balance clear.'
              : 'Record a purchase on credit in a few steps.'}
          </p>
        </div>
        {customerId && (
          <button
            className="ledger-button ledger-button--secondary"
            onClick={() => setParams({})}
          >
            Change Customer
          </button>
        )}
      </header>
      {!customerId ? (
        <CustomerPicker
          payment={type === 'PAYMENT'}
          onSelect={(id) => setParams({ customer: id })}
        />
      ) : query.loading ? (
        <Skeleton label="Loading balance…" />
      ) : query.error ? (
        <ErrorState message={query.error} retry={query.refresh} />
      ) : (
        query.data && (
          <EntryForm
            key={`${customerId}-${type}`}
            customer={query.data.data}
            type={type}
          />
        )
      )}
    </>
  )
}
