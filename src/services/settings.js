import { store } from '../config/store.js'
import { DEFAULT_DELIVERY_SETTINGS } from '../lib/checkoutPricing.js'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { readDemo } from './demoStore.js'

const toRupees = (paise) => (paise == null ? null : Math.round(paise / 100))
const SETTINGS_TTL_MS = 5 * 60_000
let contactCache = null
let deliveryCache = null
let promoCache = null

export const PROMO_PHOTO_PRESETS = [
  { path: 'products/pichwai-oval-tray-2-jars-1', label: 'Pichwai Oval Tray & 2 Jars Set' },
  { path: 'products/two-jar-mdf-box-1', label: '2 Jar MDF Box' },
  { path: 'products/hamper-boxes-1', label: 'Blush Hamper Boxes' },
  { path: 'products/designed-tin-1', label: 'Designed Botanical Tin' },
  { path: 'products/two-jar-gift-hamper-1', label: '2 Jar Gift Hamper' },
  { path: 'products/pichwai-storage-jars-1', label: 'Pichwai Storage Jars' },
  { path: 'products/channapatna-toys-1', label: 'Channapatna Wooden Toys' },
  { path: 'products/ceramic-diyas-1', label: 'Glazed Ceramic Diyas' },
]

export const DEFAULT_OFFER_SLIDES = [
  {
    id: 'slide-1',
    badge: 'Festive Edit',
    title: 'Pichwai Trays & Jar Sets',
    description: 'Traditional Pichwai trays, airtight tins & dry-fruit jar sets starting from ₹30.',
    highlight: 'Cash on Delivery · Bellari dispatch',
    image: 'products/pichwai-oval-tray-2-jars-1',
    ctaLabel: 'Shop Pichwai',
    ctaPath: '/category/pichwai-festive',
  },
  {
    id: 'slide-2',
    badge: 'Starting ₹99',
    title: '2 Jar MDF & Floral Hampers',
    description: 'Hand-crafted MDF jar hampers and ribboned blush boxes ready for celebrations.',
    highlight: 'Bulk & return gift MOQs available',
    image: 'products/two-jar-mdf-box-1',
    ctaLabel: 'Explore hampers',
    ctaPath: '/category/gift-hampers',
  },
  {
    id: 'slide-3',
    badge: 'Curated With Love',
    title: 'Printed Tins, Potlis & Custom Favors',
    description: 'Custom wrappers, magnets and airtight printed tins tailored to your celebration.',
    highlight: 'DM on WhatsApp for custom quotes',
    image: 'products/designed-tin-1',
    ctaLabel: 'Shop tin boxes',
    ctaPath: '/category/tin-boxes',
  },
]

export const DEFAULT_PROMO_OFFER = {
  enabled: true,
  theme: 'pearl',
  autoPlayMs: 5000,
  badge: DEFAULT_OFFER_SLIDES[0].badge,
  title: DEFAULT_OFFER_SLIDES[0].title,
  description: DEFAULT_OFFER_SLIDES[0].description,
  highlight: DEFAULT_OFFER_SLIDES[0].highlight,
  image: DEFAULT_OFFER_SLIDES[0].image,
  ctaLabel: DEFAULT_OFFER_SLIDES[0].ctaLabel,
  ctaPath: DEFAULT_OFFER_SLIDES[0].ctaPath,
  slides: DEFAULT_OFFER_SLIDES,
}

const normalizeSlide = (slide, index) => {
  const fallback = DEFAULT_OFFER_SLIDES[index % DEFAULT_OFFER_SLIDES.length]
  const rawPath = String(slide?.ctaPath ?? '').trim()
  return {
    id: String(slide?.id || `slide-${index + 1}`),
    badge: String(slide?.badge ?? '').trim(),
    title: String(slide?.title ?? '').trim() || fallback.title,
    description: String(slide?.description ?? '').trim(),
    highlight: String(slide?.highlight ?? '').trim(),
    image: String(slide?.image ?? '').trim() || fallback.image,
    ctaLabel: String(slide?.ctaLabel ?? '').trim() || 'Explore offers',
    ctaPath: rawPath.startsWith('/') ? rawPath : fallback.ctaPath,
  }
}

export function normalizePromoOffer(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_PROMO_OFFER

  let slides
  if (Array.isArray(raw.slides) && raw.slides.length) {
    slides = raw.slides.slice(0, 6).map(normalizeSlide)
  } else if (raw.title || raw.description || raw.badge) {
    slides = [normalizeSlide({
      id: 'slide-1',
      badge: raw.badge,
      title: raw.title,
      description: raw.description,
      highlight: raw.highlight,
      image: raw.image || DEFAULT_OFFER_SLIDES[0].image,
      ctaLabel: raw.ctaLabel,
      ctaPath: raw.ctaPath,
    }, 0)]
  } else {
    slides = DEFAULT_OFFER_SLIDES
  }

  const first = slides[0] ?? DEFAULT_OFFER_SLIDES[0]
  const autoPlayMs = [0, 4000, 5000, 7000].includes(Number(raw.autoPlayMs)) ? Number(raw.autoPlayMs) : 5000
  return {
    enabled: raw.enabled === undefined ? true : Boolean(raw.enabled),
    theme: ['orchid', 'ink', 'pearl'].includes(raw.theme) ? raw.theme : 'pearl',
    autoPlayMs,
    badge: first.badge,
    title: first.title,
    description: first.description,
    highlight: first.highlight,
    image: first.image,
    ctaLabel: first.ctaLabel,
    ctaPath: first.ctaPath,
    slides,
  }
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
    return saved ? normalizePromoOffer(saved) : DEFAULT_PROMO_OFFER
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
    return demoSaved ? normalizePromoOffer(demoSaved) : DEFAULT_PROMO_OFFER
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
  const resolved = data?.promo_offer ? normalizePromoOffer(data.promo_offer) : DEFAULT_PROMO_OFFER
  promoCache = { at: Date.now(), data: resolved }
  return resolved
}
