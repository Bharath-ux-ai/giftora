import { store } from '../config/store.js'

export const DEFAULT_DELIVERY_SETTINGS = {
  allowedStates: store.deliveryStates,
  allowedPinPrefixes: store.pinPrefixes,
  codEnabled: true,
  codFee: 0,
  codAllowedPinPrefixes: ['64'],
  standardShipping: 0,
  freeShippingThreshold: null,
}

export function normalizePrefixes(input) {
  const list = Array.isArray(input) ? input : String(input ?? '').split(',')
  return [...new Set(list.map((x) => x.trim()).filter((x) => /^\d{2,3}$/.test(x)))]
}

export function isValidPinShape(pin) {
  return /^[1-9]\d{5}$/.test(String(pin ?? '').trim())
}

export function isDeliveryPinAllowed(pin, settings = DEFAULT_DELIVERY_SETTINGS) {
  const clean = String(pin ?? '').trim()
  if (!isValidPinShape(clean)) return false
  return settings.allowedPinPrefixes.some((p) => clean.startsWith(p))
}

export function isCodAllowed(pin, settings = DEFAULT_DELIVERY_SETTINGS) {
  if (!settings.codEnabled) return false
  const clean = String(pin ?? '').trim()
  if (!isValidPinShape(clean)) return true
  return settings.codAllowedPinPrefixes.some((p) => clean.startsWith(p))
}

/** Display-only checkout calculation; the server recalculates and enforces final totals. */
export function calculateCheckoutTotals({ subtotal, pin, paymentMethod, settings = DEFAULT_DELIVERY_SETTINGS }) {
  const cleanPin = String(pin ?? '').trim()
  const pinChecked = isValidPinShape(cleanPin)
  const deliveryEligible = !pinChecked || isDeliveryPinAllowed(cleanPin, settings)
  const codEligible = settings.codEnabled && (!pinChecked || isCodAllowed(cleanPin, settings))
  const deliveryFee =
    settings.freeShippingThreshold != null && subtotal >= settings.freeShippingThreshold
      ? 0
      : settings.standardShipping
  const codFee = paymentMethod === 'cod' && settings.codEnabled ? settings.codFee : 0
  return {
    deliveryEligible,
    codEligible,
    deliveryFee,
    codFee,
    total: subtotal + deliveryFee + codFee,
  }
}
