import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import Logo from '../components/logo'
import './splash.css'

function Splash() {
  const navigate = useNavigate()

  useEffect(() => {
    const welcomeTimer = window.setTimeout(() => {
      navigate('/welcome', { replace: true })
    }, 1800)

    return () => window.clearTimeout(welcomeTimer)
  }, [navigate])

  return (
    <main className="splash">
      <div className="splash__decoration splash__decoration--left" aria-hidden="true" />
      <div className="splash__decoration splash__decoration--right" aria-hidden="true" />

      <section className="splash__content" aria-labelledby="splash-title">
        <div className="splash__brand">
          <Logo className="splash__logo" />

          <div className="splash__wordmark">
            <h1 id="splash-title">Tindahan Tabi</h1>
            <p>Utang Tracker</p>
          </div>
        </div>

        <div className="splash__loading" role="status" aria-live="polite">
          <div
            className="splash__progress"
            role="progressbar"
            aria-label="Loading Tindahan Tabi"
          >
            <span className="splash__progress-bar" />
          </div>
          <p>Loading your store...</p>
        </div>
      </section>
    </main>
  )
}

export default Splash
