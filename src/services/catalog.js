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

const CATALOG_TTL_MS = 30_000
let catalogCache = null
let catalogInFlight = null
let demoInFlight = null

export function invalidateCatalogCache() {
  catalogCache = null
  catalogInFlight = null
  demoInFlight = null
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

  if (catalogCache && Date.now() - catalogCache.at < CATALOG_TTL_MS) {
    return catalogCache.data
  }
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
