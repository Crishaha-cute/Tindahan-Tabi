import { useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { apiProblem, recordTransaction } from '../api/ledger'
import { useNotice } from '../components/ledger-context'
import { ErrorState, Pagination, Skeleton } from '../components/ledger-ui'
import { useDebounced, useLedgerQuery } from '../hooks/use-ledger-query'
import type {
  Customer,
  Page,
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
  const [page, setPage] = useState(1)
  const term = useDebounced(search)
  const query = useLedgerQuery<Page<Customer>>(
    `/api/customers?${new URLSearchParams({ search: term, status: payment ? 'all' : 'active', page: String(page) })}`,
  )
  return (
    <section className="ledger-card">
      <h2>Select customer</h2>
      <label className="ledger-field">
        Search name or phone
        <input
          type="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value)
            setPage(1)
          }}
          placeholder="Find a customer"
        />
      </label>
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
                      <span>
                        {customer.name}
                        {customer.archived_at && <small> · Archived</small>}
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
  const [dueDate, setDueDate] = useState('')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const inFlight = useRef(false)
  const request = useRef<{ fingerprint: string; id: string } | null>(null)
  const cents = previewCents(amount)
  const balance = previewCents(customer.outstanding_balance)
  const blocked = payment ? balance === 0 : !!customer.archived_at
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inFlight.current || blocked) return
    inFlight.current = true
    setBusy(true)
    setError('')
    setErrors({})
    const payload = {
      customer_id: customer.id,
      type,
      amount,
      notes,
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
  return (
    <form
      className="ledger-card ledger-form"
      onSubmit={submit}
      aria-busy={busy}
    >
      <div>
        <p className="dashboard__eyebrow">Customer</p>
        <h2>{customer.name}</h2>
        <p>
          Outstanding balance:{' '}
          <strong>{money(customer.outstanding_balance)}</strong>
        </p>
      </div>
      {blocked && (
        <p className="ledger-error">
          {payment
            ? 'No outstanding balance to pay.'
            : 'Archived customers cannot receive new utang.'}
        </p>
      )}
      <div className="ledger-field">
        <label htmlFor="amount">
          {payment ? 'Payment Amount' : 'Utang Amount'} (₱)
        </label>
        <input
          id="amount"
          name="amount"
          type="text"
          inputMode="decimal"
          pattern="[0-9]{1,10}(\.[0-9]{1,2})?"
          placeholder="0.00"
          maxLength={13}
          required
          value={amount}
          disabled={busy || blocked}
          onChange={(event) => setAmount(event.target.value)}
          aria-invalid={!!errors.amount}
          aria-describedby={errors.amount ? 'amount-error' : undefined}
        />
        {errors.amount && (
          <p className="ledger-field-error" id="amount-error">
            {errors.amount}
          </p>
        )}
      </div>
      {!payment && (
        <div className="ledger-field">
          <label htmlFor="due-date">
            Due Date <span>(optional)</span>
          </label>
          <input
            id="due-date"
            type="date"
            value={dueDate}
            disabled={busy}
            onChange={(event) => setDueDate(event.target.value)}
            aria-invalid={!!errors.due_date}
          />
          {errors.due_date && (
            <p className="ledger-field-error">{errors.due_date}</p>
          )}
        </div>
      )}
      <div className="ledger-field">
        <label htmlFor="notes">
          Notes <span>(optional)</span>
        </label>
        <textarea
          id="notes"
          value={notes}
          rows={3}
          maxLength={5000}
          disabled={busy}
          onChange={(event) => setNotes(event.target.value)}
        />
      </div>
      <section className="ledger-review" aria-label="Review transaction">
        <h3>Review {payment ? 'payment' : 'utang'}</h3>
        <p>{customer.name}</p>
        <div>
          <span>{payment ? 'Payment' : 'Total Utang'}</span>
          <strong>{money(cents / 100)}</strong>
        </div>
        {payment ? (
          <div>
            <span>Remaining balance (preview)</span>
            <strong>{money((balance - cents) / 100)}</strong>
          </div>
        ) : (
          dueDate && (
            <div>
              <span>Due date</span>
              <strong>{calendarDate(dueDate)}</strong>
            </div>
          )
        )}
        <p className="ledger-help">
          {payment
            ? 'Payments settle the oldest utang first. The balance is checked again when saved.'
            : 'Review the amount before saving. Saved financial records cannot be edited.'}
        </p>
      </section>
      {error && (
        <p className="ledger-error" role="alert">
          {error}
        </p>
      )}
      <div className="ledger-actions">
        <button
          className="ledger-button"
          disabled={
            busy || blocked || cents <= 0 || (payment && cents > balance)
          }
        >
          {busy ? 'Saving…' : payment ? 'Record Payment' : 'Save Utang'}
        </button>
        <Link
          className="ledger-button ledger-button--secondary"
          to={`/customers/${customer.id}`}
        >
          Cancel
        </Link>
      </div>
      {payment && cents > balance && (
        <p className="ledger-field-error" role="alert">
          Payment cannot be greater than the outstanding balance.
        </p>
      )}
    </form>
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
