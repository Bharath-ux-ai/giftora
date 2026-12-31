/** Admin access is enforced by Row Level Security in the database, not by this code. */
import { supabase } from '../lib/supabase.js'
import { invalidateCatalogCache } from './catalog.js'
import { resolveImageName } from './catalogMapper.js'
import { invalidateSettingsCache, normalizePromoOffer } from './settings.js'

const toRupees = (paise) => (paise == null ? null : Math.round(paise / 100))
const BUCKET = 'product-images'
const publicUrl = (path) => supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl

function check({ data, error }) {
  if (!error) return data
  if (error.code === '23505') throw new Error(/slug/.test(error.message) ? 'Another product already uses this web address' : 'Another product already uses this product code')
  if (error.code === '42501') throw new Error('Your account does not have admin access for this')
  throw new Error(error.message)
}

const ORDER_SELECT = `*, items:order_items(id, product_name, variant_name, sku, personalization, unit_price_paise, quantity, line_total_paise)`

function mapOrder(o) {
  const a = o.shipping_address ?? {}
  return {
    id: o.id, orderNumber: o.order_number, status: o.status, paymentMethod: o.payment_method, paymentStatus: o.payment_status,
    customerName: o.customer_name, customerPhone: o.customer_phone, customerEmail: o.customer_email,
    address: { recipientName: a.recipient_name ?? o.customer_name, phone: a.phone ?? o.customer_phone, line1: a.line1 ?? '', line2: a.line2 ?? '', city: a.city ?? '', state: a.state ?? '', pinCode: a.pin_code ?? '' },
    note: o.gift_note?.message || o.gift_note?.to ? o.gift_note : null,
    instructions: o.delivery_instructions, couponCode: o.coupon_code,
    subtotal: toRupees(o.subtotal_paise), discount: toRupees(o.discount_paise), deliveryFee: toRupees(o.delivery_fee_paise), codFee: toRupees(o.cod_fee_paise), total: toRupees(o.total_paise),
    trackingCarrier: o.tracking_carrier ?? '', trackingNumber: o.tracking_number ?? '', trackingUrl: o.tracking_url ?? '',
    createdAt: o.created_at,
    items: (o.items ?? []).map((i) => ({ id: i.id, productName: i.product_name, variantName: i.variant_name, sku: i.sku, personalization: i.personalization ?? '', unitPrice: toRupees(i.unit_price_paise), quantity: i.quantity, lineTotal: toRupees(i.line_total_paise) })),
  }
}

export async function orderSummary() {
  const s = check(await supabase.rpc('admin_order_summary'))
  return { byStatus: s.by_status, orders30d: s.orders_30d, paid30d: toRupees(s.paid_30d_paise) }
}

export async function listOrders({ status, q = '', page = 1, pageSize }) {
  let query = supabase.from('orders').select(ORDER_SELECT, { count: 'exact' }).order('created_at', { ascending: false })
  if (status) query = query.eq('status', status)
  // Only letters, digits, spaces and hyphens reach the filter, so typed text cannot change the query.
  const word = q.replace(/[^\p{L}\p{M}\p{N} -]/gu, '').trim()
  if (word) query = query.or(['order_number', 'customer_name', 'customer_phone'].map((c) => `${c}.ilike.*${word}*`).join(','))
  const { data, error, count } = await query.range((page - 1) * pageSize, page * pageSize - 1)
  check({ data, error })
  return { items: data.map(mapOrder), total: count ?? 0 }
}

export async function getOrder(id) {
  const row = check(await supabase.from('orders').select(ORDER_SELECT).eq('id', id).maybeSingle())
  return row && mapOrder(row)
}

const orderColumns = { status: 'status', paymentStatus: 'payment_status', trackingCarrier: 'tracking_carrier', trackingNumber: 'tracking_number', trackingUrl: 'tracking_url' }

/** Saves only if the order is still in the state shown on screen, so two people cannot undo each other. */
export async function updateOrder(order, change) {
  const row = Object.fromEntries(Object.entries(change).map(([k, v]) => [orderColumns[k], v === '' ? null : v]))
  const saved = check(await supabase.from('orders').update(row).eq('id', order.id).eq('status', order.status).eq('payment_status', order.paymentStatus).select('id'))
  if (!saved.length) throw new Error('Someone else changed this order. Reload the page to see the latest.')
  try {
    await supabase.functions.invoke('sync-order-sheet', { body: { orderId: order.id } })
  } catch {
    /* Optional Google Sheet sync failure must not block order status updates. */
  }
}

