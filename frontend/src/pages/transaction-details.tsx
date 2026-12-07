import { Link, useParams } from 'react-router-dom'
import { Package, Printer } from 'lucide-react'
import { ErrorState, Skeleton } from '../components/ledger-ui'
import { useLedgerQuery } from '../hooks/use-ledger-query'
import type { Result, Transaction } from '../types/ledger'
import { calendarDate, dateTime, money } from '../utils/format'

export default function TransactionDetails() {
  const { id } = useParams()
  const query = useLedgerQuery<Result<Transaction>>(`/api/transactions/${id}`)
  if (query.loading) return <Skeleton label="Loading transaction…" />
  if (query.error)
    return <ErrorState message={query.error} retry={query.refresh} />
  if (!query.data) return null
  const entry = query.data.data
  return (
    <>
      <header className="ledger-page-heading">
        <div>
          <Link className="ledger-back" to="/transactions">
            ← Transactions
          </Link>
          <h1>{entry.type === 'PAYMENT' ? 'Payment' : 'Utang'} details</h1>
          <p>{entry.reference}</p>
        </div>
        <button className="ledger-button ledger-button--secondary" type="button" onClick={() => window.print()}>
          <Printer size={17} aria-hidden="true" /> Print record
        </button>
      </header>
      <article className="ledger-card ledger-form">
        <p className="ledger-big-amount">
          {entry.type === 'PAYMENT' ? '−' : '+'}
          {money(entry.amount)}
        </p>
        <dl className="ledger-definitions">
          <dt>Customer</dt>
          <dd>
            <Link to={`/customers/${entry.customer.id}`}>
              {entry.customer.name}
            </Link>
          </dd>
          <dt>Recorded</dt>
          <dd>{dateTime(entry.created_at)} (Philippine time)</dd>
          {entry.due_date && (
            <>
              <dt>Due date</dt>
              <dd>{calendarDate(entry.due_date)}</dd>
            </>
          )}
          <dt>Notes</dt>
          <dd className="ledger-preserve">{entry.notes || 'No notes.'}</dd>
        </dl>
        {!!entry.items?.length && (
          <section>
            <h2>Items at time of purchase</h2>
            <ul className="ledger-item-list">
              {entry.items.map((item) => (
                <li key={item.id}>
                  <div className="ledger-item-row">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="ledger-item-thumb"
                        loading="lazy"
                      />
                    ) : (
                      <span className="ledger-item-thumb ledger-item-thumb--empty" aria-hidden="true">
                        <Package size={18} />
                      </span>
                    )}
                    <div>
                      <strong>{item.name}</strong>
                      <p>
                        {item.quantity} × {money(item.unit_price)}
                      </p>
                    </div>
                  </div>
                  <strong>{money(item.subtotal)}</strong>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="ledger-help">
          This saved record is kept unchanged to preserve your financial
          history.
        </p>
      </article>
    </>
  )
}
