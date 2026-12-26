import { supabase } from '../lib/supabase.js'
import { normalizeMobile } from '../lib/validation.js'

const requireClient = () => {
  if (!supabase) throw new Error('Accounts are not configured yet.')
  return supabase
}

export async function fetchProfile(userId) {
  const client = requireClient()
  const { data, error } = await client
    .from('profiles')
    .select('id, full_name, phone, email')
    .eq('id', userId)
    .maybeSingle()

  if (error) throw new Error(error.message)
  return data
    ? { id: data.id, fullName: data.full_name ?? '', phone: data.phone ?? '', email: data.email ?? '' }
    : { id: userId, fullName: '', phone: '', email: '' }
}

export async function updateProfile(userId, { fullName, phone, email }) {
  const client = requireClient()
  const normalizedPhone = phone?.trim() ? normalizeMobile(phone) : null
  const { data, error } = await client
    .from('profiles')
    .upsert({ id: userId, full_name: fullName.trim(), phone: normalizedPhone, email: email ?? null })
    .select('id, full_name, phone, email')
    .single()

  if (error) throw new Error(error.message)
  return { id: data.id, fullName: data.full_name ?? '', phone: data.phone ?? '', email: data.email ?? '' }
}

export async function fetchUserRole(userId) {
  const client = requireClient()
  const { data, error } = await client
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) return null
  return data?.role ?? null
}

function mapAddress(row) {
  return {
    id: row.id,
    label: row.label,
    recipientName: row.recipient_name,
    phone: row.phone,
    line1: row.line1,
    line2: row.line2 ?? '',
    city: row.city,
    state: row.state,
    pinCode: row.pin_code,
    isDefault: Boolean(row.is_default),
  }
}

const ADDR_TTL_MS = 5 * 60_000
const addressCache = new Map()

export function peekAddresses(userId) {
  const entry = userId ? addressCache.get(userId) : null
  if (!entry || Date.now() - entry.at >= ADDR_TTL_MS) return undefined
  return entry.data
}

export async function listAddresses(userId) {
  const cached = peekAddresses(userId)
  if (cached) return cached
  const client = requireClient()
  const { data, error } = await client
    .from('addresses')
    .select('*')
    .eq('user_id', userId)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  const list = (data ?? []).map(mapAddress)
  if (userId) addressCache.set(userId, { at: Date.now(), data: list })
  return list
}

export async function saveAddress(userId, address) {
  const client = requireClient()
  const payload = {
    user_id: userId,
    label: address.label.trim(),
    recipient_name: address.recipientName.trim(),
    phone: normalizeMobile(address.phone),
    line1: address.line1.trim(),
    line2: (address.line2 ?? '').trim(),
    city: address.city.trim(),
    state: address.state,
    pin_code: address.pinCode.trim(),
  }

  let saved
  if (address.id) {
    const { data, error } = await client
      .from('addresses')
      .update(payload)
      .eq('id', address.id)
      .eq('user_id', userId)
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    saved = data
  } else {
    const { data, error } = await client
      .from('addresses')
      .insert({ ...payload, is_default: false })
      .select('*')
      .single()
    if (error) throw new Error(error.message)
    saved = data
  }

  if (address.isDefault) {
    const { error: rpcError } = await client.rpc('set_default_address', { p_address_id: saved.id })
    if (rpcError) throw new Error(rpcError.message)
    saved.is_default = true
  }
  if (userId) addressCache.delete(userId)

  return mapAddress(saved)
}

export async function setDefaultAddress(addressId) {
  const client = requireClient()
  const { error } = await client.rpc('set_default_address', { p_address_id: addressId })
  if (error) throw new Error(error.message)
  addressCache.clear()
}

export async function deleteAddress(userId, addressId) {
  const client = requireClient()
  const { error } = await client
    .from('addresses')
    .delete()
    .eq('id', addressId)
    .eq('user_id', userId)

  if (error) throw new Error(error.message)
  if (userId) addressCache.delete(userId)
}
