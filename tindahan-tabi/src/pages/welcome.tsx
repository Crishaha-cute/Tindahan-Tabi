import { ArrowRight, HandCoins, PackageSearch, ReceiptText } from 'lucide-react'
import { Link } from 'react-router-dom'
import ActionLink from '../components/action-link'
import Logo from '../components/logo'
import WelcomeIllustration from '../components/welcome-illustration'
import './welcome.css'

const features = [
  {
    title: 'Track Customer Utang',
    description: 'Keep a clear record of balances.',
    icon: ReceiptText,
  },
  {
    title: 'Record Payments',
    description: 'Easily update and monitor payments.',
    icon: HandCoins,
  },
  {
    title: 'Manage Products',
    description: 'Organize your store items and prices.',
    icon: PackageSearch,
  },
]

function Welcome() {
  return (
    <main className="welcome">
      <div className="welcome__leaf welcome__leaf--top" aria-hidden="true" />
      <div className="welcome__leaf welcome__leaf--bottom" aria-hidden="true" />

      <div className="welcome__layout">
        <section className="welcome__hero" aria-labelledby="welcome-title">
          <header className="welcome__brand">
            <Logo className="welcome__logo" title="" />
            <h1 id="welcome-title">Tindahan Tabi</h1>
            <p lang="fil">
              Mas maayos na tindahan,
              <br />
              mas malapit na kapitbahay.
            </p>
          </header>

          <div className="welcome__illustration">
            <WelcomeIllustration />
          </div>
        </section>

        <section className="welcome__details" aria-label="What Tindahan Tabi can do">
          

          <div className="welcome__features">
            {features.map(({ title, description, icon: Icon }) => (
              <article className="welcome__feature" key={title}>
                <span className="welcome__feature-icon" aria-hidden="true">
                  <Icon size={22} strokeWidth={1.9} />
                </span>
                <div>
                  <h2>{title}</h2>
                  <p>{description}</p>
                </div>
              </article>
            ))}
          </div>

          <nav className="welcome__actions" aria-label="Continue onboarding">
            <ActionLink to="/onboarding/utang">
              Get Started
              <ArrowRight
                className="welcome__next-icon"
                aria-hidden="true"
                size={17}
                strokeWidth={2}
              />
            </ActionLink>
            
          </nav>

          <footer className="welcome__legal">
            <nav aria-label="Legal information">
              <Link to="/privacy">Privacy Policy</Link>
              <span aria-hidden="true">•</span>
              <Link to="/terms">Terms of Service</Link>
            </nav>
            <p>© 2026 Tindahan Tabi. All rights reserved.</p>
          </footer>
        </section>
      </div>
    </main>
  )
}

export default Welcome
