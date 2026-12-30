import { useId, useState } from 'react'
import Icon from './Icon.jsx'

/** Labelled input, textarea or select, with its hint, password toggle and error linked for screen readers. */
export default function Field({ label, error, hint, as: Control = 'input', optional = false, hideOptionalText = false, className = '', children, type, ...props }) {
  const id = useId()
  const [showPassword, setShowPassword] = useState(false)
  const isPassword = Control === 'input' && type === 'password'
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined

  const control = (
    <Control
      id={id}
      type={isPassword ? (showPassword ? 'text' : 'password') : type}
      className={`field ${isPassword ? 'pr-12' : ''}`}
      aria-invalid={error ? true : undefined}
      aria-describedby={described}
      aria-required={!optional || undefined}
      {...props}
    >
      {children}
    </Control>
  )

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-medium">
        {label} {optional && !hideOptionalText && <span className="font-normal text-muted">(optional)</span>}
      </label>
      {isPassword ? (
        <div className="relative">
          {control}
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? `Hide ${label}` : `Show ${label}`}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted transition-colors hover:text-charcoal disabled:pointer-events-none disabled:opacity-50"
          >
            <Icon name={showPassword ? 'eyeOff' : 'eye'} size={18} />
          </button>
        </div>
      ) : (
        control
      )}
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  )
}
