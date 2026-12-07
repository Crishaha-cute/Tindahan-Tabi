import { Link } from 'react-router-dom'
import ActionLink from '../components/action-link'
import OnboardingIllustration from '../components/onboarding-illustration'
import './onboarding.css'

type OnboardingPageProps = {
  illustration: 'utang' | 'payments' | 'products'
  title: string
  description: string
  step: 1 | 2 | 3
  buttonText: 'Next' | 'Get Started'
  nextRoute: string
}

function OnboardingPage({
  illustration,
  title,
  description,
  step,
  buttonText,
  nextRoute,
}: OnboardingPageProps) {
  return (
    <main className="onboarding">
      <div className="onboarding__decoration" aria-hidden="true" />

      <article className="onboarding__content" aria-labelledby={`onboarding-${illustration}-title`}>
        <header className="onboarding__topbar">
          <Link className="onboarding__skip" to="/login">
            Skip
          </Link>
        </header>

        <div className="onboarding__illustration">
          <OnboardingIllustration variant={illustration} />
        </div>

        <div className="onboarding__copy">
          <h1 id={`onboarding-${illustration}-title`}>{title}</h1>
          <p>{description}</p>
        </div>

        <footer className="onboarding__footer">
          <ol className="onboarding__progress" aria-label={`Step ${step} of 3`}>
            {[1, 2, 3].map((progressStep) => (
              <li
                className={progressStep === step ? 'onboarding__dot onboarding__dot--active' : 'onboarding__dot'}
                aria-current={progressStep === step ? 'step' : undefined}
                key={progressStep}
              >
                <span className="onboarding__sr-only">
                  Step {progressStep}{progressStep === step ? ', current step' : ''}
                </span>
              </li>
            ))}
          </ol>

          <ActionLink to={nextRoute}>{buttonText}</ActionLink>
        </footer>
      </article>
    </main>
  )
}

export default OnboardingPage
