import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { categories } from '../src/data/categories.js'
import { occasions } from '../src/data/occasions.js'
import { products } from '../src/data/products.js'
import { fromPrice } from '../src/lib/money.js'
import { filterProducts } from '../src/services/catalogFilters.js'

describe('demo catalogue', () => {
  it('has the requested number of products per category', () => {
    const counts = Object.fromEntries(categories.map((c) => [c.slug, products.filter((p) => p.category === c.slug).length]))
    expect(counts).toEqual({ birthday: 6, anniversary: 4, 'chocolate-treats': 5, 'self-care': 4, corporate: 3, personalized: 2 })
  })
  it('has unique ids, slugs and variant SKUs', () => {
    for (const list of [products.map((p) => p.id), products.map((p) => p.slug), products.flatMap((p) => p.variants.map((v) => v.sku))]) {
      expect(new Set(list).size).toBe(list.length)
    }
  })
  it('has at least two existing photos per product, and never reuses a lead photo', () => {
    for (const p of products) {
      expect(p.images.length).toBeGreaterThan(1)
      for (const i of p.images) for (const w of [480, 960]) expect(existsSync(`public/images/${i.name}-${w}.webp`), i.name).toBe(true)
    }
    expect(new Set(products.map((p) => p.images[0].name)).size).toBe(24)
  })
  it('uses known occasions and a sale price below the price', () => {
    for (const p of products) {
      for (const o of p.occasions) expect(occasions.map((x) => x.value)).toContain(o)
      for (const v of p.variants) if (v.salePrice != null) expect(v.salePrice).toBeLessThan(v.price)
    }
  })
})

describe('filterProducts', () => {
  it('combines category, price, occasion and stock', () => {
    const found = filterProducts(products, { category: 'birthday', max: 1500, occasion: 'thank-you', available: true })
    expect(found.map((p) => p.slug)).toEqual(['tea-for-one'])
  })
  it('sorts by the price actually paid', () => {
    const prices = filterProducts(products, { sort: 'price-asc' }).map(fromPrice)
    expect(prices).toEqual([...prices].sort((a, b) => a - b))
  })
  it('searches names, contents and SKUs, and tolerates plurals', () => {
    expect(filterProducts(products, { q: 'candles' }).length).toBeGreaterThan(3)
    expect(filterProducts(products, { q: 'GFT-PRS-001' })).toHaveLength(1)
    expect(filterProducts(products, { q: 'zzzz' })).toHaveLength(0)
  })
  it('hides inactive products', () => {
    expect(filterProducts([{ ...products[0], active: false }])).toHaveLength(0)
  })
})
