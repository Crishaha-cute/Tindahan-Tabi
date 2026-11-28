import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Plus, Search } from 'lucide-react'
import {
  CustomerStatus,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
} from '../components/ledger-ui'
import { useDebounced, useLedgerQuery } from '../hooks/use-ledger-query'
import type { Customer, Page } from '../types/ledger'
import { dateTime, initials, money } from '../utils/format'

export default function Customers() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('active')
  const [page, setPage] = useState(1)
  const term = useDebounced(search)
  const query = useLedgerQuery<Page<Customer>>(
    `/api/customers?${new URLSearchParams({ search: term, status, page: String(page) })}`,
  )
  return (
    <>
      <header className="ledger-page-heading">
        <div>
          <p className="dashboard__eyebrow">Your neighborhood</p>
          <h1>Customers</h1>
          <p>Keep track of the people who trust your store.</p>
        </div>
        <Link className="ledger-button" to="/customers/new">
          <Plus size={18} aria-hidden="true" />
          Add Customer
        </Link>
      </header>
      <div className="ledger-toolbar">
        <label className="ledger-search">
          <Search size={20} aria-hidden="true" />
          <span className="ledger-sr-only">
            Search customers by name or phone
          </span>
          <input
            type="search"
            placeholder="Search name or phone"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(1)
            }}
          />
        </label>
        <label className="ledger-filter">
          Show
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
          >
            <option value="active">Active customers</option>
            <option value="archived">Archived customers</option>
            <option value="all">All customers</option>
          </select>
        </label>
      </div>
      {query.loading ? (
        <Skeleton label="Loading customers…" />
      ) : query.error ? (
        <ErrorState message={query.error} retry={query.refresh} />
      ) : (
        query.data && (
          <>
            {!query.data.data.length ? (
              <EmptyState
                title={
                  term
                    ? 'No customers found.'
                    : status === 'archived'
                      ? 'No archived customers.'
                      : 'No customers yet.'
                }
              >
                <p>
                  {term
                    ? 'Try another name or phone number.'
                    : 'Add your first customer to start tracking utang.'}
                </p>
                <Link
                  className="ledger-button ledger-button--secondary"
                  to="/customers/new"
                >
                  Add Customer
                </Link>
              </EmptyState>
            ) : (
              <ul className="ledger-list customer-list">
                {query.data.data.map((customer) => (
                  <li key={customer.id}>
                    <Link
                      className="ledger-row"
                      to={`/customers/${customer.id}`}
                    >
                      <span className="ledger-avatar" aria-hidden="true">
                        {initials(customer.name)}
                      </span>
                      <div className="ledger-row-copy">
                        <strong>{customer.name}</strong>
                        <span>{customer.phone || 'No phone number'}</span>
                        <span className="customer-added">Added {dateTime(customer.created_at)}</span>
                        <CustomerStatus customer={customer} />
                      </div>
                      <div className="ledger-balance-small">
                        <span>Outstanding</span>
                        <strong>{money(customer.outstanding_balance)}</strong>
                      </div>
                      <ChevronRight size={16} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <Pagination meta={query.data.meta} onPage={setPage} />
          </>
        )
      )}
    </>
  )
}
