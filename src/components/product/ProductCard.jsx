import { useState } from 'react'
import { Link } from 'react-router'
import { useCart } from '../../context/CartContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { lineLimit } from '../../lib/cart.js'
import { inStock, hasProductPrice, unitPrice } from '../../lib/money.js'
import Picture from '../ui/Picture.jsx'
import Price from '../ui/Price.jsx'
import WishlistButton from './WishlistButton.jsx'

export default function ProductCard({ product, as: Heading = 'h3' }) {
  const { items, add } = useCart()
  const notify = useToast()
  const [showSecondary, setShowSecondary] = useState(false)
  const cheapest = product.variants.reduce((best, v) => (unitPrice(v) < unitPrice(best) ? v : best))
  const priced = hasProductPrice(product)
  const prices = product.variants.map(unitPrice)
  const varies = priced && Math.max(...prices) > Math.min(...prices)
  const available = inStock(product)
  const badge = !available ? 'Sold out' : priced && cheapest.salePrice != null ? 'Sale' : product.isNew ? 'New' : null
  const primary = product.images[0]
  const secondary = product.images[1]

  const hasPersonalization = Boolean(product.personalizationLabel)
  const choose = product.variants.length > 1 || hasPersonalization
  const inCart = items.filter((i) => i.variantId === cheapest.id).reduce((sum, i) => sum + i.qty, 0)
  const canAdd = priced && available && !choose && inCart < lineLimit(cheapest)
  const photo = { sizes: '(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw' }

  const quickAdd = () => {
    add(product, cheapest, 1)
    notify(`${product.name} added to your cart`, { to: '/cart', label: 'View cart' })
  }

  const enableHoverPreview = () => {
    if (typeof window === 'undefined' || !window.matchMedia || window.matchMedia('(hover: hover)').matches) {
      setShowSecondary(true)
    }
  }

  return (
    <article
      className="group relative flex h-full flex-col"
      onMouseEnter={enableHoverPreview}
      onFocus={() => setShowSecondary(true)}
    >
      <div className="relative overflow-hidden rounded-xl bg-line">
        <Picture {...photo} name={primary?.name} alt={primary?.alt ?? product.name} className={`aspect-4/5 w-full ${available ? '' : 'opacity-60'}`} />
        {showSecondary && secondary?.name && available && (
          <Picture {...photo} name={secondary.name} alt={`${product.name} alternate view`} ariaHidden placeholder={false} className="pointer-events-none absolute inset-0 aspect-4/5 size-full opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        )}
        {badge && <span className={`pointer-events-none absolute top-3 left-3 rounded-md px-2.5 py-1 text-sm leading-tight font-medium ${badge === 'Sale' ? 'bg-pink text-white' : 'bg-paper text-charcoal'}`}>{badge}</span>}
        <WishlistButton product={product} className="absolute top-2 right-2 z-10 rounded-full bg-paper text-charcoal hover:bg-blush" />
      </div>

      <Heading className="mt-4 text-lg leading-snug sm:text-xl">
        <Link to={`/product/${product.slug}`} className="decoration-pink decoration-1 underline-offset-4 after:absolute after:inset-0 group-hover:underline">
          {product.name}
        </Link>
      </Heading>
      <Price variant={cheapest} prefix={varies ? 'From' : undefined} className="mt-1" />
      <div className="relative z-10 mt-auto pt-3">
        {canAdd ? (
          <button type="button" onClick={quickAdd} aria-label={`Add ${product.name} to cart`} className="min-h-11 w-full rounded-xl border border-[#d5c8ce] px-4 text-[0.9375rem] font-semibold text-blue transition-colors hover:border-blue hover:bg-blue hover:text-white">
            Add to cart
          </button>
        ) : (
          <Link to={`/product/${product.slug}`} aria-label={`${!priced ? 'Enquire price for' : choose && available ? (hasPersonalization && product.variants.length === 1 ? 'Personalize' : 'Choose an option for') : 'View'} ${product.name}`} className="flex items-center justify-center text-center min-h-11 w-full rounded-xl border border-[#d5c8ce] px-4 text-[0.9375rem] font-semibold text-blue transition-colors hover:border-blue hover:bg-blue hover:text-white">
            {!priced ? 'Enquire price' : choose && available ? (hasPersonalization && product.variants.length === 1 ? 'Personalize' : 'Choose option') : 'View gift'}
          </Link>
        )}
      </div>
    </article>
  )
}
