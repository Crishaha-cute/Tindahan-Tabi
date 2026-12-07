import { CircleAlert, CircleCheck } from 'lucide-react'
import './auth-toast.css'

type AuthToastProps = {
  type: 'success' | 'error'
  title: string
  message: string
  isExiting?: boolean
}

function AuthToast({ type, title, message, isExiting = false }: AuthToastProps) {
  const Icon = type === 'success' ? CircleCheck : CircleAlert

  return (
    <div
      className={`auth-toast auth-toast--${type}${isExiting ? ' auth-toast--exiting' : ''}`}
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
    >
      <Icon className="auth-toast__icon" aria-hidden="true" strokeWidth={2} />
      <div>
        <p className="auth-toast__title">{title}</p>
        <p className="auth-toast__message">{message}</p>
      </div>
    </div>
  )
}

export default AuthToast
