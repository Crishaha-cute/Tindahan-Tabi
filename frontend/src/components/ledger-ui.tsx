import { Link } from 'react-router-dom'
import { ArrowDownLeft, ArrowUpRight, ChevronRight, Package } from 'lucide-react'
import type { Customer, Page, Transaction } from '../types/ledger'
import { dateTime, money } from '../utils/format'

export function Skeleton({ label = 'Loading records…' }: { label?: string }) {
  return (
    <div className="ledger-skeleton" role="status" aria-label={label}>
      <span />
      <span />
      <span />
    </div>
  )
}
export function ErrorState({
  message,
  retry,
}: {
  message: string
  retry: () => void
}) {
  return (
    <div className="ledger-empty" role="alert">
      <p>{message}</p>
      <button
        className="ledger-button ledger-button--secondary"
        onClick={retry}
      >
        Try again
      </button>
    </div>
  )
}
export function EmptyState({
  title,
  children,
}: {
  title: string
  children?: React.ReactNode
}) {
  return (
    <div className="ledger-empty">
      <h2>{title}</h2>
      {children}
    </div>
  )
}
export function Pagination({
  meta,
  onPage,
}: {
  meta: Page<unknown>['meta']
  onPage: (page: number) => void
}) {
  if (meta.last_page <= 1) return null
  return (
    <nav className="ledger-pagination" aria-label="Results pages">
      <button
        onClick={() => onPage(meta.current_page - 1)}
        disabled={meta.current_page <= 1}
      >
        Previous
      </button>
      <span>
        Page {meta.current_page} of {meta.last_page}
      </span>
      <button
        onClick={() => onPage(meta.current_page + 1)}
        disabled={meta.current_page >= meta.last_page}
      >
        Next
      </button>
    </nav>
  )
}
export function CustomerStatus({ customer }: { customer: Customer }) {
  const overdue = Number(customer.overdue_amount) > 0
  const owes = Number(customer.outstanding_balance) > 0
  const label = customer.archived_at
    ? 'Archived'
    : overdue
      ? 'Overdue'
      : owes
        ? 'Balance due'
        : 'Settled'
  const statusClass = customer.archived_at
    ? 'ledger-badge--neutral'
    : overdue
      ? 'ledger-badge--overdue'
      : owes
        ? 'ledger-badge--due'
        : 'ledger-badge--settled'
  return (
    <span
      className={`ledger-badge ${statusClass}`}
    >
      {label}
    </span>
  )
}
export function TransactionList({
  transactions,
}: {
  transactions: Transaction[]
}) {
  if (!transactions.length)
    return (
      <EmptyState title="No transactions yet.">
        <p>Record utang or a payment to start the ledger.</p>
      </EmptyState>
    )
  return (
    <ul className="ledger-list">
      {transactions.map((entry) => {
        const payment = entry.type === 'PAYMENT'
        const Icon = payment ? ArrowDownLeft : ArrowUpRight
        return (
          <li key={entry.id}>
            <Link className="ledger-row" to={`/transactions/${entry.id}`}>
              <span
                className={`ledger-row-icon ${payment ? 'is-payment' : ''}`}
              >
                <Icon aria-hidden="true" size={20} />
              </span>
              <div className="ledger-row-copy">
                <strong>{entry.customer.name}</strong>
                <span>
                  {payment ? 'Payment' : 'Utang'} · {dateTime(entry.created_at)}
                </span>
                {entry.items && entry.items.length > 0 && (
                  <ul className="ledger-row-items">
                    {entry.items.map((item) => (
                      <li key={item.id}>
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.name}
                            className="ledger-row-item-thumb"
                            loading="lazy"
                          />
                        ) : (
                          <Package size={12} aria-hidden="true" />
                        )}
                        <span>
                          {item.name} × {item.quantity} ({money(item.subtotal)})
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {entry.notes && <p>{entry.notes}</p>}
              </div>
              <strong className="ledger-amount">
                {payment ? '−' : '+'}
                {money(entry.amount)}
              </strong>
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
