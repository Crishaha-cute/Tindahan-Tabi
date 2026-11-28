import { useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { apiProblem, archiveCustomer } from '../api/ledger'
import { useNotice } from '../components/ledger-context'
import {
  CustomerStatus,
  ErrorState,
  Pagination,
  Skeleton,
  TransactionList,
} from '../components/ledger-ui'
import { useLedgerQuery } from '../hooks/use-ledger-query'
import type { Customer, Page, Result, Transaction } from '../types/ledger'
import { money } from '../utils/format'

export default function CustomerDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const notify = useNotice()
  const [page, setPage] = useState(1)
  const [busy, setBusy] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const query = useLedgerQuery<Result<Customer>>(`/api/customers/${id}`)
  const history = useLedgerQuery<Page<Transaction>>(
    `/api/transactions?customer_id=${id}&page=${page}`,
  )
  async function archive() {
    if (!query.data || busy) return
    setBusy(true)
    try {
      await archiveCustomer(query.data.data.id)
      dialog.current?.close()
      notify({
        type: 'success',
        title: 'Customer Archived',
        message: 'Their balance and financial history have been preserved.',
      })
      query.refresh()
    } catch (error) {
      const problem = apiProblem(error)
      if (problem.unauthenticated) navigate('/login', { replace: true })
      dialog.current?.close()
      notify({
        type: 'error',
        title: 'Could not archive customer',
        message: problem.message,
      })
    } finally {
      setBusy(false)
    }
  }
  if (query.loading) return <Skeleton label="Loading customer…" />
  if (query.error)
    return <ErrorState message={query.error} retry={query.refresh} />
  if (!query.data) return null
  const customer = query.data.data
  return (
    <>
      <header className="ledger-page-heading">
        <div>
          <Link className="ledger-back" to="/customers">
            ← Customers
          </Link>
          <h1>{customer.name}</h1>
          <CustomerStatus customer={customer} />
        </div>
        <Link
          className="ledger-button ledger-button--secondary"
          to={`/customers/${id}/edit`}
        >
          Edit Customer
        </Link>
      </header>
      <div className="ledger-detail-grid">
        <section className="ledger-card ledger-balance">
          <h2>Outstanding Balance</h2>
          <p className="ledger-big-amount">
            {money(customer.outstanding_balance)}
          </p>
          {Number(customer.overdue_amount) > 0 && (
            <p className="ledger-overdue">
              {money(customer.overdue_amount)} overdue
            </p>
          )}
          {Number(customer.outstanding_balance) === 0 && (
            <p>No outstanding balance.</p>
          )}
          <div className="ledger-actions">
            {!customer.archived_at && (
              <Link className="ledger-button" to={`/utang/new?customer=${id}`}>
                Add Utang
              </Link>
            )}
            {Number(customer.outstanding_balance) > 0 && (
              <Link
                className="ledger-button ledger-button--secondary"
                to={`/payments/new?customer=${id}`}
              >
                Record Payment
              </Link>
            )}
          </div>
        </section>
        <section className="ledger-card">
          <h2>Customer details</h2>
          <dl className="ledger-definitions">
            <dt>Phone</dt>
            <dd>{customer.phone || 'Not provided'}</dd>
            <dt>Address</dt>
            <dd>{customer.address || 'Not provided'}</dd>
            <dt>Notes</dt>
            <dd className="ledger-preserve">
              {customer.notes || 'No notes yet.'}
            </dd>
            <dt>Credit limit</dt>
            <dd>{customer.credit_limit ? money(customer.credit_limit) : 'No limit set'}</dd>
            {customer.credit_limit && (
              <>
                <dt>Available credit</dt>
                <dd>{money(customer.available_credit ?? '0')}</dd>
              </>
            )}
          </dl>
          {!customer.archived_at && (
            <button
              className="ledger-text-button"
              onClick={() => dialog.current?.showModal()}
            >
              Archive Customer
            </button>
          )}
        </section>
      </div>
      <div className="ledger-metrics customer-summary" aria-label="Customer ledger summary">
        <article className="ledger-card ledger-metric">
          <h2>Overdue</h2>
          <strong>{money(customer.overdue_amount)}</strong>
          <p>Based on recorded due dates</p>
        </article>
        <article className="ledger-card ledger-metric">
          <h2>Ledger entries</h2>
          <strong>{history.data?.meta.total ?? '—'}</strong>
          <p>Utang and payments recorded</p>
        </article>
      </div>
      <section className="ledger-section">
        <h2>Transaction History</h2>
        {history.loading ? (
          <Skeleton />
        ) : history.error ? (
          <ErrorState message={history.error} retry={history.refresh} />
        ) : (
          history.data && (
            <>
              <TransactionList transactions={history.data.data} />
              <Pagination meta={history.data.meta} onPage={setPage} />
            </>
          )
        )}
      </section>
      <dialog
        className="ledger-dialog"
        ref={dialog}
        aria-labelledby="archive-title"
      >
        <h2 id="archive-title">Archive Customer?</h2>
        <p>
          This customer will be hidden from the active customer list, but their
          transaction history and balance will be preserved. You can still
          record payments.
        </p>
        <div className="ledger-actions">
          <button
            className="ledger-button ledger-button--secondary"
            autoFocus
            onClick={() => dialog.current?.close()}
            disabled={busy}
          >
            Cancel
          </button>
          <button className="ledger-button" onClick={archive} disabled={busy}>
            {busy ? 'Archiving…' : 'Archive Customer'}
          </button>
        </div>
      </dialog>
    </>
  )
}
