import { useRef, useState } from 'react'
import { store } from '../../config/store.js'
import { useCart } from '../../context/CartContext.jsx'
import { useToast } from '../../context/ToastContext.jsx'
import { lineLimit } from '../../lib/cart.js'
import { hasPrice } from '../../lib/money.js'
import Button from '../ui/Button.jsx'
import Field from '../ui/Field.jsx'
import Price from '../ui/Price.jsx'
import QuantityInput from '../ui/QuantityInput.jsx'
import { buildWhatsAppUrl } from '../ui/WhatsAppButton.jsx'
import VariantPicker from './VariantPicker.jsx'
import WishlistButton from './WishlistButton.jsx'

export default function BuyBox({ product }) {
  const [variantId, setVariantId] = useState((product.variants.find((v) => v.stock > 0) ?? product.variants[0]).id)
  const [qty, setQty] = useState(1)
  const [customText, setCustomText] = useState('')
  const [customError, setCustomError] = useState('')
  const customRef = useRef(null)
  const { items, add } = useCart()
  const notify = useToast()

  const variant = product.variants.find((v) => v.id === variantId)
  const priced = hasPrice(variant)
  const inCart = items.filter((i) => i.variantId === variantId).reduce((sum, i) => sum + i.qty, 0)
  const room = lineLimit(variant) - inCart
  const soldOut = variant.stock === 0
  const amount = Math.min(qty, Math.max(room, 1))
  const personalizationLabel = product.personalizationLabel?.trim() || ''
  const maxCustomLength = product.personalizationMaxLength || 24
  const whatsappUrl = buildWhatsAppUrl(
    store.contact.whatsapp,
    `Hi Wrapbloom, please share the price, MOQ and customization details for "${product.name}".`,
  )

  const addToCart = () => {
    if (!priced) return
    if (personalizationLabel) {
      const clean = customText.trim()
      if (!clean) {
        setCustomError(`Enter ${personalizationLabel.toLowerCase()}`)
        customRef.current?.focus()
        return
      }
      add(product, variant, amount, clean)
      setCustomText('')
      setCustomError('')
      setQty(1)
      notify(`${product.name} (“${clean}”) added to your cart`, { to: '/cart', label: 'View cart' })
      return
    }
    add(product, variant, amount)
    setQty(1)
    notify(`${product.name} added to your cart`, { to: '/cart', label: 'View cart' })
  }

  return (
    <div className="space-y-7">
      <Price variant={variant} className="text-2xl" />
      <VariantPicker variants={product.variants} value={variantId} onChange={(id) => { setVariantId(id); setQty(1) }} />
      {priced && personalizationLabel && (
        <Field
          ref={customRef}
          label={personalizationLabel}
          maxLength={maxCustomLength}
          value={customText}
          error={customError}
          placeholder="e.g. Priya"
          hint={`${maxCustomLength - customText.length} of ${maxCustomLength} characters left`}
          onChange={(e) => {
            setCustomText(e.target.value)
            if (customError) setCustomError('')
          }}
        />
      )}
      {priced ? (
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
      ) : (
        <div className="rounded-xl border border-satin bg-blush/60 p-4">
          <p className="mb-3 text-sm text-charcoal/85">Pricing varies by design, customization and order quantity (MOQ). Message us on WhatsApp for an instant quote.</p>
          <a
            href={whatsappUrl || '/contact'}
            target={whatsappUrl ? '_blank' : undefined}
            rel={whatsappUrl ? 'noreferrer' : undefined}
            className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-charcoal"
          >
            Enquire price on WhatsApp
          </a>
        </div>
      )}
      <WishlistButton product={product} withLabel className="link" />
    </div>
  )
}
