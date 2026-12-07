import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart2,
  Bell,
  HandCoins,
  House,
  LogOut,
  Menu,
  NotebookPen,
  ReceiptText,
  Settings,
  UsersRound,
  X,
} from 'lucide-react'
import { apiProblem, logout } from '../api/ledger'
import { initials } from '../utils/format'
import AuthToast from './auth-toast'
import { useAuthUser } from './auth-user-context'
import Logo from './logo'
import { LedgerContext, type Notice } from './ledger-context'
import TindahanChatbot from './tindahan-chatbot'
import './ledger.css'

const desktopNavigation = [
  { to: '/dashboard', label: 'Dashboard', icon: House },
  { to: '/customers', label: 'Customers', icon: UsersRound },
  { to: '/utang/new', label: 'Add Utang', icon: NotebookPen },
  { to: '/payments/new', label: 'Payments', icon: HandCoins },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const mobileNavigation = [
  { to: '/dashboard', label: 'Home', icon: House },
  { to: '/customers', label: 'Customers', icon: UsersRound },
  { to: '/transactions', label: 'History', icon: ReceiptText },
]

export default function LedgerLayout() {
  const user = useAuthUser()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [notice, setNotice] = useState<Notice | null>(null)
  const [leaving, setLeaving] = useState(false)
  const [moreOpen, setMoreOpen] = useState(false)
  const main = useRef<HTMLElement>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [pathname])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 5000)
    return () => window.clearTimeout(timer)
  }, [notice])

  async function signOut() {
    if (leaving) return
    setLeaving(true)
    try {
      await logout()
      navigate('/login', { replace: true })
    } catch (error) {
      const problem = apiProblem(error)
      if (problem.unauthenticated) navigate('/login', { replace: true })
      else setNotice({ type: 'error', title: 'Unable to log out', message: problem.message })
    } finally {
      setLeaving(false)
    }
  }

  return (
    <LedgerContext.Provider value={setNotice}>
      <div className="ledger-shell">
        {notice && <AuthToast {...notice} />}
        <header className="ledger-header">
          <div className="ledger-header__inner">
            <Logo className="ledger-header__logo" title="" />
            <div className="ledger-header__brand">
              <p>Tindahan Tabi</p>
              <span>Mas maayos na tindahan, mas panatag bukas.</span>
            </div>
            <div className="ledger-header__account">
              <Link className="ledger-notification" to="/dashboard" aria-label="View payment reminders" title="View payment reminders">
                <Bell size={21} aria-hidden="true" />
              </Link>
              <span className="ledger-user-avatar" aria-label={`Signed in as ${user.name}`}>
                {user.avatar ? <img src={user.avatar} alt="" /> : initials(user.name)}
              </span>
            </div>
          </div>
        </header>

        <nav className="ledger-sidebar" aria-label="Store navigation">
          <div className="ledger-sidebar__brand" aria-hidden="true">
            <Logo className="ledger-sidebar__logo" title="" />
            <div><strong>Tindahan Tabi</strong><span>Utang & Store Manager</span></div>
          </div>
          {desktopNavigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to}>
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
          <Link className="ledger-sidebar__account" to="/settings" aria-label="Open account and store settings">
            <span className="ledger-user-avatar" aria-hidden="true">
              {user.avatar ? <img src={user.avatar} alt="" /> : initials(user.name)}
            </span>
            <span>
              <strong>{user.store_name || user.name}</strong>
              <small>{user.name}</small>
            </span>
          </Link>
          <button className="ledger-sidebar__logout" type="button" onClick={signOut} disabled={leaving}>
            <LogOut size={20} aria-hidden="true" />
            <span>{leaving ? 'Logging out…' : 'Log out'}</span>
          </button>
        </nav>

        <main className="ledger-main" ref={main} tabIndex={-1}>
          <Outlet />
        </main>

        {moreOpen && (
          <div id="mobile-more-actions" className="ledger-more" role="dialog" aria-label="More actions">
            <NavLink to="/utang/new" onClick={() => setMoreOpen(false)}><NotebookPen size={19} aria-hidden="true" /> Add Utang</NavLink>
            <NavLink to="/payments/new" onClick={() => setMoreOpen(false)}><HandCoins size={19} aria-hidden="true" /> Record Payment</NavLink>
            <NavLink to="/reports" onClick={() => setMoreOpen(false)}><BarChart2 size={19} aria-hidden="true" /> Reports</NavLink>
            <NavLink to="/settings" onClick={() => setMoreOpen(false)}><Settings size={19} aria-hidden="true" /> Settings</NavLink>
            <button type="button" onClick={signOut} disabled={leaving}><LogOut size={19} aria-hidden="true" /> {leaving ? 'Logging out…' : 'Log out'}</button>
          </div>
        )}

        <nav className="ledger-nav" aria-label="Mobile navigation">
          {mobileNavigation.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} onClick={() => setMoreOpen(false)}>
              <Icon size={21} aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
          <button
            type="button"
            className={moreOpen || pathname === '/utang/new' || pathname === '/payments/new' ? 'active' : ''}
            onClick={() => setMoreOpen((open) => !open)}
            aria-expanded={moreOpen}
            aria-controls="mobile-more-actions"
          >
            {moreOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
            <span>More</span>
          </button>
        </nav>

        <TindahanChatbot />
      </div>
    </LedgerContext.Provider>
  )
}
