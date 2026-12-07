import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import axios from 'axios'
import { Mail } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api/axios'
import AuthLayout from '../components/auth-layout'
import AuthToast from '../components/auth-toast'
import GoogleAuthButton from '../components/google-auth-button'
import PasswordField from '../components/password-field'

type LoginField = 'email' | 'password'

type LoginErrors = Partial<Record<LoginField, string>>

type LaravelErrorResponse = {
  message?: string
  errors?: Partial<Record<LoginField, string[]>>
}

function Login() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [googleError, setGoogleError] = useState(
    () => searchParams.get('google_login') === 'error',
  )
  const [isGoogleRedirecting, setIsGoogleRedirecting] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<LoginErrors>({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (searchParams.get('google_login') !== 'error') return

    const nextParams = new URLSearchParams(searchParams)
    nextParams.delete('google_login')
    setSearchParams(nextParams, { replace: true })
  }, [searchParams, setSearchParams])

  const clearFieldError = (field: LoginField) => {
    setFieldErrors((currentErrors) => {
      if (!currentErrors[field]) return currentErrors

      const nextErrors = { ...currentErrors }
      delete nextErrors[field]
      return nextErrors
    })
    setFormError('')
  }

  const handleEmailChange = (event: ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value)
    clearFieldError('email')
  }

  const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
    setPassword(event.target.value)
    clearFieldError('password')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSubmitting || isGoogleRedirecting) return

    setFieldErrors({})
    setFormError('')
    setGoogleError(false)
    setIsSubmitting(true)

    try {
      await api.get('/sanctum/csrf-cookie')
      await api.post('/api/login', {
        email: email.trim(),
        password,
        remember,
      })

      navigate('/dashboard', { replace: true })
    } catch (error: unknown) {
      if (!axios.isAxiosError<LaravelErrorResponse>(error)) {
        setFormError('Something went wrong. Please try again.')
        return
      }

      if (!error.response) {
        setFormError('Unable to connect to the server. Please try again shortly.')
        return
      }

      const { status, data } = error.response

      if (status === 422) {
        setFieldErrors({
          email: data.errors?.email?.[0],
          password: data.errors?.password?.[0],
        })
        setFormError(data.message ?? 'Please check your email and password.')
        return
      }

      if (status === 419) {
        setFormError('Your login session expired. Please try again.')
        return
      }

      if (status >= 500) {
        setFormError('The server could not log you in. Please try again shortly.')
        return
      }

      setFormError(data.message ?? 'Login failed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleGoogleLogin = () => {
    setGoogleError(false)
    setIsGoogleRedirecting(true)
  }

  return (
    <>
      {googleError && (
        <AuthToast
          type="error"
          title="Google Login Failed"
          message="We couldn't sign you in with Google. Please try again."
        />
      )}

      <AuthLayout
        headingId="login-heading"
        heading="Welcome to Tindahan Tabi"
        subtitle="Log in to manage your tindahan."
      >
        <form className="login__form" onSubmit={handleSubmit} aria-busy={isSubmitting}>
          <div className="login__field">
            <label htmlFor="email">Email Address</label>
            <div
              className={`login__input-wrap${fieldErrors.email ? ' login__input-wrap--error' : ''}`}
            >
              <Mail aria-hidden="true" size={20} strokeWidth={1.8} />
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={handleEmailChange}
                aria-describedby={fieldErrors.email ? 'login-email-error' : undefined}
                aria-invalid={fieldErrors.email ? true : undefined}
                required
              />
            </div>
            {fieldErrors.email && (
              <p className="login__field-error" id="login-email-error" role="alert">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <PasswordField
            id="password"
            name="password"
            label="Password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={handlePasswordChange}
            error={fieldErrors.password}
            required
          />

          <div className="login__options">
            <label className="login__remember">
              <input
                type="checkbox"
                name="remember"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
              />
              <span>Remember me</span>
            </label>
            <Link className="login__text-button" to="/forgot-password">
              Forgot password?
            </Link>
          </div>

          {formError && (
            <p className="login__form-error" role="alert">
              {formError}
            </p>
          )}

          <button
            className="login__submit"
            type="submit"
            disabled={isSubmitting || isGoogleRedirecting}
          >
            {isSubmitting ? 'Logging In...' : 'Log In'}
          </button>

          <GoogleAuthButton
            isRedirecting={isGoogleRedirecting}
            onClick={handleGoogleLogin}
          />
        </form>

        <p className="login__register">
          Don&apos;t have an account?{' '}
          <Link className="login__text-button" to="/register">
            Create account
          </Link>
        </p>
      </AuthLayout>
    </>
  )
}

export default Login
