import { Link } from 'react-router'
import { brand } from '../../config/brand.js'

/** Shows the logo file once brand.logo is set. Until then, the brand name set in the display face. */
export default function Wordmark({ className = '' }) {
  return (
    <Link to="/" aria-label={`${brand.name} home`} className={`inline-flex items-center leading-none transition-transform duration-150 active:scale-95 ${className}`}>
      {brand.logo ? (
        <img {...brand.logo} alt="" />
      ) : (
        <span className="font-display text-xl tracking-[0.12em] text-blue sm:text-[1.75rem]">{brand.name}</span>
      )}
    </Link>
  )
}