const PRODUCT_SELECT = `
  id, legacy_id, slug, sku, name, description, inside, occasions, weight_grams, dimensions_cm,
  personalization_label, personalization_max_length, featured, bestseller, is_new, active,
  category:categories(slug),
  variants:product_variants(id, name, sku, price_paise, sale_price_paise, sort_order, inventory(quantity, reserved_quantity, low_stock_threshold)),
  images:product_images(storage_path, alt, sort_order)
`
const bySort = (a, b) => a.sort_order - b.sort_order

function mapProduct(row) {
  return {
    id: row.id, slug: row.slug, sku: row.sku, name: row.name, category: row.category?.slug ?? '', description: row.description,
    inside: row.inside, occasions: row.occasions, weightGrams: row.weight_grams, dimensionsCm: row.dimensions_cm,
    personalizationLabel: row.personalization_label ?? null, personalizationMaxLength: row.personalization_max_length ?? null,
    featured: row.featured, bestseller: row.bestseller, isNew: row.is_new, active: row.active,
    variants: row.variants.sort(bySort).map((v) => {
      const inv = Array.isArray(v.inventory) ? v.inventory[0] : v.inventory
      return { id: v.id, name: v.name, sku: v.sku, price: toRupees(v.price_paise), salePrice: toRupees(v.sale_price_paise), stock: inv?.quantity ?? 0, reserved: inv?.reserved_quantity ?? 0, lowAt: inv?.low_stock_threshold ?? 5 }
    }),
    images: row.images.sort(bySort).map((i) => ({ path: i.storage_path, name: resolveImageName(i.storage_path, publicUrl), alt: i.alt })),
  }
}

export async function listProducts() {
  return check(await supabase.from('products').select(PRODUCT_SELECT).order('name')).map(mapProduct)
}

export async function getProduct(id) {
  const row = check(await supabase.from('products').select(PRODUCT_SELECT).eq('id', id).maybeSingle())
  return row && mapProduct(row)
}

export async function saveProduct(input) {
  const before = input.id ? await getProduct(input.id) : null
  const uploaded = []
  const removeFiles = (paths) => (paths.length ? supabase.storage.from(BUCKET).remove(paths) : null)
  try {
    const images = []
    for (const image of input.images) {
      let { path } = image
      if (image.blob) {
        path = `uploads/${crypto.randomUUID()}.webp`
        check(await supabase.storage.from(BUCKET).upload(path, image.blob, { contentType: 'image/webp', cacheControl: '31536000' }))
        uploaded.push(path)
      }
      images.push({ path, alt: image.alt })
    }
    const id = check(await supabase.rpc('admin_save_product', {
      p: {
        id: input.id, slug: input.slug, sku: input.sku, name: input.name, category: input.category, description: input.description,
        inside: input.inside, occasions: input.occasions, weight_grams: input.weightGrams, dimensions_cm: input.dimensionsCm,
        personalization_label: input.personalizationLabel ?? null, personalization_max_length: input.personalizationMaxLength ?? null,
        featured: input.featured, bestseller: input.bestseller, is_new: input.isNew, active: input.active,
        variants: input.variants.map((v) => ({ id: v.id, name: v.name, sku: v.sku, price_paise: v.price * 100, sale_price_paise: v.salePrice == null ? null : v.salePrice * 100, stock_change: v.stockChange })),
        images,
      },
    }))
    const kept = new Set(images.map((i) => i.path))
    // Leftover files do no harm, so a failed clean-up does not fail the save.
    await removeFiles((before?.images ?? []).map((i) => i.path).filter((p) => p.startsWith('uploads/') && !kept.has(p)))
    invalidateCatalogCache()
    return id
  } catch (error) {
    await removeFiles(uploaded)
    throw error
  }
}

