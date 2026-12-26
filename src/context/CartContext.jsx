import { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react'
import { cartReducer, emptyCart, lineLimit, mergeCarts, sanitizeCart } from '../lib/cart.js'
import { readStored, writeStored } from '../lib/storage.js'
import { loadRemoteCart, saveRemoteCart } from '../services/accountSync.js'
import { useAuth } from './AuthContext.jsx'

const KEY = 'gift-store:cart'
const CartContext = createContext(null)

export function CartProvider({ children }) {
  const { user, loading: authLoading } = useAuth()
  const [cart, dispatch] = useReducer(cartReducer, null, () => sanitizeCart(readStored(KEY, emptyCart)))
  const cartRef = useRef(cart)
  cartRef.current = cart

  const syncedUserRef = useRef(null)
  const prevUserRef = useRef(null)

  useEffect(() => writeStored(KEY, cart), [cart])

  // Keep other open tabs in step while signed out.
  useEffect(() => {
    const onStorage = (e) => e.key === KEY && dispatch({ type: 'replace', cart: sanitizeCart(readStored(KEY, emptyCart)) })
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // Merge local cart into Supabase when signing in; clear local cart on explicit sign-out.
  useEffect(() => {
    if (authLoading) return
    const prevUserId = prevUserRef.current
    const nextUserId = user?.id ?? null
    prevUserRef.current = nextUserId

    if (!nextUserId) {
      syncedUserRef.current = null
      if (prevUserId) dispatch({ type: 'replace', cart: emptyCart })
      return
    }

    if (syncedUserRef.current === nextUserId) return
    let cancelled = false

    ;(async () => {
      try {
        const remote = await loadRemoteCart(nextUserId)
        if (cancelled) return
        const merged = mergeCarts(cartRef.current, remote)
        syncedUserRef.current = nextUserId
        dispatch({ type: 'replace', cart: merged })
        await saveRemoteCart(nextUserId, merged)
      } catch {
        /* Keep syncedUserRef null so failed loads never overwrite remote cart data. */
      }
    })()

    return () => {
      cancelled = true
    }
  }, [user, authLoading])

  // Persist subsequent cart changes while signed in.
  useEffect(() => {
    if (!user?.id || syncedUserRef.current !== user.id) return
    const timer = setTimeout(() => {
      saveRemoteCart(user.id, cart).catch(() => {})
    }, 250)
    return () => clearTimeout(timer)
  }, [cart, user])

  const value = useMemo(
    () => ({
      ...cart,
      count: cart.items.reduce((n, i) => n + i.qty, 0),
      add: (product, variant, qty = 1, personalization = '') =>
        dispatch({ type: 'add', productId: product.id, variantId: variant.id, qty, limit: lineLimit(variant), personalization }),
      setQty: (lineKey, qty) => dispatch({ type: 'setQty', lineKey, qty }),
      remove: (lineKey) => dispatch({ type: 'remove', lineKey }),
      setNote: (note) => dispatch({ type: 'note', note }),
      clear: () => dispatch({ type: 'replace', cart: emptyCart }),
    }),
    [cart],
  )
  return <CartContext value={value}>{children}</CartContext>
}

export const useCart = () => useContext(CartContext)
