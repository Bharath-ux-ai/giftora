/**
 * Pure cart logic. The cart holds ids and quantities only, never prices:
 * prices are read from the catalogue for display and recalculated by the server at checkout.
 */
import { store } from '../config/store.js'
import { hasPrice, unitPrice } from './money.js'

export const emptyCart = { items: [], note: { to: '', from: '', message: '' } }
export const isUuid = (value) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
export const cartLineKey = (item) => (item.personalization ? `${item.variantId}::${item.personalization}` : item.variantId)

const cleanPersonalization = (value) => (typeof value === 'string' ? value.trim().slice(0, 80) : '')

/** Repairs anything read from storage, which the visitor could have edited. */
export function sanitizeCart(raw) {
  const items = Array.isArray(raw?.items) ? raw.items : []
  const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '')
  return {
    items: items
      .filter((i) => typeof i?.productId === 'string' && typeof i?.variantId === 'string' && Number.isInteger(i.qty) && i.qty > 0)
      .map(({ productId, variantId, qty, personalization }) => {
        const custom = cleanPersonalization(personalization)
        return {
          productId,
          variantId,
          qty: Math.min(qty, store.maxPerLine),
          ...(custom ? { personalization: custom } : {}),
        }
      }),
    note: { to: text(raw?.note?.to, 40), from: text(raw?.note?.from, 40), message: text(raw?.note?.message, store.noteMaxLength) },
  }
}

export const lineLimit = (variant) => Math.min(variant.stock, store.maxPerLine)

export function mergeCarts(localCart, remoteCart) {
  const local = sanitizeCart(localCart)
  const remote = sanitizeCart(remoteCart)
  const byLine = new Map()

  for (const item of [...remote.items, ...local.items]) {
    const key = cartLineKey(item)
    const existing = byLine.get(key)
    const qty = Math.min((existing?.qty ?? 0) + item.qty, store.maxPerLine)
    byLine.set(key, {
      productId: item.productId,
      variantId: item.variantId,
      qty,
      ...(item.personalization ? { personalization: item.personalization } : {}),
    })
  }

  return sanitizeCart({
    items: [...byLine.values()],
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
      const custom = cleanPersonalization(action.personalization)
      const existing = state.items.find((i) => i.variantId === variantId && (i.personalization ?? '') === custom)
      const usedElsewhere = state.items
        .filter((i) => i.variantId === variantId && i !== existing)
        .reduce((sum, i) => sum + i.qty, 0)
      const next = Math.min((existing?.qty ?? 0) + qty, Math.max(0, limit - usedElsewhere))
      if (next < 1) return state
      const nextItem = {
        productId,
        variantId,
        qty: next,
        ...(custom ? { personalization: custom } : {}),
      }
      const items = existing
        ? state.items.map((i) => (i === existing ? nextItem : i))
        : [...state.items, nextItem]
      return { ...state, items }
    }
    case 'setQty':
      return {
        ...state,
        items: state.items.map((i) =>
          (action.lineKey ? cartLineKey(i) === action.lineKey : i.variantId === action.variantId)
            ? { ...i, qty: Math.max(1, action.qty) }
            : i,
        ),
      }
    case 'remove':
      return {
        ...state,
        items: state.items.filter((i) =>
          action.lineKey ? cartLineKey(i) !== action.lineKey : i.variantId !== action.variantId,
        ),
      }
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
  const variantTotals = new Map()
  for (const item of items) {
    variantTotals.set(item.variantId, (variantTotals.get(item.variantId) ?? 0) + item.qty)
  }

  const lines = items.flatMap((item) => {
    const product = products.find((p) => p.id === item.productId)
    const variant = product?.variants.find((v) => v.id === item.variantId)
    if (!variant) return []
    const limit = lineLimit(variant)
    const variantQty = variantTotals.get(item.variantId) ?? item.qty
    const unavailable = !hasPrice(variant) || limit === 0
    return [{
      ...item,
      lineKey: cartLineKey(item),
      personalization: item.personalization ?? '',
      product,
      variant,
      limit,
      soldOut: unavailable,
      tooMany: !unavailable && (item.qty > limit || variantQty > limit),
      total: unitPrice(variant) * item.qty,
    }]
  })
  return {
    lines,
    subtotal: lines.filter((l) => !l.soldOut).reduce((sum, l) => sum + l.total, 0),
    hasProblem: lines.some((l) => l.soldOut || l.tooMany),
  }
}
