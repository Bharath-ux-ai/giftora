import { Link } from 'react-router'
import { brand } from '../../config/brand.js'

/** Shows the supplied WB monogram lockup alongside the Wrapbloom brand name. */
export default function Wordmark({ className = '' }) {
  return (
    <Link to="/" aria-label={`${brand.name} home`} className={`inline-flex items-center gap-2 leading-none transition-transform duration-150 active:scale-95 sm:gap-2.5 ${className}`}>
      {brand.logo && (
        <img
          src={brand.logo.src}
          alt={brand.logo.alt}
          title={brand.logo.alt}
          width={brand.logo.width}
          height={brand.logo.height}
          className="h-7 w-auto shrink-0 sm:h-9"
        />
      )}
      <span className="font-display text-lg font-semibold tracking-[-0.01em] text-blue sm:text-[1.45rem]">{brand.name}</span>
    </Link>
  )
}
