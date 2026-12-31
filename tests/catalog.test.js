import { describe, expect, it } from 'vitest'
import { existsSync } from 'node:fs'
import { categories } from '../src/data/categories.js'
import { occasions } from '../src/data/occasions.js'
import { products } from '../src/data/products.js'
import { fromPrice, hasProductPrice } from '../src/lib/money.js'
import { filterProducts } from '../src/services/catalogFilters.js'

describe('wrapbloom 30-product catalogue', () => {
  it('has 30 products across the 6 store categories', () => {
    const counts = Object.fromEntries(categories.map((c) => [c.slug, products.filter((p) => p.category === c.slug).length]))
    expect(products).toHaveLength(30)
    expect(counts).toEqual({
      'pichwai-festive': 8,
      'tin-boxes': 7,
      'gift-hampers': 6,
      personalized: 5,
      'wedding-favors': 2,
      'kids-gifts': 2,
    })
  })
  it('has unique ids, slugs and variant SKUs', () => {
    for (const list of [products.map((p) => p.id), products.map((p) => p.slug), products.flatMap((p) => p.variants.map((v) => v.sku))]) {
      expect(new Set(list).size).toBe(list.length)
    }
  })
  it('has at least two existing WebP photos per product and unique lead photos across all 30 items', () => {
    for (const p of products) {
      expect(p.images.length).toBeGreaterThan(1)
      for (const i of p.images) for (const w of [480, 960]) expect(existsSync(`public/images/${i.name}-${w}.webp`), i.name).toBe(true)
    }
    expect(new Set(products.map((p) => p.images[0].name)).size).toBe(30)
  })
  it('uses known occasions and valid sale prices below regular prices', () => {
    for (const p of products) {
      for (const o of p.occasions) expect(occasions.map((x) => x.value)).toContain(o)
      for (const v of p.variants) if (v.salePrice != null) expect(v.salePrice).toBeLessThan(v.price)
    }
  })
})

describe('filterProducts', () => {
  it('combines category, price, occasion and stock while excluding unpriced enquiry items from price bounds', () => {
    const found = filterProducts(products, { category: 'tin-boxes', max: 100, occasion: 'wedding', available: true })
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((p) => hasProductPrice(p) && fromPrice(p) <= 100)).toBe(true)
  })
  it('sorts priced items by paid price and places Price on request items after priced ones', () => {
    const sorted = filterProducts(products, { sort: 'price-asc' })
    const priced = sorted.filter(hasProductPrice).map(fromPrice)
    expect(priced).toEqual([...priced].sort((a, b) => a - b))
    const firstUnpriced = sorted.findIndex((p) => !hasProductPrice(p))
    if (firstUnpriced !== -1) {
      expect(sorted.slice(firstUnpriced).every((p) => !hasProductPrice(p))).toBe(true)
    }
  })
  it('searches names, contents and SKUs, and tolerates plurals', () => {
    expect(filterProducts(products, { q: 'pichwai' }).length).toBeGreaterThan(4)
    expect(filterProducts(products, { q: 'WB-PIC-001' })).toHaveLength(1)
    expect(filterProducts(products, { q: 'zzzz' })).toHaveLength(0)
  })
  it('hides inactive products', () => {
    expect(filterProducts([{ ...products[0], active: false }])).toHaveLength(0)
  })
})
