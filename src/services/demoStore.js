/**
 * Without Supabase the admin portal still works, as a demo: changes stay in this browser.
 * Only edited records are stored, on top of the sample data in src/data.
 */
import { readStored } from '../lib/storage.js'

const KEY = 'gift-store:demo-admin'
const SESSION_KEY = 'gift-store:demo-admin-session'

export const readDemo = () => ({ products: {}, deletedProducts: [], orders: {}, contact: null, deliverySettings: null, promoOffer: null, adminAuth: null, ...readStored(KEY, {}) })

export function writeDemo(change) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readDemo(), ...change }))
  } catch {
    throw new Error('This browser has no room left for demo changes. Use fewer photos, or reset the demo.')
  }
}

export function resetDemo() {
  localStorage.removeItem(KEY)
  try {
    sessionStorage.removeItem(SESSION_KEY)
  } catch {
    /* ignore storage failures */
  }
}

export async function loadDemoProducts() {
  const { products } = await import('../data/products.js')
  const demo = readDemo()
  const edited = demo.products
  const deleted = new Set(demo.deletedProducts ?? [])
  const ids = new Set(products.map((p) => p.id))
  return [...products.map((p) => edited[p.id] ?? p), ...Object.values(edited).filter((p) => !ids.has(p.id))]
    .filter((p) => !deleted.has(p.id))
}
