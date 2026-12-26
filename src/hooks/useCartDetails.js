import { useCart } from '../context/CartContext.jsx'
import { resolveCart } from '../lib/cart.js'
import { getProductsByIds, peekProductsByIds } from '../services/catalog.js'
import { useAsync } from './useAsync.js'

/** Cart lines with current names, prices and stock from the catalogue. */
export function useCartDetails() {
  const { items } = useCart()
  const ids = [...new Set(items.map((i) => i.productId))].sort()
  const { status, data, retry } = useAsync(() => getProductsByIds(ids), ids.join(), peekProductsByIds(ids))
  return { status, retry, ...resolveCart(items, data ?? []) }
}
