import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  ChevronRight,
  Clock3,
  FilePlus2,
  HandCoins,
  Package,
  ReceiptText,
  UsersRound,
  WalletCards,
} from 'lucide-react'
import type {
  DashboardCustomer,
  DashboardReminder,
  DashboardTrendPoint,
  LowStockProduct,
  Transaction,
} from '../types/ledger'
import {
  calendarDate,
  initials,
  money,
  relativeDateTime,
} from '../utils/format'

type IconComponent = typeof WalletCards

export function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  detail,
}: {
  label: string
  value: ReactNode
  icon: IconComponent
  tone: 'green' | 'lime' | 'blue' | 'red'
  detail?: string
}) {
  return (
    <div className={`d-card d-card--full dashboard-stat dashboard-stat--${tone}`}>
      <div className="d-card__body">
        <div className="d-stat">
          <div className="d-stat__text">
            <span className="d-stat__label">{label}</span>
            <h4 className="d-stat__value">{value}</h4>
            {detail && (
              <div className="d-stat__badge-row">
                <span className={`d-badge d-badge--${tone === 'red' ? 'danger' : 'success'}`}>{detail}</span>
              </div>
            )}
          </div>
          <div className={`d-stat__icon d-stat__icon--${tone}`}>
            <Icon size={22} strokeWidth={2.1} />
          </div>
        </div>
      </div>
    </div>
  )
}

const actions = [
  { label: 'Add Utang', to: '/utang/new', icon: FilePlus2, tone: 'primary' },
  { label: 'Record Payment', to: '/payments/new', icon: HandCoins, tone: 'green' },
  { label: 'Manage Products', to: '/products', icon: Package, tone: 'amber' },
  { label: 'View Reports', to: '/reports', icon: BarChart3, tone: 'blue' },
] as const

