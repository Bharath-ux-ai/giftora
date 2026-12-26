/**
 * Pure cart logic. The cart holds ids and quantities only, never prices:
 * prices are read from the catalogue for display and recalculated by the server at checkout.
 */
import { store } from '../config/store.js'
import { unitPrice } from './money.js'

export const emptyCart = { items: [], note: { to: '', from: '', message: '' } }
export const isUuid = (value) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)

/** Repairs anything read from storage, which the visitor could have edited. */
export function sanitizeCart(raw) {
  const items = Array.isArray(raw?.items) ? raw.items : []
  const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
  return {
    items: items
      .filter((i) => typeof i?.productId === 'string' && typeof i?.variantId === 'string' && Number.isInteger(i.qty) && i.qty > 0)
      .map(({ productId, variantId, qty }) => ({ productId, variantId, qty: Math.min(qty, store.maxPerLine) })),
    note: { to: text(raw?.note?.to, 40), from: text(raw?.note?.from, 40), message: text(raw?.note?.message, store.noteMaxLength) },
  }
}

export const lineLimit = (variant) => Math.min(variant.stock, store.maxPerLine)

export function mergeCarts(localCart, remoteCart) {
  const local = sanitizeCart(localCart)
  const remote = sanitizeCart(remoteCart)
  const byVariant = new Map()

  for (const item of [...remote.items, ...local.items]) {
    const existing = byVariant.get(item.variantId)
    const qty = Math.min((existing?.qty ?? 0) + item.qty, store.maxPerLine)
    byVariant.set(item.variantId, { productId: item.productId, variantId: item.variantId, qty })
  }

  return sanitizeCart({
    items: [...byVariant.values()],
    note: {
      to: local.note.to || remote.note.to,
      from: local.note.from || remote.note.from,
      message: local.note.message || remote.note.message,
    },
  })
}

export function mergeWishlists(localIds, remoteIds) {
  const clean = (list) => (Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [])
  return [...new Set([...clean(remoteIds), ...clean(localIds)])]
}

export function cartReducer(state, action) {
  switch (action.type) {
    case 'add': {
      const { productId, variantId, qty, limit } = action
      const existing = state.items.find((i) => i.variantId === variantId)
      const next = Math.min((existing?.qty ?? 0) + qty, limit)
      if (next < 1) return state
      const items = existing
        ? state.items.map((i) => (i === existing ? { ...i, qty: next } : i))
        : [...state.items, { productId, variantId, qty: next }]
      return { ...state, items }
    }
    case 'setQty':
      return { ...state, items: state.items.map((i) => (i.variantId === action.variantId ? { ...i, qty: Math.max(1, action.qty) } : i)) }
    case 'remove':
      return { ...state, items: state.items.filter((i) => i.variantId !== action.variantId) }
    case 'note':
      return { ...state, note: { ...state.note, ...action.note } }
    case 'replace':
      return action.cart
    default:
      return state
  }
}

/** Joins cart ids to live catalogue data and flags lines that can no longer be bought as saved. */
export function resolveCart(items, products) {
  const lines = items.flatMap((item) => {
    const product = products.find((p) => p.id === item.productId)
    const variant = product?.variants.find((v) => v.id === item.variantId)
    if (!variant) return []
    const limit = lineLimit(variant)
    return [{ ...item, product, variant, limit, soldOut: limit === 0, tooMany: limit > 0 && item.qty > limit, total: unitPrice(variant) * item.qty }]
  })
  return {
    lines,
    subtotal: lines.filter((l) => !l.soldOut).reduce((sum, l) => sum + l.total, 0),
    hasProblem: lines.some((l) => l.soldOut || l.tooMany),
  }
}
