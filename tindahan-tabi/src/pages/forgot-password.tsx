import type { FormEvent } from 'react'
import { ArrowLeft, Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/auth-layout'

function ForgotPassword() {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
  }

  return (
    <AuthLayout
      headingId="forgot-password-heading"
      heading="Forgot your password?"
      subtitle="Enter your email and we'll help you reset your password."
    >
      <form className="login__form" onSubmit={handleSubmit}>
            <div className="login__field">
              <label htmlFor="reset-email">Email Address</label>
              <div className="login__input-wrap">
                <Mail aria-hidden="true" size={20} strokeWidth={1.8} />
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                />
              </div>
            </div>

            <button className="login__submit" type="submit">
              Send Reset Link
            </button>
      </form>

      <p className="login__register">
        <Link className="login__text-button login__back-link" to="/login">
          <ArrowLeft aria-hidden="true" size={16} strokeWidth={2} />
          Back to Login
        </Link>
      </p>
    </AuthLayout>
  )
}

export default ForgotPassword
