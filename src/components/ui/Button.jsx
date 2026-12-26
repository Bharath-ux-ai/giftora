import { Link } from 'react-router'

const variants = {
  primary: 'bg-blue text-white hover:bg-charcoal',
  outline: 'border border-charcoal text-charcoal hover:bg-charcoal hover:text-white',
  satin: 'bg-satin text-charcoal hover:bg-white',
}

/** Renders a link when `to` is given, otherwise a button. */
export default function Button({ to, variant = 'primary', className = '', type = 'button', ...props }) {
  const classes = `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-8 py-3 text-base font-semibold transition-colors duration-200 active:translate-y-px disabled:border-line disabled:bg-line disabled:text-muted ${variants[variant]} ${className}`
  return to ? <Link to={to} className={classes} {...props} /> : <button type={type} className={classes} {...props} />
}
