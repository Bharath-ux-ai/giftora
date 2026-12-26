import { useId } from 'react'

/** Labelled input, textarea or select, with its hint and error linked for screen readers. */
export default function Field({ label, error, hint, as: Control = 'input', optional = false, className = '', children, ...props }) {
  const id = useId()
  const described = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-medium">
        {label} {optional && <span className="font-normal text-muted">(optional)</span>}
      </label>
      <Control id={id} className="field" aria-invalid={error ? true : undefined} aria-describedby={described} aria-required={!optional || undefined} {...props}>
        {children}
      </Control>
      {hint && <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-sm text-danger">{error}</p>}
    </div>
  )
}
