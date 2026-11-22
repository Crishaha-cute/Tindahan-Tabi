import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Clock3, Plus, UsersRound, WalletCards } from 'lucide-react'
import AuthToast from '../components/auth-toast'
import { useAuthUser } from '../components/auth-user-context'
import {
  DashboardSkeleton,
  LowStock,
  QuickActions,
  RecentTransactions,
  Reminders,
  StatCard,
  TopCustomers,
  TransactionTrend,
} from '../components/dashboard-sections'
import { ErrorState } from '../components/ledger-ui'
import { useLedgerQuery } from '../hooks/use-ledger-query'
import type { DashboardData, Result } from '../types/ledger'
import { dashboardDate, greeting, money } from '../utils/format'
import './dashboard.css'

function Dashboard() {
  const user = useAuthUser()
  const query = useLedgerQuery<Result<DashboardData>>('/api/dashboard')
  const [searchParams, setSearchParams] = useSearchParams()
  const [showGoogleToast, setShowGoogleToast] = useState(
    () => searchParams.get('google_login') === 'success',
  )
  const [isToastExiting, setIsToastExiting] = useState(false)

  useEffect(() => {
    if (searchParams.get('google_login') !== 'success') return

    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('google_login')
    setSearchParams(nextParams, { replace: true })
  }, [searchParams, setSearchParams])

  useEffect(() => {
    if (!showGoogleToast) return

    const fadeTimer = window.setTimeout(() => setIsToastExiting(true), 2400)
    const removeTimer = window.setTimeout(() => setShowGoogleToast(false), 2700)

    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(removeTimer)
    }
  }, [showGoogleToast])

  const firstName = user.name.trim().split(/\s+/)[0] || 'Ka-tabi'
  const data = query.data?.data
  const isNewStore =
    data &&
    Number(data.total_outstanding) === 0 &&
    Number(data.payments_today) === 0 &&
    data.customers_with_balance === 0 &&
    data.recent_transactions.length === 0

  return (
    <div className="dashboard-page">
      {showGoogleToast && (
        <AuthToast
          type="success"
          title="Login Successful!"
          message="You have successfully signed in with Google."
          isExiting={isToastExiting}
        />
      )}

      {/* ── Dason page-title-box ── */}
      <div className="d-page-title">
        <h4 className="d-page-title__heading">{greeting()}, {firstName}!</h4>
        <div className="d-page-title__right">
          <ol className="d-breadcrumb">
            <li><Link to="/dashboard">Dashboard</Link></li>
            <li className="d-breadcrumb--active">{dashboardDate()}</li>
          </ol>
        </div>
      </div>

      {query.loading ? (
        <DashboardSkeleton />
      ) : query.error ? (
        <section className="dashboard-error" aria-labelledby="dashboard-error-title">
          <h2 id="dashboard-error-title">Couldn't load your dashboard.</h2>
          <p>Please check your connection and try again.</p>
          <ErrorState message={query.error} retry={query.refresh} />
        </section>
      ) : data ? (
        <>
          {/* ── Dason row of 4 stat cards ── */}
          <div className="d-row d-row--stats">
            <StatCard label="Total Utang" value={money(data.total_outstanding)} icon={WalletCards} tone="green" />
            <StatCard label="Payments Ngayong Araw" value={money(data.payments_today)} icon={WalletCards} tone="lime" />
            <StatCard label="Customers with Balance" value={data.customers_with_balance} icon={UsersRound} tone="blue" />
            <StatCard
              label="Overdue Amount"
              value={money(data.overdue_amount)}
              icon={Clock3}
              tone="red"
              detail={data.overdue_customers ? `${data.overdue_customers} overdue ${data.overdue_customers === 1 ? 'customer' : 'customers'}` : undefined}
            />
          </div>

          {isNewStore && (
            <section className="dashboard-onboarding">
              <span aria-hidden="true"><UsersRound size={22} /></span>
              <div>
                <h2>Start by adding your first customer.</h2>
                <p>Set up a customer before recording their first utang.</p>
              </div>
              <Link className="ledger-button" to="/customers/new">
                <Plus size={18} aria-hidden="true" /> Add Customer
              </Link>
            </section>
          )}

          <QuickActions />

          {/* ── Dason two-column content area ── */}
          <div className="d-row d-row--content">
            {/* left col – 8/12 */}
            <div className="d-col-main">
              <TransactionTrend data={data.trend} />
              <RecentTransactions data={data.recent_transactions} />
            </div>

            {/* right col – 4/12 */}
            <div className="d-col-side">
              <TopCustomers data={data.top_customers} />
              <Reminders data={data.reminders} />
              <LowStock data={data.low_stock_products} />
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}

export default Dashboard
