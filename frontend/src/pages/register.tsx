import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import axios from 'axios'
import { Mail, UserRound } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../api/axios'
import AuthLayout from '../components/auth-layout'
import AuthToast from '../components/auth-toast'
import GoogleAuthButton from '../components/google-auth-button'
import PasswordField from '../components/password-field'

type RegisterField = 'name' | 'email' | 'password' | 'password_confirmation'

type RegisterErrors = Partial<Record<RegisterField, string>>

type LaravelErrorResponse = {
  message?: string
  errors?: Partial<Record<RegisterField, string[]>>
}

type ToastMessage = {
  type: 'success' | 'error'
  title: string
  message: string
}

function Register() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [passwordMatchError, setPasswordMatchError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<RegisterErrors>({})
  const [toast, setToast] = useState<ToastMessage | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isGoogleRedirecting, setIsGoogleRedirecting] = useState(false)
  const [registrationSucceeded, setRegistrationSucceeded] = useState(false)

  useEffect(() => {
    if (!registrationSucceeded) return

    const redirectTimer = window.setTimeout(() => {
      navigate('/login', { replace: true })
    }, 2000)

    return () => window.clearTimeout(redirectTimer)
  }, [navigate, registrationSucceeded])

  const showRegistrationError = (message: string) => {
    setToast({
      type: 'error',
      title: 'Registration Failed',
      message,
    })
  }

  const clearFieldError = (field: RegisterField) => {
    setFieldErrors((currentErrors) => {
      if (!currentErrors[field]) return currentErrors

      const nextErrors = { ...currentErrors }
      delete nextErrors[field]
      return nextErrors
    })
  }

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value)
    clearFieldError('name')
  }

  const handleEmailChange = (event: ChangeEvent<HTMLInputElement>) => {
    setEmail(event.target.value)
    clearFieldError('email')
  }

  const handlePasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextPassword = event.target.value
    setPassword(nextPassword)
    clearFieldError('password')

    if (passwordMatchError) {
      setPasswordMatchError(
        nextPassword === confirmPassword ? '' : 'Passwords must match.',
      )
    }
  }

  const handleConfirmPasswordChange = (event: ChangeEvent<HTMLInputElement>) => {
    const nextConfirmation = event.target.value
    setConfirmPassword(nextConfirmation)
    clearFieldError('password_confirmation')
    clearFieldError('password')

    if (passwordMatchError) {
      setPasswordMatchError(
        password === nextConfirmation ? '' : 'Passwords must match.',
      )
    }
  }

  const handleGoogleRegister = () => {
    setToast(null)
    setIsGoogleRedirecting(true)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (isSubmitting || registrationSucceeded || isGoogleRedirecting) return

    setToast(null)

    if (password !== confirmPassword) {
      setPasswordMatchError('Passwords must match.')
      showRegistrationError('Please make sure both passwords match.')
      return
    }

    setPasswordMatchError('')
    setFieldErrors({})
    setIsSubmitting(true)

    try {
      await api.get('/sanctum/csrf-cookie')
      await api.post('/api/register', {
        name: name.trim(),
        email: email.trim(),
        password,
        password_confirmation: confirmPassword,
      })

      setToast({
        type: 'success',
        title: 'Account Created!',
        message: 'Your account has been created successfully. You can now log in.',
      })
      setRegistrationSucceeded(true)
    } catch (error: unknown) {
      if (!axios.isAxiosError<LaravelErrorResponse>(error)) {
        showRegistrationError('Something went wrong. Please try again.')
        return
      }

      if (!error.response) {
        showRegistrationError(
          'Unable to connect to the server. Make sure Laravel is running at http://localhost:8000.',
        )
        return
      }

      const { status, data } = error.response

      if (status === 422) {
        const validationErrors: RegisterErrors = {
          name: data.errors?.name?.[0],
          email: data.errors?.email?.[0],
          password: data.errors?.password?.[0],
          password_confirmation: data.errors?.password_confirmation?.[0],
        }

        setFieldErrors(validationErrors)
        showRegistrationError(
          data.message ??
            Object.values(validationErrors).find(Boolean) ??
            'Please check your details and try again.',
        )
        return
      }

      if (status === 419) {
        showRegistrationError('Your registration session expired. Please try again.')
        return
      }

      if (status >= 500) {
        showRegistrationError('The server could not create your account. Please try again.')
        return
      }

      showRegistrationError(data.message ?? 'Registration failed. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <>
      {toast && <AuthToast type={toast.type} title={toast.title} message={toast.message} />}

      <AuthLayout
        headingId="register-heading"
        heading="Create your account"
        subtitle="Start managing your tindahan with a simple, reliable ledger."
      >
        <form
          className="login__form"
          onSubmit={handleSubmit}
          aria-busy={isSubmitting || registrationSucceeded}
        >
          <div className="login__field">
            <label htmlFor="full-name">Full Name</label>
            <div
              className={`login__input-wrap${fieldErrors.name ? ' login__input-wrap--error' : ''}`}
            >
              <UserRound aria-hidden="true" size={20} strokeWidth={1.8} />
              <input
                id="full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder="Enter your full name"
                value={name}
                onChange={handleNameChange}
                aria-describedby={fieldErrors.name ? 'full-name-error' : undefined}
                aria-invalid={fieldErrors.name ? true : undefined}
                required
              />
            </div>
            {fieldErrors.name && (
              <p className="login__field-error" id="full-name-error" role="alert">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="login__field">
            <label htmlFor="register-email">Email Address</label>
            <div
              className={`login__input-wrap${fieldErrors.email ? ' login__input-wrap--error' : ''}`}
            >
              <Mail aria-hidden="true" size={20} strokeWidth={1.8} />
              <input
                id="register-email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={handleEmailChange}
                aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
                aria-invalid={fieldErrors.email ? true : undefined}
                required
              />
            </div>
            {fieldErrors.email && (
              <p className="login__field-error" id="register-email-error" role="alert">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <PasswordField
            id="register-password"
            name="password"
            label="Password"
            autoComplete="new-password"
            placeholder="Create a password"
            minLength={8}
            hint="Use at least 8 characters."
            value={password}
            onChange={handlePasswordChange}
            error={fieldErrors.password}
            required
          />

          <PasswordField
            id="confirm-password"
            name="confirmPassword"
            label="Confirm Password"
            autoComplete="new-password"
            placeholder="Enter your password again"
            minLength={8}
            value={confirmPassword}
            onChange={handleConfirmPasswordChange}
            error={passwordMatchError || fieldErrors.password_confirmation}
            required
          />

          <button
            className="login__submit"
            type="submit"
            disabled={isSubmitting || registrationSucceeded || isGoogleRedirecting}
          >
            {registrationSucceeded
              ? 'Account Created'
              : isSubmitting
                ? 'Creating Account...'
                : 'Create Account'}
          </button>

          <GoogleAuthButton
            disabled={isSubmitting || registrationSucceeded}
            isRedirecting={isGoogleRedirecting}
            onClick={handleGoogleRegister}
          />
        </form>

        <p className="login__register">
          Already have an account?{' '}
          <Link className="login__text-button" to="/login">
            Log in
          </Link>
        </p>
      </AuthLayout>
    </>
  )
}

export default Register
