import { store } from '../config/store.js'
import { DEFAULT_DELIVERY_SETTINGS } from '../lib/checkoutPricing.js'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { readDemo } from './demoStore.js'

const toRupees = (paise) => (paise == null ? null : Math.round(paise / 100))
const SETTINGS_TTL_MS = 5 * 60_000
let contactCache = null
let deliveryCache = null
let promoCache = null

export const DEFAULT_PROMO_OFFER = {
  enabled: true,
  badge: 'Current offer',
  title: 'Festive Hamper Savings',
  description: 'Hand-wrapped chocolate boxes, keepsake candles & corporate hampers curated with love in Bellari.',
  highlight: 'Cash on Delivery open · Limited edit',
  ctaLabel: 'Explore offers',
  ctaPath: '/shop',
  theme: 'orchid',
}

export function invalidateSettingsCache() {
  contactCache = null
  deliveryCache = null
  promoCache = null
}

export function peekContact() {
  if (!isSupabaseConfigured || !contactCache) return undefined
  return Date.now() - contactCache.at < SETTINGS_TTL_MS ? contactCache.data : undefined
}

export function peekDeliverySettings() {
  if (!isSupabaseConfigured || !deliveryCache) return undefined
  return Date.now() - deliveryCache.at < SETTINGS_TTL_MS ? deliveryCache.data : undefined
}

export function peekPromoOffer() {
  if (!isSupabaseConfigured) {
    const saved = readDemo().promoOffer
    return saved ? { ...DEFAULT_PROMO_OFFER, ...saved } : DEFAULT_PROMO_OFFER
  }
  if (!promoCache) return undefined
  return Date.now() - promoCache.at < SETTINGS_TTL_MS ? promoCache.data : undefined
}

/** Contact details set in the admin portal win over the ones in config/store.js. */
export async function getContact() {
  let saved = readDemo().contact
  if (supabase) {
    if (contactCache && Date.now() - contactCache.at < SETTINGS_TTL_MS) return contactCache.data
    const { data, error } = await supabase.from('delivery_settings').select('contact_email, contact_phone, contact_whatsapp, business_address, business_hours').eq('id', 1).maybeSingle()
    if (error) throw new Error(error.message)
    saved = data && { email: data.contact_email, phone: data.contact_phone, whatsapp: data.contact_whatsapp, address: data.business_address, hours: data.business_hours }
  }
  const merged = Object.fromEntries(Object.entries(store.contact).map(([key, value]) => [key, saved?.[key] || value]))
  if (supabase) contactCache = { at: Date.now(), data: merged }
  return merged
}

export async function getDeliverySettings() {
  const demoSaved = readDemo().deliverySettings
  if (!supabase) {
    return demoSaved ? { ...DEFAULT_DELIVERY_SETTINGS, ...demoSaved } : DEFAULT_DELIVERY_SETTINGS
  }
  if (deliveryCache && Date.now() - deliveryCache.at < SETTINGS_TTL_MS) return deliveryCache.data
  const { data, error } = await supabase
    .from('delivery_settings')
    .select('allowed_states, allowed_pin_prefixes, cod_enabled, cod_fee_paise, cod_allowed_pin_prefixes, standard_shipping_paise, free_shipping_threshold_paise')
    .eq('id', 1)
    .maybeSingle()

  if (error) throw new Error(error.message)
  const resolved = !data
    ? DEFAULT_DELIVERY_SETTINGS
    : {
        allowedStates: data.allowed_states ?? DEFAULT_DELIVERY_SETTINGS.allowedStates,
        allowedPinPrefixes: data.allowed_pin_prefixes ?? DEFAULT_DELIVERY_SETTINGS.allowedPinPrefixes,
        codEnabled: Boolean(data.cod_enabled),
        codFee: toRupees(data.cod_fee_paise) ?? 0,
        codAllowedPinPrefixes: data.cod_allowed_pin_prefixes ?? DEFAULT_DELIVERY_SETTINGS.codAllowedPinPrefixes,
        standardShipping: toRupees(data.standard_shipping_paise) ?? 0,
        freeShippingThreshold: toRupees(data.free_shipping_threshold_paise),
      }
  deliveryCache = { at: Date.now(), data: resolved }
  return resolved
}

export async function getPromoOffer() {
  const demoSaved = readDemo().promoOffer
  if (!supabase) {
    return demoSaved ? { ...DEFAULT_PROMO_OFFER, ...demoSaved } : DEFAULT_PROMO_OFFER
  }
  if (promoCache && Date.now() - promoCache.at < SETTINGS_TTL_MS) return promoCache.data
  const { data, error } = await supabase
    .from('delivery_settings')
    .select('promo_offer')
    .eq('id', 1)
    .maybeSingle()

  if (error) {
    // Gracefully fall back if migration 009 is not yet applied on remote DB.
    if (/promo_offer/i.test(error.message ?? '')) return DEFAULT_PROMO_OFFER
    throw new Error(error.message)
  }
  const resolved = data?.promo_offer ? { ...DEFAULT_PROMO_OFFER, ...data.promo_offer } : DEFAULT_PROMO_OFFER
  promoCache = { at: Date.now(), data: resolved }
  return resolved
}
