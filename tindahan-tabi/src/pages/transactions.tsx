import { useState } from 'react'
import {
  ErrorState,
  Pagination,
  Skeleton,
  TransactionList,
} from '../components/ledger-ui'
import { useLedgerQuery } from '../hooks/use-ledger-query'
import type { Page, Transaction } from '../types/ledger'

export default function Transactions() {
  const [type, setType] = useState('')
  const [page, setPage] = useState(1)
  const query = useLedgerQuery<Page<Transaction>>(
    `/api/transactions?page=${page}${type ? `&type=${type}` : ''}`,
  )
  return (
    <>
      <header className="ledger-page-heading">
        <div>
          <p className="dashboard__eyebrow">Your store ledger</p>
          <h1>Transactions</h1>
          <p>A clear record of every utang and payment.</p>
        </div>
      </header>
      <label className="ledger-filter">
        Transaction type
        <select
          value={type}
          onChange={(event) => {
            setType(event.target.value)
            setPage(1)
          }}
        >
          <option value="">All transactions</option>
          <option value="UTANG">Utang</option>
          <option value="PAYMENT">Payments</option>
        </select>
      </label>
      <section className="ledger-section">
        {query.loading ? (
          <Skeleton />
        ) : query.error ? (
          <ErrorState message={query.error} retry={query.refresh} />
        ) : (
          query.data && (
            <>
              <TransactionList transactions={query.data.data} />
              <Pagination meta={query.data.meta} onPage={setPage} />
            </>
          )
        )}
      </section>
    </>
  )
}
