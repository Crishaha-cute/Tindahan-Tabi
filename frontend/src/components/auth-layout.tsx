import type { ReactNode } from 'react'
import Logo from './logo'
import '../pages/login.css'

type AuthLayoutProps = {
  headingId: string
  heading: string
  subtitle: string
  children: ReactNode
}

function AuthLayout({ headingId, heading, subtitle, children }: AuthLayoutProps) {
  return (
    <main className="login">
      <div className="login__leaf login__leaf--top" aria-hidden="true" />
      <div className="login__leaf login__leaf--bottom" aria-hidden="true" />

      <div className="login__layout">
        <header className="login__brand" aria-label="Tindahan Tabi">
          <Logo className="login__logo" title="" />
          <div>
            <p className="login__brand-name">Tindahan Tabi</p>
            <p className="login__brand-subtitle">Utang Tracker</p>
          </div>
        </header>

        <section className="login__card" aria-labelledby={headingId}>
          <div className="login__intro">
            <h1 id={headingId}>{heading}</h1>
            <p>{subtitle}</p>
          </div>
          {children}
        </section>
      </div>
    </main>
  )
}

export default AuthLayout
