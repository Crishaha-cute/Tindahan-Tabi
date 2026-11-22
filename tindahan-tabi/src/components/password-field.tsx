import { useState, type InputHTMLAttributes } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'

type PasswordFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'name' | 'type'> & {
  id: string
  name: string
  label: string
  hint?: string
  error?: string
}

function PasswordField({
  id,
  name,
  label,
  hint,
  error,
  ...inputProps
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false)
  const hintId = hint ? `${id}-hint` : undefined
  const errorId = error ? `${id}-error` : undefined
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="login__field">
      <label htmlFor={id}>{label}</label>
      <div className={`login__input-wrap${error ? ' login__input-wrap--error' : ''}`}>
        <LockKeyhole aria-hidden="true" size={20} strokeWidth={1.8} />
        <input
          {...inputProps}
          id={id}
          name={name}
          type={isVisible ? 'text' : 'password'}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
        />
        <button
          className="login__password-toggle"
          type="button"
          aria-label={isVisible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-controls={id}
          aria-pressed={isVisible}
          onClick={() => setIsVisible((visible) => !visible)}
        >
          {isVisible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
      {hint && (
        <p className="login__field-hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="login__field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default PasswordField
