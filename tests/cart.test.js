import { describe, expect, it } from 'vitest'
import { products } from '../src/data/products.js'
import { cartReducer, emptyCart, resolveCart, sanitizeCart } from '../src/lib/cart.js'
import { validate } from '../src/lib/validation.js'

const [product] = products
const [variant] = product.variants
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
  it('totals from catalogue prices and flags stock problems', () => {
    const soldOut = products.find((p) => p.variants[0].stock === 0)
    const cart = resolveCart(
      [{ productId: product.id, variantId: variant.id, qty: 2 }, { productId: soldOut.id, variantId: soldOut.variants[0].id, qty: 1 }, { productId: 'gone', variantId: 'gone', qty: 1 }],
      products,
    )
    expect(cart.lines).toHaveLength(2)
    expect(cart.subtotal).toBe(1899 * 2)
    expect(cart.hasProblem).toBe(true)
  })
  it('keeps different personalizations as separate cart lines and enforces combined variant stock', () => {
    const candle = products.find((p) => p.slug === 'signature-candle')
    const jasmine = candle.variants[1] // stock: 2
    let state = cartReducer(emptyCart, { type: 'add', productId: candle.id, variantId: jasmine.id, qty: 1, limit: jasmine.stock, personalization: 'Priya' })
    state = cartReducer(state, { type: 'add', productId: candle.id, variantId: jasmine.id, qty: 1, limit: jasmine.stock, personalization: 'Ananya' })
    state = cartReducer(state, { type: 'add', productId: candle.id, variantId: jasmine.id, qty: 1, limit: jasmine.stock, personalization: 'Meera' })
    expect(state.items).toHaveLength(2)
    expect(state.items.map((i) => i.personalization)).toEqual(['Priya', 'Ananya'])
    const resolved = resolveCart(state.items, products)
    expect(resolved.lines.map((l) => l.lineKey)).toEqual([`${jasmine.id}::Priya`, `${jasmine.id}::Ananya`])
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
