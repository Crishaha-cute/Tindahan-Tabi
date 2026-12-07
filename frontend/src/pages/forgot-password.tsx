import { useState, type FormEvent } from 'react'
import { ArrowLeft, Mail } from 'lucide-react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import PasswordField from '../components/password-field'
import AuthLayout from '../components/auth-layout'

function ForgotPassword() {
  const [searchParams] = useSearchParams()
  const { token: routeToken } = useParams()
  const token = routeToken ?? searchParams.get('token')
  const emailFromLink = searchParams.get('email') ?? ''
  const [email, setEmail] = useState(emailFromLink)
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (token && password !== passwordConfirmation) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    setMessage('')
    setError('')
    try {
      await api.get('/sanctum/csrf-cookie')
      if (token) {
        const response = await api.post('/api/reset-password', {
          token,
          email,
          password,
          password_confirmation: passwordConfirmation,
        })
        setMessage(response.data.message)
      } else {
        const response = await api.post('/api/forgot-password', { email })
        setMessage(response.data.message)
      }
    } catch (caught) {
      if (caught && typeof caught === 'object' && 'response' in caught) {
        const response = (caught as { response?: { data?: { message?: string } } }).response
        setError(response?.data?.message ?? 'Unable to complete the request.')
      } else {
        setError('Unable to reach the server. Please try again.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      headingId="forgot-password-heading"
      heading={token ? 'Reset your password' : 'Forgot your password?'}
      subtitle={token ? 'Enter a new password for your account.' : "Enter your email and we'll help you reset your password."}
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
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={busy}
                  required
                />
              </div>
            </div>
            {token && (
              <>
                <PasswordField
                  id="reset-password"
                  name="password"
                  label="New Password"
                  autoComplete="new-password"
                  placeholder="Enter a new password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                />
                <PasswordField
                  id="reset-password-confirmation"
                  name="password_confirmation"
                  label="Confirm New Password"
                  autoComplete="new-password"
                  placeholder="Enter the password again"
                  value={passwordConfirmation}
                  onChange={(event) => setPasswordConfirmation(event.target.value)}
                  required
                />
              </>
            )}

            {message && <p className="login__form-success" role="status">{message}</p>}
            {error && <p className="login__form-error" role="alert">{error}</p>}
            <button className="login__submit" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : token ? 'Reset Password' : 'Send Reset Link'}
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
