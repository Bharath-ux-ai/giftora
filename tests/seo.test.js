import { describe, expect, it } from 'vitest'
import { brand } from '../src/config/brand.js'
import { categories } from '../src/data/categories.js'
import { policies } from '../src/data/policies.js'
import { products } from '../src/data/products.js'
import { formatSeoDescription, formatSeoTitle } from '../src/lib/seoHelpers.js'

const inRange = (str, min, max) => str.length >= min && str.length <= max

describe('SEO title, meta description & alt audit', () => {
  it('keeps the homepage title in 45-61 chars and description in 120-151 chars', () => {
    const title = formatSeoTitle('', { brandName: brand.name, fallback: brand.seoTitle })
    const desc = formatSeoDescription(brand.description, { fallback: brand.description })
    expect(inRange(title, 45, 61)).toBe(true)
    expect(inRange(desc, 120, 151)).toBe(true)
  })

  it('keeps shop, contact, faq, policies and categories within SEO Wallet ranges', () => {
    const pages = [
      ['Shop all gift hampers', 'Browse birthday, anniversary, chocolate, self-care, corporate and personalized gift hampers curated in Bellari for Karnataka & Tamil Nadu.'],
      ['Contact us', 'Questions about a gift hamper, a corporate order or a delivery in Karnataka & Tamil Nadu.'],
      ['FAQ', 'Answers about delivery in Karnataka & Tamil Nadu, gift notes, payment and returns.'],
      ...Object.values(policies).map((p) => [p.title, p.description]),
      ...categories.map((c) => [c.name, `${c.intro} For customers in Bellari, Karnataka and Tamil Nadu.`]),
    ]

    for (const [rawTitle, rawDesc] of pages) {
      const t = formatSeoTitle(rawTitle)
      const d = formatSeoDescription(rawDesc, { fallback: brand.description })
      expect(t.length, `title "${t}"`).toBeGreaterThanOrEqual(45)
      expect(t.length, `title "${t}"`).toBeLessThanOrEqual(61)
      expect(d.length, `desc "${d}"`).toBeGreaterThanOrEqual(120)
      expect(d.length, `desc "${d}"`).toBeLessThanOrEqual(151)
    }
  })

  it('keeps all 24 catalog product titles <= 61 chars, descriptions in 120-151 chars, and ensures every product & category has alt text', () => {
    for (const c of categories) {
      expect(c.alt?.trim().length).toBeGreaterThan(5)
    }
    for (const p of products) {
      const t = formatSeoTitle(p.name)
      const d = formatSeoDescription(p.description, { fallback: brand.description })
      expect(t.length, `product title "${t}"`).toBeLessThanOrEqual(61)
      expect(d.length, `product desc "${d}"`).toBeGreaterThanOrEqual(120)
      expect(d.length, `product desc "${d}"`).toBeLessThanOrEqual(151)
      expect(p.images[0]?.alt?.trim().length).toBeGreaterThan(5)
    }
  })
})