export async function setProductActive(id, active) {
  if (active && !(await getProduct(id))?.images.length) throw new Error('Add a photo before showing this in the shop')
  const saved = check(await supabase.from('products').update({ active }).eq('id', id).select('id'))
  if (!saved.length) throw new Error('Your account does not have admin access for this')
  invalidateCatalogCache()
}

export async function deleteProduct(id) {
  const before = await getProduct(id)
  const deleted = check(await supabase.from('products').delete().eq('id', id).select('id'))
  if (!deleted.length) throw new Error('This product could not be deleted, or your account does not have admin access')
  const uploadedPaths = (before?.images ?? []).map((i) => i.path).filter((p) => p.startsWith('uploads/'))
  if (uploadedPaths.length) await supabase.storage.from(BUCKET).remove(uploadedPaths)
  invalidateCatalogCache()
}

export async function adjustStock(variantId, change) {
  const result = check(await supabase.rpc('admin_adjust_stock', { p_variant_id: variantId, p_change: change }))
  invalidateCatalogCache()
  return result
}

export async function saveContact(c) {
  const row = { contact_email: c.email, contact_phone: c.phone, contact_whatsapp: c.whatsapp, business_address: c.address, business_hours: c.hours }
  const saved = check(await supabase.from('delivery_settings').update(row).eq('id', 1).select('id'))
  if (!saved.length) throw new Error('The settings row is missing, or your account does not have admin access')
  invalidateSettingsCache()
}

export async function saveDeliverySettings(s) {
  const row = {
    allowed_pin_prefixes: s.allowedPinPrefixes,
    cod_enabled: s.codEnabled,
    cod_fee_paise: Math.round((s.codFee ?? 0) * 100),
    cod_allowed_pin_prefixes: s.codAllowedPinPrefixes,
    standard_shipping_paise: Math.round((s.standardShipping ?? 0) * 100),
    free_shipping_threshold_paise: s.freeShippingThreshold == null ? null : Math.round(s.freeShippingThreshold * 100),
  }
  const saved = check(await supabase.from('delivery_settings').update(row).eq('id', 1).select('id'))
  if (!saved.length) throw new Error('The settings row is missing, or your account does not have admin access')
  invalidateSettingsCache()
}

const extractOfferUploadPath = (url) => {
  const match = typeof url === 'string' ? url.match(/\/storage\/v1\/object\/public\/product-images\/(uploads\/offer-[^?#]+)/) : null
  return match ? match[1] : null
}

export async function savePromoOffer(offer) {
  const { data: beforeRow } = await supabase.from('delivery_settings').select('promo_offer').eq('id', 1).maybeSingle()
  const beforeOffer = beforeRow?.promo_offer ? normalizePromoOffer(beforeRow.promo_offer) : null
  const beforePaths = (beforeOffer?.slides ?? []).map((s) => extractOfferUploadPath(s.image)).filter(Boolean)

  const uploadedPaths = []
  try {
    const rawSlides = Array.isArray(offer?.slides) ? offer.slides.slice(0, 6) : []
    const slides = []
    for (const s of rawSlides) {
      let image = s.image
      if (s.imageBlob) {
        const path = `uploads/offer-${crypto.randomUUID()}.webp`
        check(await supabase.storage.from(BUCKET).upload(path, s.imageBlob, { contentType: 'image/webp', cacheControl: '31536000' }))
        uploadedPaths.push(path)
        image = publicUrl(path)
      }
      slides.push({ ...s, image, imageBlob: undefined })
    }

    const clean = normalizePromoOffer({ ...offer, slides })
    const saved = check(await supabase.from('delivery_settings').update({ promo_offer: clean }).eq('id', 1).select('id'))
    if (!saved.length) throw new Error('The settings row is missing, or your account does not have admin access')

    const kept = new Set(clean.slides.map((s) => extractOfferUploadPath(s.image)).filter(Boolean))
    const stale = beforePaths.filter((p) => !kept.has(p))
    if (stale.length) await supabase.storage.from(BUCKET).remove(stale)

    invalidateSettingsCache()
    return clean
  } catch (err) {
    if (uploadedPaths.length) await supabase.storage.from(BUCKET).remove(uploadedPaths)
    throw err
  }
}

export async function cleanupOldRecords(days = 90) {
  return check(await supabase.rpc('cleanup_old_records', { p_days: days }))
}
