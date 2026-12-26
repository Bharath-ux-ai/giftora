import { describe, expect, it } from 'vitest'
import { isUuid, mergeCarts, mergeWishlists } from '../src/lib/cart.js'
import { normalizeMobile, validate } from '../src/lib/validation.js'
import { mapSupabaseProduct } from '../src/services/catalogMapper.js'

describe('Phase 3 auth & account helpers', () => {
  it('validates passwords and optional mobile numbers', () => {
    expect(validate({ password: 'password', phone: 'optionalMobile' }, { password: 'short', phone: '' })).toEqual({
      password: 'Use at least 10 characters',
    })
    expect(validate({ password: 'password', phone: 'optionalMobile' }, { password: 'longenough10', phone: '+91 98765-43210' })).toEqual({})
    expect(normalizeMobile('+91 98765-43210')).toBe('9876543210')
  })

  it('recognizes valid UUIDs before writing to Supabase uuid columns', () => {
    expect(isUuid('550e8400-e29b-41d4-a716-446655440000')).toBe(true)
    expect(isUuid('demo-01')).toBe(false)
    expect(isUuid(null)).toBe(false)
  })

  it('merges guest cart and remote cart without exceeding per-line limit', () => {
    const idA = '550e8400-e29b-41d4-a716-446655440000'
    const varA = '550e8400-e29b-41d4-a716-446655440001'
    const varB = '550e8400-e29b-41d4-a716-446655440002'
    const merged = mergeCarts(
      { items: [{ productId: idA, variantId: varA, qty: 8 }], note: { to: 'Amma', from: '', message: '' } },
      { items: [{ productId: idA, variantId: varA, qty: 5 }, { productId: idA, variantId: varB, qty: 2 }], note: { to: 'Old', from: 'Karthik', message: 'Happy birthday' } },
    )
    expect(merged.items).toEqual([
      { productId: idA, variantId: varA, qty: 10 },
      { productId: idA, variantId: varB, qty: 2 },
    ])
    expect(merged.note).toEqual({ to: 'Amma', from: 'Karthik', message: 'Happy birthday' })
  })

  it('merges guest and remote wishlists without duplicates', () => {
    expect(mergeWishlists(['b', 'c'], ['a', 'b'])).toEqual(['a', 'b', 'c'])
  })
})

describe('mapSupabaseProduct', () => {
  it('converts paise to rupees, subtracts reserved stock and sorts variants/images', () => {
    const mapped = mapSupabaseProduct(
      {
        id: 'p-1',
        legacy_id: 'demo-01',
        slug: 'bloom-box',
        sku: 'GFT-BDY-001',
        name: 'Morning Bloom Box',
        description: 'Sample description',
        inside: ['Posy'],
        occasions: ['birthday'],
        weight_grams: 900,
        dimensions_cm: [34, 24, 12],
        featured: true,
        bestseller: true,
        is_new: false,
        active: true,
        category: { slug: 'birthday' },
        variants: [
          {
            id: 'v-2',
            legacy_id: 'bloom-2',
            name: 'Large',
            sku: 'GFT-2',
            price_paise: 249900,
            sale_price_paise: 219900,
            sort_order: 2,
            active: true,
            inventory: { quantity: 10, reserved_quantity: 3 },
          },
          {
            id: 'v-1',
            legacy_id: 'bloom-1',
            name: 'Standard',
            sku: 'GFT-1',
            price_paise: 189900,
            sale_price_paise: null,
            sort_order: 1,
            active: true,
            inventory: [{ quantity: 2, reserved_quantity: 5 }],
          },
        ],
        images: [
          { storage_path: 'uploads/second.webp', alt: 'Second', sort_order: 2 },
          { storage_path: 'products/bloom-box-1', alt: 'First', sort_order: 1 },
        ],
      },
      (path) => `https://cdn.example.com/${path}`,
    )

    expect(mapped.category).toBe('birthday')
    expect(mapped.variants).toEqual([
      { id: 'v-1', legacyId: 'bloom-1', name: 'Standard', sku: 'GFT-1', price: 1899, salePrice: null, stock: 0 },
      { id: 'v-2', legacyId: 'bloom-2', name: 'Large', sku: 'GFT-2', price: 2499, salePrice: 2199, stock: 7 },
    ])
    expect(mapped.images).toEqual([
      { name: 'products/bloom-box-1', alt: 'First' },
      { name: 'https://cdn.example.com/uploads/second.webp', alt: 'Second' },
    ])
  })
})