export function QuickActions() {
  return (
    <div className="d-card d-card--quick" role="region" aria-label="Quick actions">
      <div className="d-card__body d-quick-grid">
        {actions.map(({ label, icon: Icon, tone, ...action }) => {
          const inner = (
            <>
              <span className={`d-quick__icon d-quick__icon--${tone}`} aria-hidden="true">
                <Icon size={20} />
              </span>
              <span>{label}</span>
            </>
          )

          return 'to' in action ? (
            <Link key={label} className="d-quick__btn" to={action.to}>{inner}</Link>
          ) : (
            <button key={label} className="d-quick__btn" type="button" disabled title={`${label} is not available yet`}>
              {inner}
              <span className="d-quick__soon">Soon</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function CardHeader({
  id,
  title,
  to,
  linkLabel = 'View all',
  children,
}: {
  id: string
  title: string
  to?: string
  linkLabel?: string
  children?: ReactNode
}) {
  return (
    <div className="d-card__header">
      <h4 id={id} className="d-card__title">{title}</h4>
      {children}
      {to && (
        <Link to={to} className="d-card__link">{linkLabel} <ChevronRight size={14} /></Link>
      )}
    </div>
  )
}

function EmptyPanel({ icon: Icon, children }: { icon: IconComponent; children: ReactNode }) {
  return (
    <div className="d-empty">
      <Icon size={20} aria-hidden="true" />
      <p>{children}</p>
    </div>
  )
}

export function TransactionTrend({ data }: { data?: DashboardTrendPoint[] }) {
  const max = Math.max(
    0,
    ...(data ?? []).flatMap((point) => [Number(point.utang), Number(point.payments)]),
  )
  const hasActivity = (data ?? []).some(
    (point) => Number(point.utang) > 0 || Number(point.payments) > 0,
  )

  return (
    <div className="d-card" aria-labelledby="trend-title">
      <CardHeader id="trend-title" title="Utang & Payments Trend">
        <span className="d-card__filter">
          <CalendarDays size={14} aria-hidden="true" />
          Last 7 days
        </span>
      </CardHeader>
      <div className="d-card__body">
        {!hasActivity ? (
          <EmptyPanel icon={BarChart3}>No utang or payments were recorded in the last 7 days.</EmptyPanel>
        ) : (
          <>
            <div className="d-chart-layout">
              <div className="d-chart-scale" aria-hidden="true">
                <span>{money(max)}</span>
                <span>{money(0)}</span>
              </div>
              <div className="d-chart" role="img" aria-label="Daily utang and payment totals for the last seven days. Hover or focus a day to see its amounts.">
                {data?.map((point) => {
                  const utang = Number(point.utang)
                  const payments = Number(point.payments)
                  const dateLabel = new Intl.DateTimeFormat('en-PH', { month: 'short', day: 'numeric' }).format(new Date(`${point.date}T00:00:00`))
                  const utangStyle = {
                    '--bar-height': `${max ? Math.max((utang / max) * 100, utang ? 4 : 0) : 0}%`,
                  } as CSSProperties
                  const paymentStyle = {
                    '--bar-height': `${max ? Math.max((payments / max) * 100, payments ? 4 : 0) : 0}%`,
                  } as CSSProperties
                  return (
                    <div className="d-chart__col" key={point.date} title={`${dateLabel}: Utang ${money(utang)}; payments ${money(payments)}`} tabIndex={0}>
                      <div className="d-chart__bars">
                        <span className="d-chart__bar d-chart__bar--utang" style={utangStyle} />
                        <span className="d-chart__bar d-chart__bar--payment" style={paymentStyle} />
                      </div>
                      <span>{dateLabel}</span>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="d-chart__legend" aria-label="Chart legend">
              <span><i className="is-utang" /> Utang</span>
              <span><i className="is-payment" /> Payments</span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function TopCustomers({ data }: { data?: DashboardCustomer[] }) {
  return (
    <div className="d-card" aria-labelledby="top-customers-title">
      <CardHeader id="top-customers-title" title="Top Customers" to="/customers" />
      <div className="d-card__body d-card__body--flush">
        {!data?.length ? (
          <div className="d-card__body"><EmptyPanel icon={UsersRound}>No customer data yet.</EmptyPanel></div>
        ) : (
          <div className="d-customer-list">
            {data.slice(0, 5).map((customer, index) => (
              <Link to={`/customers/${customer.id}`} className="d-customer" key={customer.id}>
                <span className={`d-avatar d-avatar--${(index % 4) + 1}`}>{initials(customer.name)}</span>
                <div className="d-customer__info">
                  <h5>{customer.name}</h5>
                  <span className="ledger-badge ledger-badge--due">Balance due</span>
                </div>
                <strong className="d-customer__amount">{money(customer.outstanding_balance)}</strong>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export function Reminders({ data }: { data?: DashboardReminder[] }) {
  return (
    <div className="d-card" aria-labelledby="reminders-title">
      <CardHeader id="reminders-title" title="Reminders" />
      <div className="d-card__body">
        {!data?.length ? (
          <EmptyPanel icon={Clock3}>No overdue reminders.</EmptyPanel>
        ) : (
          <ul className="d-reminder-list">
            {data.slice(0, 4).map((reminder) => (
              <li key={reminder.id}>
                <Link to={`/customers/${reminder.customer_id}`} className="d-reminder">
                  <span className="d-reminder__icon" aria-hidden="true"><AlertCircle size={18} /></span>
                  <span className="d-reminder__copy">
                    <strong>{reminder.customer_name}</strong>
                    <small>Overdue · due {calendarDate(reminder.due_date)}</small>
                  </span>
                  <b className="d-reminder__amount">{money(reminder.amount)}</b>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export function RecentTransactions({ data }: { data: Transaction[] }) {
  return (
    <div className="d-card" aria-labelledby="recent-title">
      <CardHeader id="recent-title" title="Recent Transactions" to="/transactions" />
      <div className="d-card__body d-card__body--flush">
        {!data.length ? (
          <div className="d-card__body"><EmptyPanel icon={ReceiptText}>No transactions yet.</EmptyPanel></div>
        ) : (
          <table className="d-table">
            <thead>
              <tr>
                <th style={{ width: 44 }}></th>
                <th>Customer</th>
                <th className="d-table--right">Amount</th>
                <th className="d-table--right d-hide-sm">When</th>
              </tr>
            </thead>
            <tbody>
              {data.slice(0, 5).map((entry) => {
                const payment = entry.type === 'PAYMENT'
                const Icon = payment ? ArrowDownLeft : ArrowUpRight
                const itemLabel = entry.items?.length
                  ? entry.items.map((item) => `${item.name} × ${item.quantity}`).join(', ')
                  : 'Recorded'
                return (
                  <tr key={entry.id}>
                    <td>
                      <span className={`d-txn-icon ${payment ? 'is-payment' : 'is-utang'}`}>
                        <Icon size={18} />
                      </span>
                    </td>
                    <td>
                      <Link to={`/transactions/${entry.id}`} className="d-txn-name">{entry.customer.name}</Link>
                      {entry.items?.length ? (
                        <span className="d-txn-sub d-txn-sub--items">
                          <span>{payment ? 'Payment' : 'Utang'} ·</span>
                          {entry.items.map((item) => (
                            <span key={item.id} className="d-txn-item-chip">
                              {item.image_url ? (
                                <img
                                  src={item.image_url}
                                  alt={item.name}
                                  className="d-txn-item-thumb"
                                  loading="lazy"
                                />
                              ) : (
                                <Package size={12} aria-hidden="true" />
                              )}
                              <span>{item.name} × {item.quantity}</span>
                            </span>
                          ))}
                        </span>
                      ) : (
                        <span className="d-txn-sub">{payment ? 'Payment' : 'Utang'} · {itemLabel}</span>
                      )}
                    </td>
                    <td className="d-table--right">
                      <b className={`d-txn-amount ${payment ? 'is-payment' : 'is-utang'}`}>
                        {payment ? '−' : '+'}{money(entry.amount)}
                      </b>
                    </td>
                    <td className="d-table--right d-hide-sm">
                      <span className="d-txn-when">{relativeDateTime(entry.created_at)}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export function LowStock({ data }: { data?: LowStockProduct[] }) {
  return (
    <div className="d-card" aria-labelledby="stock-title">
      <CardHeader id="stock-title" title="Low Stock Items" to="/products" />
      <div className="d-card__body">
        {!data?.length ? (
          <EmptyPanel icon={Package}>Inventory data is not available yet.</EmptyPanel>
        ) : (
          <ul className="d-stock-list">
            {data.slice(0, 4).map((product) => (
              <li key={product.id} className="d-stock-item">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="d-stock-item__thumb"
                    loading="lazy"
                  />
                ) : (
                  <span className="d-stock-item__icon" aria-hidden="true"><Package size={18} /></span>
                )}
                <span className="d-stock-item__copy">
                  <strong>{product.name}</strong>
                  <small>{product.stock} {product.unit} left</small>
                </span>
                <ChevronRight size={16} className="d-stock-item__arrow" aria-hidden="true" />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="d-loading" role="status" aria-label="Loading your dashboard">
      <span className="dashboard-sr-only">Loading your dashboard…</span>
      <div className="d-loading__greeting" />
      <div className="d-loading__stats">
        {Array.from({ length: 4 }, (_, i) => <span key={i} />)}
      </div>
      <div className="d-loading__wide" />
      <div className="d-loading__chart" />
      <div className="d-loading__rows" />
    </div>
  )
}
