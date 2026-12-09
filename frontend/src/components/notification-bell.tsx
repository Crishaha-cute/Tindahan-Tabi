import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  ChevronRight,
  PackageOpen,
  RefreshCw,
  X,
} from 'lucide-react'
import { apiProblem, getLedgerData } from '../api/ledger'
import type { DashboardData, LowStockProduct, DashboardReminder, Result } from '../types/ledger'
import { calendarDate, money } from '../utils/format'
import './notification-bell.css'

type NotificationBellProps = {
  variant?: 'header' | 'sidebar'
}

export default function NotificationBell({ variant = 'header' }: NotificationBellProps) {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const containerRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLElement>(null)

  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [reminders, setReminders] = useState<DashboardReminder[]>([])
  const [lowStock, setLowStock] = useState<LowStockProduct[]>([])

  const fetchNotifications = useCallback(
    async (signal?: AbortSignal, showSpinner = true) => {
      if (showSpinner) {
        setLoading(true)
        setError(null)
      }
      try {
        const controller = signal ? null : new AbortController()
        const response = await getLedgerData<Result<DashboardData>>(
          '/api/dashboard',
          signal ?? controller!.signal,
        )
        setReminders(response.data.reminders ?? [])
        setLowStock(response.data.low_stock_products ?? [])
        setError(null)
      } catch (err) {
        if ((err as { name?: string })?.name === 'CanceledError' || (err as { name?: string })?.name === 'AbortError') {
          return
        }
        const problem = apiProblem(err)
        if (problem.unauthenticated) {
          navigate('/login', { replace: true })
          return
        }
        setError(problem.message || 'Unable to load notifications.')
      } finally {
        setLoading(false)
      }
    },
    [navigate],
  )

  useEffect(() => {
    const controller = new AbortController()
    getLedgerData<Result<DashboardData>>('/api/dashboard', controller.signal)
      .then((response) => {
        setReminders(response.data.reminders ?? [])
        setLowStock(response.data.low_stock_products ?? [])
        setError(null)
      })
      .catch((err) => {
        if ((err as { name?: string })?.name === 'CanceledError' || (err as { name?: string })?.name === 'AbortError') {
          return
        }
        const problem = apiProblem(err)
        if (problem.unauthenticated) {
          navigate('/login', { replace: true })
          return
        }
        setError(problem.message || 'Unable to load notifications.')
      })
    return () => controller.abort()
  }, [navigate, pathname])

  useEffect(() => {
    if (!open) return

    function handlePointerDown(event: MouseEvent) {
      const target = event.target as Node
      if (
        !containerRef.current?.contains(target) &&
        !panelRef.current?.contains(target)
      ) {
        setOpen(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const totalAlerts = reminders.length + lowStock.length
  const badgeText = totalAlerts > 99 ? '99+' : String(totalAlerts)

  function handleNavigate(to: string) {
    setOpen(false)
    navigate(to)
  }

  return (
    <div className="tt-notif" ref={containerRef}>
      {variant === 'sidebar' ? (
        <button
          type="button"
          className="tt-notif__sidebar-btn"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={
            totalAlerts > 0
              ? `Notifications (${totalAlerts} active alerts)`
              : 'Notifications'
          }
        >
          <Bell size={20} aria-hidden="true" />
          <span>Notifications</span>
          {totalAlerts > 0 && (
            <span className="tt-notif__sidebar-count">{badgeText}</span>
          )}
        </button>
      ) : (
        <button
          type="button"
          className="tt-notif__trigger"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-label={
            totalAlerts > 0
              ? `Notifications (${totalAlerts} active alerts)`
              : 'Notifications'
          }
          title="Notifications"
        >
          <Bell size={21} aria-hidden="true" />
          {totalAlerts > 0 && (
            <span className="tt-notif__badge" aria-hidden="true">
              {badgeText}
            </span>
          )}
        </button>
      )}

      {open &&
        createPortal(
          <>
            <div
              className="tt-notif__backdrop"
              aria-hidden="true"
              onClick={() => setOpen(false)}
            />
            <section
              ref={panelRef}
              className="tt-notif__panel"
              role="dialog"
              aria-modal="true"
              aria-label="Store notifications"
            >
          <header className="tt-notif__header">
            <div className="tt-notif__title">
              <Bell size={16} aria-hidden="true" />
              <span>Notifications</span>
              {totalAlerts > 0 && <span>({totalAlerts})</span>}
            </div>
            <div className="tt-notif__header-actions">
              <button
                type="button"
                className="tt-notif__icon-btn"
                onClick={() => void fetchNotifications()}
                disabled={loading}
                aria-label="Refresh notifications"
                title="Refresh notifications"
              >
                <RefreshCw size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="tt-notif__icon-btn"
                onClick={() => setOpen(false)}
                aria-label="Close notifications"
                title="Close notifications"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="tt-notif__body">
            {loading && totalAlerts === 0 ? (
              <div className="tt-notif__state">Loading store alerts…</div>
            ) : error ? (
              <div className="tt-notif__state">
                <p>{error}</p>
                <button
                  type="button"
                  className="tt-notif__retry"
                  onClick={() => void fetchNotifications()}
                >
                  Try again
                </button>
              </div>
            ) : totalAlerts === 0 ? (
              <div className="tt-notif__state">
                <CheckCircle2 size={26} color="#0d5b3a" aria-hidden="true" />
                <strong>All caught up!</strong>
                <span>No overdue utang reminders or low-stock alerts right now.</span>
              </div>
            ) : (
              <>
                {reminders.length > 0 && (
                  <div>
                    <div className="tt-notif__section-title">
                      <AlertTriangle size={13} color="#b91c1c" aria-hidden="true" />
                      <span>Overdue Utang ({reminders.length})</span>
                    </div>
                    <div className="tt-notif__list">
                      {reminders.map((item) => (
                        <button
                          key={`rem-${item.id}`}
                          type="button"
                          className="tt-notif__item"
                          onClick={() => handleNavigate(`/customers/${item.customer_id}`)}
                        >
                          <div className="tt-notif__item-main">
                            <strong>{item.customer_name}</strong>
                            <span>Due {calendarDate(item.due_date)}</span>
                          </div>
                          <div className="tt-notif__item-meta tt-notif__item-meta--overdue">
                            <span>{money(item.amount)}</span>
                            <ChevronRight size={15} aria-hidden="true" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {lowStock.length > 0 && (
                  <div>
                    <div className="tt-notif__section-title">
                      <PackageOpen size={13} color="#b45309" aria-hidden="true" />
                      <span>Low Stock Alerts ({lowStock.length})</span>
                    </div>
                    <div className="tt-notif__list">
                      {lowStock.map((product) => (
                        <button
                          key={`stock-${product.id}`}
                          type="button"
                          className="tt-notif__item"
                          onClick={() => handleNavigate(`/products/${product.id}/edit`)}
                        >
                          <div className="tt-notif__item-main">
                            <strong>{product.name}</strong>
                            <span>Needs restocking</span>
                          </div>
                          <div className="tt-notif__item-meta tt-notif__item-meta--stock">
                            <span>
                              {product.stock} {product.unit} left
                            </span>
                            <ChevronRight size={15} aria-hidden="true" />
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          <footer className="tt-notif__footer">
            {reminders.length > 0 && (
              <button
                type="button"
                className="tt-notif__footer-btn"
                onClick={() => handleNavigate('/payments/new')}
              >
                Record Payment
              </button>
            )}
            {lowStock.length > 0 && (
              <button
                type="button"
                className="tt-notif__footer-btn"
                onClick={() => handleNavigate('/products')}
              >
                Manage Products
              </button>
            )}
            {totalAlerts === 0 && (
              <button
                type="button"
                className="tt-notif__footer-btn"
                onClick={() => handleNavigate('/dashboard')}
              >
                Go to Dashboard
              </button>
            )}
          </footer>
        </section>
          </>,
          document.body,
        )}
    </div>
  )
}
