import { describe, expect, it } from 'vitest'
import {
  calculateCheckoutTotals,
  DEFAULT_DELIVERY_SETTINGS,
  isCodAllowed,
  isDeliveryPinAllowed,
  isValidPinShape,
  normalizePrefixes,
} from '../src/lib/checkoutPricing.js'

describe('Phase 4 checkout pricing & COD rules', () => {
  it('normalizes 2- and 3-digit PIN prefixes', () => {
    expect(normalizePrefixes('64, 60 , 64, bad, 641')).toEqual(['64', '60', '641'])
  })

  it('checks Karnataka & Tamil Nadu delivery PINs and COD eligibility', () => {
    expect(isValidPinShape('583101')).toBe(true)
    expect(isValidPinShape('041001')).toBe(false)
    expect(isDeliveryPinAllowed('583101', DEFAULT_DELIVERY_SETTINGS)).toBe(true)
    expect(isDeliveryPinAllowed('641001', DEFAULT_DELIVERY_SETTINGS)).toBe(true)
    expect(isDeliveryPinAllowed('110001', DEFAULT_DELIVERY_SETTINGS)).toBe(false)
    expect(isCodAllowed('583101', DEFAULT_DELIVERY_SETTINGS)).toBe(true)
    expect(isCodAllowed('600001', DEFAULT_DELIVERY_SETTINGS)).toBe(false)
  })

  it('calculates delivery fee, free-shipping threshold, and COD fee', () => {
    const settings = {
      ...DEFAULT_DELIVERY_SETTINGS,
      standardShipping: 120,
      freeShippingThreshold: 2500,
      codFee: 50,
      codAllowedPinPrefixes: ['64', '60'],
    }

    const belowThreshold = calculateCheckoutTotals({
      subtotal: 1899,
      pin: '641001',
      paymentMethod: 'cod',
      settings,
    })
    expect(belowThreshold).toEqual({
      deliveryEligible: true,
      codEligible: true,
      deliveryFee: 120,
      codFee: 50,
      total: 2069,
    })

    const aboveThreshold = calculateCheckoutTotals({
      subtotal: 2600,
      pin: '600001',
      paymentMethod: 'cod',
      settings,
    })
    expect(aboveThreshold).toEqual({
      deliveryEligible: true,
      codEligible: true,
      deliveryFee: 0,
      codFee: 50,
      total: 2650,
    })

    const disabledCod = calculateCheckoutTotals({
      subtotal: 1899,
      pin: '620001',
      paymentMethod: 'cod',
      settings,
    })
    expect(disabledCod.codEligible).toBe(false)
  })
})
