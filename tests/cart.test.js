import { describe, expect, it } from 'vitest'
import { products } from '../src/data/products.js'
import { cartReducer, emptyCart, resolveCart, sanitizeCart } from '../src/lib/cart.js'
import { hasProductPrice, unitPrice } from '../src/lib/money.js'
import { validate } from '../src/lib/validation.js'

const pricedProducts = products.filter(hasProductPrice)
const [product, secondProduct] = pricedProducts
const [variant] = product.variants
const enquiryProduct = products.find((p) => !hasProductPrice(p))
const add = (state, qty, limit = 5) => cartReducer(state, { type: 'add', productId: product.id, variantId: variant.id, qty, limit })

describe('cart', () => {
  it('merges repeat adds and stops at the limit', () => {
    expect(add(add(emptyCart, 2), 9).items).toEqual([{ productId: product.id, variantId: variant.id, qty: 5 }])
  })
  it('does not add a sold-out variant', () => {
    expect(add(emptyCart, 1, 0).items).toEqual([])
  })
  it('drops invalid stored data and ignores any stored price', () => {
    const cart = sanitizeCart({ items: [{ productId: 'a', variantId: 'b', qty: -4 }, { productId: product.id, variantId: variant.id, qty: 2, price: 1 }, null], note: { message: 5 } })
    expect(cart.items).toEqual([{ productId: product.id, variantId: variant.id, qty: 2 }])
    expect(cart.note.message).toBe('')
  })
  it('totals from catalogue prices and flags unpriced or sold-out lines as unavailable', () => {
    const paid = unitPrice(variant)
    const soldOutSecond = { ...secondProduct, variants: [{ ...secondProduct.variants[0], stock: 0 }] }
    const catalog = products.map((p) => (p.id === secondProduct.id ? soldOutSecond : p))
    const cart = resolveCart(
      [
        { productId: product.id, variantId: variant.id, qty: 2 },
        { productId: secondProduct.id, variantId: secondProduct.variants[0].id, qty: 1 },
        { productId: enquiryProduct.id, variantId: enquiryProduct.variants[0].id, qty: 1 },
        { productId: 'gone', variantId: 'gone', qty: 1 },
      ],
      catalog,
    )
    expect(cart.lines).toHaveLength(3)
    expect(cart.subtotal).toBe(paid * 2)
    expect(cart.hasProblem).toBe(true)
  })
  it('keeps different personalizations as separate cart lines and enforces combined variant stock', () => {
    const customItem = products.find((p) => p.personalizationLabel && hasProductPrice(p))
    const limited = { ...customItem.variants[0], stock: 2 }
    const catalog = products.map((p) => (p.id === customItem.id ? { ...p, variants: [limited] } : p))
    let state = cartReducer(emptyCart, { type: 'add', productId: customItem.id, variantId: limited.id, qty: 1, limit: limited.stock, personalization: 'Priya' })
    state = cartReducer(state, { type: 'add', productId: customItem.id, variantId: limited.id, qty: 1, limit: limited.stock, personalization: 'Ananya' })
    state = cartReducer(state, { type: 'add', productId: customItem.id, variantId: limited.id, qty: 1, limit: limited.stock, personalization: 'Meera' })
    expect(state.items).toHaveLength(2)
    expect(state.items.map((i) => i.personalization)).toEqual(['Priya', 'Ananya'])
    const resolved = resolveCart(state.items, catalog)
    expect(resolved.lines.map((l) => l.lineKey)).toEqual([`${limited.id}::Priya`, `${limited.id}::Ananya`])
    expect(resolved.hasProblem).toBe(false)
  })
})

describe('checkout validation', () => {
  const schema = { mobile: 'mobile', email: 'email', pin: 'pin' }
  it('accepts valid Karnataka & Tamil Nadu details', () => {
    expect(validate(schema, { mobile: '+91 98765 43210', email: 'a@b.in', pin: '583101' })).toEqual({})
    expect(validate(schema, { mobile: '+91 98765 43210', email: 'a@b.in', pin: '641001' })).toEqual({})
  })
  it('rejects bad numbers and PIN codes outside the delivery area', () => {
    const errors = validate(schema, { mobile: '12345', email: 'a@b', pin: '110001' })
    expect(Object.keys(errors)).toEqual(['mobile', 'email', 'pin'])
    expect(errors.pin).toMatch(/outside Karnataka & Tamil Nadu/)
  })
})
