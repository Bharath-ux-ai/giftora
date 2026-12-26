import { emptyCart, isUuid, sanitizeCart } from '../lib/cart.js'
import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

export async function loadRemoteCart(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return emptyCart
  const { data: cartRow, error: cartError } = await supabase
    .from('carts')
    .select('id, note_to, note_from, note_message')
    .eq('user_id', userId)
    .maybeSingle()

  if (cartError) throw new Error(cartError.message)
  if (!cartRow) return emptyCart

  const { data: itemRows, error: itemsError } = await supabase
    .from('cart_items')
    .select('product_id, variant_id, quantity')
    .eq('cart_id', cartRow.id)

  if (itemsError) throw new Error(itemsError.message)

  return sanitizeCart({
    items: (itemRows ?? []).map((r) => ({ productId: r.product_id, variantId: r.variant_id, qty: r.quantity })),
    note: { to: cartRow.note_to, from: cartRow.note_from, message: cartRow.note_message },
  })
}

export async function saveRemoteCart(userId, cart) {
  if (!isSupabaseConfigured || !supabase || !userId) return
  const clean = sanitizeCart(cart)
  const validItems = clean.items.filter((i) => isUuid(i.productId) && isUuid(i.variantId))

  const { data: cartRow, error: cartError } = await supabase
    .from('carts')
    .upsert(
      {
        user_id: userId,
        note_to: clean.note.to,
        note_from: clean.note.from,
        note_message: clean.note.message,
      },
      { onConflict: 'user_id' },
    )
    .select('id')
    .single()

  if (cartError) throw new Error(cartError.message)

  const { data: existingRows, error: fetchError } = await supabase
    .from('cart_items')
    .select('variant_id')
    .eq('cart_id', cartRow.id)

  if (fetchError) throw new Error(fetchError.message)

  const desiredIds = new Set(validItems.map((i) => i.variantId))
  const toDelete = (existingRows ?? []).map((r) => r.variant_id).filter((id) => !desiredIds.has(id))

  if (toDelete.length > 0) {
    const { error: delError } = await supabase
      .from('cart_items')
      .delete()
      .eq('cart_id', cartRow.id)
      .in('variant_id', toDelete)
    if (delError) throw new Error(delError.message)
  }

  if (validItems.length > 0) {
    const { error: upsertError } = await supabase
      .from('cart_items')
      .upsert(
        validItems.map((i) => ({
          cart_id: cartRow.id,
          product_id: i.productId,
          variant_id: i.variantId,
          quantity: i.qty,
        })),
        { onConflict: 'cart_id,variant_id' },
      )
    if (upsertError) throw new Error(upsertError.message)
  }
}

export async function loadRemoteWishlist(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return []
  const { data, error } = await supabase
    .from('wishlists')
    .select('product_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })

  if (error) throw new Error(error.message)
  return (data ?? []).map((r) => r.product_id)
}

export async function saveRemoteWishlist(userId, ids) {
  if (!isSupabaseConfigured || !supabase || !userId) return
  const validIds = [...new Set((ids ?? []).filter(isUuid))]

  const { data: existingRows, error: fetchError } = await supabase
    .from('wishlists')
    .select('product_id')
    .eq('user_id', userId)

  if (fetchError) throw new Error(fetchError.message)

  const desiredSet = new Set(validIds)
  const existingSet = new Set((existingRows ?? []).map((r) => r.product_id))
  const toDelete = [...existingSet].filter((id) => !desiredSet.has(id))
  const toInsert = validIds.filter((id) => !existingSet.has(id))

  if (toDelete.length > 0) {
    const { error: delError } = await supabase
      .from('wishlists')
      .delete()
      .eq('user_id', userId)
      .in('product_id', toDelete)
    if (delError) throw new Error(delError.message)
  }

  if (toInsert.length > 0) {
    const { error: insError } = await supabase
      .from('wishlists')
      .upsert(
        toInsert.map((productId) => ({ user_id: userId, product_id: productId })),
        { onConflict: 'user_id,product_id' },
      )
    if (insError) throw new Error(insError.message)
  }
}
