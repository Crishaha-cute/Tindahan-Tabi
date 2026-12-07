import { API_BASE_URL } from '../api/axios'

function GoogleIcon() {
  return (
    <svg className="login__google-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285f4"
        d="M21.6 12.23c0-.71-.06-1.4-.18-2.07H12v3.92h5.38a4.6 4.6 0 0 1-2 3.02v2.54h3.24c1.9-1.75 2.98-4.33 2.98-7.41Z"
      />
      <path
        fill="#34a853"
        d="M12 22c2.7 0 4.98-.9 6.63-2.43l-3.24-2.54c-.9.6-2.05.96-3.39.96-2.61 0-4.82-1.76-5.61-4.13H3.04v2.62A10 10 0 0 0 12 22Z"
      />
      <path
        fill="#fbbc05"
        d="M6.39 13.86A6.02 6.02 0 0 1 6.08 12c0-.65.11-1.28.31-1.86V7.52H3.04A10 10 0 0 0 2 12c0 1.61.39 3.14 1.04 4.48l3.35-2.62Z"
      />
      <path
        fill="#ea4335"
        d="M12 6.01c1.47 0 2.79.51 3.83 1.5l2.87-2.88A9.63 9.63 0 0 0 12 2a10 10 0 0 0-8.96 5.52l3.35 2.62C7.18 7.77 9.39 6.01 12 6.01Z"
      />
    </svg>
  )
}

/** Redirects the browser to the backend Google OAuth endpoint. */
function redirectToGoogleAuth() {
  const isLocal =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'

  if (isLocal) {
    const backendUrl =
      API_BASE_URL || import.meta.env.VITE_API_URL || 'http://localhost:8000'
    window.location.assign(`${backendUrl.replace(/\/$/, '')}/auth/google/redirect`)
    return
  }

  const frontend = encodeURIComponent(window.location.origin)
  window.location.assign(`/auth/google/redirect?frontend=${frontend}`)
}

type GoogleAuthButtonProps = {
  disabled?: boolean
  isRedirecting: boolean
  onClick?: () => void
}

/** Shared "Continue with Google" divider and button for auth forms. */
function GoogleAuthButton({
  disabled = false,
  isRedirecting,
  onClick,
}: GoogleAuthButtonProps) {
  const handleClick = () => {
    if (disabled || isRedirecting) return
    onClick?.()
    redirectToGoogleAuth()
  }

  return (
    <>
      <div className="login__divider" aria-hidden="true">
        <span>or continue with</span>
      </div>

      <button
        className="login__google"
        type="button"
        onClick={handleClick}
        disabled={disabled || isRedirecting}
        aria-busy={isRedirecting}
      >
        <GoogleIcon />
        {isRedirecting ? 'Connecting to Google...' : 'Continue with Google'}
      </button>
    </>
  )
}

export default GoogleAuthButton
