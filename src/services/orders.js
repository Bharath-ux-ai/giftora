import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

const toRupees = (paise) => Math.round((paise ?? 0) / 100)

export async function listMyOrders(userId) {
  if (!isSupabaseConfigured || !supabase || !userId) return []
  const { data, error } = await supabase
    .from('orders')
    .select(`
      id, order_number, status, payment_method, payment_status,
      total_paise, tracking_carrier, tracking_number, tracking_url, created_at,
      items:order_items(id, product_name, variant_name, sku, unit_price_paise, quantity, line_total_paise)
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
      unitPrice: toRupees(i.unit_price_paise),
      quantity: i.quantity,
      lineTotal: toRupees(i.line_total_paise),
    })),
  }))
}
