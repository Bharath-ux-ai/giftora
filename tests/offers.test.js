import { describe, expect, it } from 'vitest'
import { DEFAULT_OFFER_SLIDES, DEFAULT_PROMO_OFFER, normalizePromoOffer } from '../src/services/settings.js'

describe('Storefront offer slider normalization', () => {
  it('returns curated default slides when raw offer is missing', () => {
    expect(normalizePromoOffer(null)).toEqual(DEFAULT_PROMO_OFFER)
    expect(DEFAULT_PROMO_OFFER.slides.length).toBe(3)
    expect(DEFAULT_OFFER_SLIDES.every((s) => s.image.startsWith('products/'))).toBe(true)
  })

  it('upgrades legacy single-card offer JSONB into a 1-slide carousel', () => {
    const legacy = {
      enabled: true,
      badge: 'Diwali Special',
      title: 'Grand Chocolate Crate',
      description: 'Hand-packed hampers',
      highlight: 'Free ribbon',
      ctaLabel: 'Shop now',
      ctaPath: '/category/chocolate-treats',
      theme: 'ink',
    }
    const normalized = normalizePromoOffer(legacy)
    expect(normalized.theme).toBe('ink')
    expect(normalized.slides).toHaveLength(1)
    expect(normalized.slides[0].title).toBe('Grand Chocolate Crate')
    expect(normalized.slides[0].image).toBe(DEFAULT_OFFER_SLIDES[0].image)
    expect(normalized.slides[0].ctaPath).toBe('/category/chocolate-treats')
  })

  it('sanitizes theme, timing, slide count cap, and target paths', () => {
    const many = Array.from({ length: 8 }, (_, idx) => ({
      id: `s-${idx}`,
      title: `Offer ${idx + 1}`,
      ctaPath: idx === 0 ? 'https://evil.example' : `/shop?slide=${idx}`,
    }))
    const normalized = normalizePromoOffer({
      enabled: false,
      theme: 'unknown-theme',
      autoPlayMs: 99999,
      slides: many,
    })
    expect(normalized.enabled).toBe(false)
    expect(normalized.theme).toBe('orchid')
    expect(normalized.autoPlayMs).toBe(5000)
    expect(normalized.slides).toHaveLength(6)
    expect(normalized.slides[0].ctaPath.startsWith('/')).toBe(true)
    expect(normalized.slides[1].ctaPath).toBe('/shop?slide=1')
  })
})
