import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Logo from './logo'
import './legal-page.css'

export type LegalSection = {
  heading: string
  content: ReactNode
}

type LegalPageProps = {
  title: string
  introduction: string
  sections: LegalSection[]
  relatedLink: {
    label: string
    to: string
  }
}

function LegalPage({ title, introduction, sections, relatedLink }: LegalPageProps) {
  return (
    <main className="legal-page">
      <header className="legal-page__header">
        <Link className="legal-page__brand" to="/welcome" aria-label="Tindahan Tabi home">
          <Logo className="legal-page__logo" title="" />
          <span>
            <strong>Tindahan Tabi</strong>
            <small>Utang Tracker</small>
          </span>
        </Link>
      </header>

      <article className="legal-page__article">
        <header className="legal-page__title-block">
          <p className="legal-page__eyebrow">Tindahan Tabi</p>
          <h1>{title}</h1>
          <p className="legal-page__updated">Last updated: October 2026</p>
          <p className="legal-page__introduction">{introduction}</p>
        </header>

        <div className="legal-page__sections">
          {sections.map(({ heading, content }) => (
            <section key={heading}>
              <h2>{heading}</h2>
              {content}
            </section>
          ))}
        </div>

        <footer className="legal-page__footer">
          <Link to="/welcome">Back to Tindahan Tabi</Link>
          <span aria-hidden="true">•</span>
          <Link to={relatedLink.to}>{relatedLink.label}</Link>
        </footer>
      </article>
    </main>
  )
}

export default LegalPage
