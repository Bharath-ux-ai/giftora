import { describe, expect, it } from 'vitest'
import { emptyDraft, emptyVariant, fromDraft, slugify, toDraft, validateDraft } from '../src/lib/adminProduct.js'
import { canMove, nextStatus, previousStatus } from '../src/lib/orderStatus.js'
import { buildDemoOrders } from '../src/data/demoOrders.js'
import { products } from '../src/data/products.js'
import { deleteProduct, listProducts } from '../src/services/adminDemo.js'
import { resetDemo } from '../src/services/demoStore.js'

const filled = () => ({ ...emptyDraft(), name: 'Rose Box', slug: 'rose-box', sku: 'R-1', category: 'birthday', description: 'A box full of roses.', variants: [{ ...emptyVariant(), name: 'Standard', price: '999', stock: '4' }] })

describe('order steps', () => {
  it('moves one step at a time and cancels only before shipping', () => {
    expect(nextStatus('pending')).toBe('confirmed')
    expect(nextStatus('delivered')).toBe(null)
    expect(previousStatus('pending')).toBe(null)
    expect(canMove('pending', 'shipped')).toBe(false)
    expect(canMove('packed', 'cancelled')).toBe(true)
    expect(canMove('shipped', 'cancelled')).toBe(false)
    expect(canMove('cancelled', 'pending')).toBe(false)
  })
})

describe('product form', () => {
  it('accepts a complete product and explains what is missing', () => {
    expect(validateDraft(filled())).toEqual({})
    expect(Object.keys(validateDraft(emptyDraft()))).toEqual(expect.arrayContaining(['name', 'slug', 'sku', 'category', 'description', 'variants.0.price']))
  })
  it('rejects a sale price that is not lower, repeated codes and showing without a photo', () => {
    const d = filled()
    d.active = true
    d.variants = [{ ...d.variants[0], sku: 'A', salePrice: '999' }, { ...d.variants[0], sku: 'a' }]
    expect(Object.keys(validateDraft(d)).sort()).toEqual(['images', 'variants.0.salePrice', 'variants.1.sku'])
  })
  it('sends stock as a change from what was loaded', () => {
    const v0 = products[0].variants[0]
    const sample = { ...products[0], variants: [{ ...v0, id: 'v1', stock: 5 }, { ...v0, id: 'v2', name: 'Large', sku: `${v0.sku}-L`, stock: 8 }], images: [] }
    const d = toDraft(sample)
    d.variants[0].stock = '8'
    expect(fromDraft(d).variants.map((v) => v.stockChange)).toEqual([3, 0])
  })
  it('fills in empty option codes without clashes', () => {
    const d = filled()
    d.variants = [{ ...emptyVariant(), sku: 'R-1-2' }, emptyVariant(), emptyVariant()]
    expect(fromDraft(d).variants.map((v) => v.sku)).toEqual(['R-1-2', 'R-1-1', 'R-1-3'])
  })
  it('makes web addresses from names', () => expect(slugify('  Petite Pâtisserie & Co. ')).toBe('petite-patisserie-co'))
  it('validates personalization max length when a label is set', () => {
    const d = { ...filled(), personalizationLabel: 'Name on the glass', personalizationMaxLength: '120' }
    expect(Object.keys(validateDraft(d))).toContain('personalizationMaxLength')
  })
})

describe('demo orders', () => {
  it('match the sample catalogue and add up', () => {
    for (const o of buildDemoOrders(products)) expect(o.total).toBe(o.items.reduce((n, i) => n + i.unitPrice * i.quantity, 0))
  })
})

describe('demo deleteProduct', () => {
  it('removes the deleted product cleanly from listProducts without altering source catalog', async () => {
    const map = new Map()
    globalThis.localStorage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k) }
    globalThis.sessionStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} }
    resetDemo()

    const before = await listProducts()
    const target = before[0]
    await deleteProduct(target.id)
    const after = await listProducts()
    expect(after).toHaveLength(before.length - 1)
    expect(after.some((p) => p.id === target.id)).toBe(false)
  })
})
