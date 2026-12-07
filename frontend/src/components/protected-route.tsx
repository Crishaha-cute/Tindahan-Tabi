import { useEffect, useState } from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import api from '../api/axios'
import { AuthUserContext, type AuthUser } from './auth-user-context'
import './protected-route.css'

type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated'

function ProtectedRoute() {
  const [authStatus, setAuthStatus] = useState<AuthStatus>('checking')
  const [user, setUser] = useState<AuthUser | null>(null)

  useEffect(() => {
    let cancelled = false

    const checkSession = async () => {
      try {
        const response = await api.get<AuthUser>('/api/user')

        if (!cancelled) {
          setUser(response.data)
          setAuthStatus('authenticated')
        }
      } catch {
        if (!cancelled) {
          setAuthStatus('unauthenticated')
        }
      }
    }

    void checkSession()

    return () => {
      cancelled = true
    }
  }, [])

  if (authStatus === 'checking') {
    return (
      <main className="auth-check" aria-busy="true">
        <p className="auth-check__status" role="status" aria-live="polite">
          Loading your dashboard...
        </p>

        <div className="auth-check__skeleton" aria-hidden="true">
          <header className="auth-check__header">
            <div className="auth-check__brand">
              <span className="auth-check__logo-placeholder" />
              <span className="auth-check__brand-copy">
                <span className="auth-check__line auth-check__line--brand" />
                <span className="auth-check__line auth-check__line--label" />
              </span>
            </div>
          </header>

          <section className="auth-check__content">
            <span className="auth-check__line auth-check__line--eyebrow" />
            <span className="auth-check__line auth-check__line--heading" />
            <span className="auth-check__line auth-check__line--body" />
            <span className="auth-check__panel" />
          </section>
        </div>
      </main>
    )
  }

  if (authStatus === 'unauthenticated') {
    return <Navigate to="/login" replace />
  }

  if (!user) return <Navigate to="/login" replace />

  return (
    <AuthUserContext.Provider value={user}>
      <Outlet />
    </AuthUserContext.Provider>
  )
}

export default ProtectedRoute
