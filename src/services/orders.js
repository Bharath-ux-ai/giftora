import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

const toRupees = (paise) => Math.round((paise ?? 0) / 100)

export async function listMyOrders(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return []
  const { data, error } = await supabase
    .from('orders')
    .select(`
      id, order_number, status, payment_method, payment_status,
      total_paise, tracking_carrier, tracking_number, tracking_url, created_at,
      items:order_items(id, product_name, variant_name, sku, personalization, unit_price_paise, quantity, line_total_paise)
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return (data ?? []).map((o) => ({
    id: o.id,
    orderNumber: o.order_number,
    status: o.status,
    paymentMethod: o.payment_method,
    paymentStatus: o.payment_status,
    total: toRupees(o.total_paise),
    trackingCarrier: o.tracking_carrier,
    trackingNumber: o.tracking_number,
    trackingUrl: o.tracking_url,
    createdAt: o.created_at,
    items: (o.items ?? []).map((i) => ({
      id: i.id,
      productName: i.product_name,
      variantName: i.variant_name,
      sku: i.sku,
      personalization: i.personalization ?? '',
      unitPrice: toRupees(i.unit_price_paise),
      quantity: i.quantity,
      lineTotal: toRupees(i.line_total_paise),
    })),
  }))
}

async function extractFunctionError(error) {
  const ctx = error?.context
  if (ctx && typeof ctx.json === 'function') {
    const body = await ctx.json().catch(() => null)
    if (body?.error) return body.error
  }
  if (/Failed to send a request/i.test(error?.message ?? '')) {
    return 'Order service (create-order Edge Function) is not deployed in Supabase yet.'
  }
  return error?.message || 'Could not place your order'
}

export async function createCodOrder(payload) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Checkout requires Supabase to be configured.')
  }
  const { data, error } = await supabase.functions.invoke('create-order', {
    body: { ...payload, paymentMethod: 'cod' },
  })
  if (error) {
    throw new Error(await extractFunctionError(error))
  }
  if (data?.error) {
    throw new Error(data.error)
  }
  const o = data.order
  return {
    id: o.id,
    orderNumber: o.orderNumber,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    subtotal: toRupees(o.subtotalPaise),
    deliveryFee: toRupees(o.deliveryFeePaise),
    codFee: toRupees(o.codFeePaise),
    total: toRupees(o.totalPaise),
    emailSent: Boolean(data.emailSent),
    emailError: data.emailError ?? null,
    createdAt: o.createdAt,
  }
}

export async function trackOrderStatus({ orderNumber, mobile }) {
  if (!isSupabaseConfigured || !supabase) return null
  const { data, error } = await supabase.rpc('track_order', {
    p_order_number: orderNumber,
    p_mobile: mobile,
  })
  if (error) throw new Error(error.message)
  if (!data) return null
  return {
    orderNumber: data.orderNumber,
    status: data.status,
    paymentMethod: data.paymentMethod,
    paymentStatus: data.paymentStatus,
    total: toRupees(data.totalPaise),
    trackingCarrier: data.trackingCarrier,
    trackingNumber: data.trackingNumber,
    trackingUrl: data.trackingUrl,
    createdAt: data.createdAt,
    items: (data.items ?? []).map((i) => ({
      productName: i.productName,
      variantName: i.variantName,
      personalization: i.personalization ?? '',
      quantity: i.quantity,
      lineTotal: toRupees(i.lineTotalPaise),
    })),
  }
}
