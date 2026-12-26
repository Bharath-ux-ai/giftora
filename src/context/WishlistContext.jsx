import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { mergeWishlists } from '../lib/cart.js'
import { readStored, writeStored } from '../lib/storage.js'
import { loadRemoteWishlist, saveRemoteWishlist } from '../services/accountSync.js'
import { useAuth } from './AuthContext.jsx'

const KEY = 'gift-store:wishlist'
const WishlistContext = createContext(null)
const load = () => {
  const saved = readStored(KEY, [])
  return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : []
}

export function WishlistProvider({ children }) {
  const { user, loading: authLoading } = useAuth()
  const [ids, setIds] = useState(load)
  const idsRef = useRef(ids)
  idsRef.current = ids

  const syncedUserRef = useRef(null)
  const prevUserRef = useRef(null)

  useEffect(() => writeStored(KEY, ids), [ids])

  useEffect(() => {
    if (authLoading) return
    const prevUserId = prevUserRef.current
    const nextUserId = user?.id ?? null
    prevUserRef.current = nextUserId

    if (!nextUserId) {
      syncedUserRef.current = null
      if (prevUserId) setIds([])
      return
    }

    if (syncedUserRef.current === nextUserId) return
    let cancelled = false

    ;(async () => {
      try {
        const remoteIds = await loadRemoteWishlist(nextUserId)
        if (cancelled) return
        const merged = mergeWishlists(idsRef.current, remoteIds)
        syncedUserRef.current = nextUserId
        setIds(merged)
        await saveRemoteWishlist(nextUserId, merged)
      } catch {
        /* Keep syncedUserRef null so failed loads never overwrite remote wishlist data. */
      }
    })()

    return () => {
      cancelled = true
    }
  }, [user, authLoading])

  useEffect(() => {
    if (!user?.id || syncedUserRef.current !== user.id) return
    const timer = setTimeout(() => {
      saveRemoteWishlist(user.id, ids).catch(() => {})
    }, 250)
    return () => clearTimeout(timer)
  }, [ids, user])

  const value = useMemo(
    () => ({
      ids,
      has: (id) => ids.includes(id),
      toggle: (id) => setIds((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id])),
    }),
    [ids],
  )
  return <WishlistContext value={value}>{children}</WishlistContext>
}

export const useWishlist = () => useContext(WishlistContext)
