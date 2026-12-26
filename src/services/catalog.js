/**
 * Catalogue service: the only place the UI gets product data from.
 * Queries Supabase when configured; otherwise reads the local demo catalogue.
 */
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { loadDemoProducts } from './demoStore.js'
import { filterProducts } from './catalogFilters.js'
import { mapSupabaseProduct } from './catalogMapper.js'

const CATALOG_SELECT = `
  id, legacy_id, slug, sku, name, description, inside, occasions,
  weight_grams, dimensions_cm, personalization_label, personalization_max_length,
  featured, bestseller, is_new, active,
  category:categories!inner(slug),
  variants:product_variants(
    id, legacy_id, name, sku, price_paise, sale_price_paise, sort_order, active,
    inventory(quantity, reserved_quantity)
  ),
  images:product_images(storage_path, alt, sort_order)
`

const resolveStorageUrl = (path) => {
  if (!supabase) return path
  return supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl
}

const CATALOG_FRESH_MS = 30_000
const CATALOG_STALE_MS = 5 * 60_000
let catalogCache = null
let catalogInFlight = null
let demoInFlight = null

export function invalidateCatalogCache() {
  catalogCache = null
  catalogInFlight = null
  demoInFlight = null
}

async function fetchRemoteCatalog() {
  if (catalogInFlight) return catalogInFlight
  catalogInFlight = (async () => {
    const { data, error } = await supabase
      .from('products')
      .select(CATALOG_SELECT)
      .eq('active', true)
      .order('featured', { ascending: false })
      .order('name', { ascending: true })

    if (error) throw new Error(error.message || 'Could not load catalogue')
    const mapped = (data ?? [])
      .map((row) => mapSupabaseProduct(row, resolveStorageUrl))
      .filter((p) => p.variants.length > 0)
    catalogCache = { at: Date.now(), data: mapped }
    return mapped
  })().finally(() => {
    catalogInFlight = null
  })
  return catalogInFlight
}

async function loadAll() {
  if (!isSupabaseConfigured || !supabase) {
    if (!demoInFlight) {
      demoInFlight = loadDemoProducts().finally(() => {
        demoInFlight = null
      })
    }
    return demoInFlight
  }

  if (catalogCache) {
    const age = Date.now() - catalogCache.at
    if (age >= CATALOG_FRESH_MS && !catalogInFlight) {
      fetchRemoteCatalog().catch(() => {})
    }
    if (age < CATALOG_STALE_MS) return catalogCache.data
  }

  return fetchRemoteCatalog()
}

export function peekAllProducts() {
  if (!isSupabaseConfigured || !catalogCache) return null
  if (Date.now() - catalogCache.at >= CATALOG_STALE_MS) return null
  return catalogCache.data
}

export function peekProducts({ limit, ...filters } = {}) {
  const all = peekAllProducts()
  if (!all) return undefined
  const found = filterProducts(all, filters)
  return { items: limit ? found.slice(0, limit) : found, total: found.length }
}

export function peekBestsellers(limit = 4) {
  const all = peekAllProducts()
  return all ? all.filter((p) => p.active && p.bestseller).slice(0, limit) : undefined
}

export function peekNewArrivals(limit = 4) {
  const all = peekAllProducts()
  return all ? all.filter((p) => p.active && p.isNew && !p.bestseller).slice(0, limit) : undefined
}

export function peekProduct(slug) {
  const all = peekAllProducts()
  return all ? (all.find((p) => p.active && p.slug === slug) ?? null) : undefined
}

export function peekProductsByIds(ids) {
  if (!ids?.length) return []
  const all = peekAllProducts()
  return all ? all.filter((p) => p.active && ids.includes(p.id)) : undefined
}

export function peekRelated(product, limit = 4) {
  const all = peekAllProducts()
  if (!all) return undefined
  const others = all.filter((p) => p.active && p.id !== product.id)
  const score = (p) => (p.category === product.category ? 2 : 0) + p.occasions.filter((o) => product.occasions.includes(o)).length
  return others.sort((a, b) => score(b) - score(a)).slice(0, limit)
}

export async function listProducts({ limit, ...filters } = {}) {
  const found = filterProducts(await loadAll(), filters)
  return { items: limit ? found.slice(0, limit) : found, total: found.length }
}

export async function listBestsellers(limit = 4) {
  return (await loadAll()).filter((p) => p.active && p.bestseller).slice(0, limit)
}

export async function listNewArrivals(limit = 4) {
  return (await loadAll()).filter((p) => p.active && p.isNew && !p.bestseller).slice(0, limit)
}

export async function getProduct(slug) {
  return (await loadAll()).find((p) => p.active && p.slug === slug) ?? null
}

export async function getProductsByIds(ids) {
  if (!ids?.length) return []
  return (await loadAll()).filter((p) => p.active && ids.includes(p.id))
}

export async function listRelated(product, limit = 4) {
  const others = (await loadAll()).filter((p) => p.active && p.id !== product.id)
  const score = (p) => (p.category === product.category ? 2 : 0) + p.occasions.filter((o) => product.occasions.includes(o)).length
  return others.sort((a, b) => score(b) - score(a)).slice(0, limit)
}
