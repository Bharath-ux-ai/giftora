import { store } from '../config/store.js'
import { products as sampleProducts } from '../data/products.js'
import { buildDemoOrders } from '../data/demoOrders.js'
import { loadDemoProducts, readDemo, writeDemo } from './demoStore.js'
import { normalizePromoOffer } from './settings.js'

const allOrders = () => {
  const edited = readDemo().orders
  return buildDemoOrders(sampleProducts).map((o) => ({ ...o, ...edited[o.id] }))
}
const forAdmin = (p) => ({
  ...p,
  variants: p.variants.map((v) => ({ ...v, reserved: 0, lowAt: store.lowStockAt })),
  images: p.images.map((i) => ({ path: i.name, name: i.name, alt: i.alt })),
})
const saveOne = (product) => writeDemo({ products: { ...readDemo().products, [product.id]: product } })

const toDataUrl = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve(reader.result)
  reader.onerror = () => reject(new Error('The photo could not be read'))
  reader.readAsDataURL(blob)
})

export async function orderSummary() {
  const orders = allOrders()
  const byStatus = {}
  for (const o of orders) byStatus[o.status] = (byStatus[o.status] ?? 0) + 1
  const recent = orders.filter((o) => Date.now() - new Date(o.createdAt) < 30 * 86400000)
  return {
    byStatus,
    orders30d: recent.filter((o) => o.status !== 'cancelled').length,
    paid30d: recent.filter((o) => o.paymentStatus === 'paid').reduce((sum, o) => sum + o.total, 0),
  }
}

export async function listOrders({ status, q = '', page = 1, pageSize }) {
  const word = q.trim().toLowerCase()
  const found = allOrders()
    .filter((o) => !status || o.status === status)
    .filter((o) => !word || [o.orderNumber, o.customerName, o.customerPhone].some((v) => v.toLowerCase().includes(word)))
  return { items: found.slice((page - 1) * pageSize, page * pageSize), total: found.length }
}

export const getOrder = async (id) => allOrders().find((o) => o.id === id) ?? null

export async function updateOrder(order, change) {
  const { orders } = readDemo()
  writeDemo({ orders: { ...orders, [order.id]: { ...orders[order.id], ...change } } })
}

export const listProducts = async () => (await loadDemoProducts()).map(forAdmin)
export const getProduct = async (id) => (await listProducts()).find((p) => p.id === id) ?? null

export async function saveProduct(input) {
  const all = await loadDemoProducts()
  const others = all.filter((p) => p.id !== input.id)
  if (others.some((p) => p.slug === input.slug)) throw new Error('Another product already uses this web address')
  const codes = new Set(others.flatMap((p) => p.variants.map((v) => v.sku.toLowerCase())))
  if (others.some((p) => p.sku.toLowerCase() === input.sku.toLowerCase()) || input.variants.some((v) => codes.has(v.sku.toLowerCase()))) {
    throw new Error('Another product already uses this product code')
  }
  const before = all.find((p) => p.id === input.id)
  const id = input.id ?? crypto.randomUUID()
  const variants = input.variants.map(({ stockChange, ...v }) => ({
    ...v,
    id: v.id ?? crypto.randomUUID(),
    stock: Math.max(0, (before?.variants.find((b) => b.id === v.id)?.stock ?? 0) + stockChange),
  }))
  const images = await Promise.all(input.images.map(async (i) => ({ name: i.blob ? await toDataUrl(i.blob) : i.path, alt: i.alt })))
  saveOne({ ...input, id, variants, images })
  return id
}

export async function setProductActive(id, active) {
  const product = (await loadDemoProducts()).find((p) => p.id === id)
  if (active && !product.images.length) throw new Error('Add a photo before showing this in the shop')
  saveOne({ ...product, active })
}

export async function deleteProduct(id) {
  const demo = readDemo()
  const products = { ...demo.products }
  delete products[id]
  const deletedProducts = [...new Set([...(demo.deletedProducts ?? []), id])]
  writeDemo({ products, deletedProducts })
}

export async function adjustStock(variantId, change) {
  const product = (await loadDemoProducts()).find((p) => p.variants.some((v) => v.id === variantId))
  let stock = 0
  const variants = product.variants.map((v) => (v.id === variantId ? { ...v, stock: (stock = Math.max(0, v.stock + change)) } : v))
  saveOne({ ...product, variants })
  return stock
}

export const saveContact = async (contact) => writeDemo({ contact })
export const saveDeliverySettings = async (deliverySettings) => writeDemo({ deliverySettings })
export async function savePromoOffer(promoOffer) {
  const rawSlides = Array.isArray(promoOffer?.slides) ? promoOffer.slides : []
  const slides = await Promise.all(
    rawSlides.map(async (s) => ({
      ...s,
      image: s.imageBlob ? await toDataUrl(s.imageBlob) : s.image,
      imageBlob: undefined,
    })),
  )
  const clean = normalizePromoOffer({ ...promoOffer, slides })
  writeDemo({ promoOffer: clean })
  return clean
}
export const cleanupOldRecords = async () => ({ contactsRemoved: 0, webhooksRemoved: 0, emptyCartsRemoved: 0 })
