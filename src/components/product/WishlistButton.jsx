import { useToast } from '../../context/ToastContext.jsx'
import { useWishlist } from '../../context/WishlistContext.jsx'
import Icon from '../ui/Icon.jsx'

export default function WishlistButton({ product, withLabel = false, className = '' }) {
  const { has, toggle } = useWishlist()
  const notify = useToast()
  const saved = has(product.id)
  const onClick = () => {
    toggle(product.id)
    notify(saved ? 'Removed from your wishlist' : 'Saved to your wishlist', saved ? undefined : { to: '/wishlist', label: 'View wishlist' })
  }
  return (
    <button type="button" onClick={onClick} aria-pressed={saved} aria-label={withLabel ? undefined : `Save ${product.name}`} className={`inline-flex min-h-11 min-w-11 items-center justify-center gap-2 transition-colors ${className}`}>
      <Icon name="heart" filled={saved} className={saved ? 'text-pink' : ''} />
      {withLabel && (saved ? 'Saved to wishlist' : 'Save to wishlist')}
    </button>
  )
}
