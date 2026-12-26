import { useState } from 'react'
import { store } from '../../config/store.js'
import { useCart } from '../../context/CartContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { lineLimit } from '../../lib/cart.js'
import Button from '../ui/Button.jsx'
import Price from '../ui/Price.jsx'
import QuantityInput from '../ui/QuantityInput.jsx'
import VariantPicker from './VariantPicker.jsx'
import WishlistButton from './WishlistButton.jsx'

export default function BuyBox({ product }) {
  const [variantId, setVariantId] = useState((product.variants.find((v) => v.stock > 0) ?? product.variants[0]).id)
  const [qty, setQty] = useState(1)
  const { items, add } = useCart()
  const notify = useToast()

  const variant = product.variants.find((v) => v.id === variantId)
  const inCart = items.find((i) => i.variantId === variantId)?.qty ?? 0
  const room = lineLimit(variant) - inCart
  const soldOut = variant.stock === 0
  const amount = Math.min(qty, Math.max(room, 1))

  const addToCart = () => {
    add(product, variant, amount)
    setQty(1)
    notify(`${product.name} added to your cart`, { to: '/cart', label: 'View cart' })
  }

  return (
    <div className="space-y-7">
      <Price variant={variant} className="text-2xl" />
      <VariantPicker variants={product.variants} value={variantId} onChange={(id) => { setVariantId(id); setQty(1) }} />
      <div>
        <div className="flex flex-wrap gap-4">
          {!soldOut && room > 0 && <QuantityInput value={amount} max={room} onChange={setQty} label="Quantity" />}
          <Button onClick={addToCart} disabled={room <= 0} className="flex-1">
            {soldOut ? 'Sold out' : room <= 0 ? 'All available are in your cart' : 'Add to cart'}
          </Button>
        </div>
        {!soldOut && variant.stock <= store.lowStockAt && <p className="mt-3 text-[0.9375rem] text-champagne-deep">Only {variant.stock} left</p>}
        {soldOut && <p className="mt-3 text-[0.9375rem] text-muted">Save it to your wishlist and check back later.</p>}
      </div>
      <WishlistButton product={product} withLabel className="link" />
    </div>
  )
}
