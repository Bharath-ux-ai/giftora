import { createClient } from 'npm:@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })

const methodName: Record<string, string> = {
  cod: 'Cash on Delivery',
  upi: 'UPI',
  card: 'Card',
  netbanking: 'Net banking',
}

const paymentStateName: Record<string, string> = {
  unpaid: 'Unpaid',
  pending: 'Pending',
  paid: 'Paid',
  failed: 'Failed',
  refunded: 'Refunded',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: 'Supabase server environment variables are missing' }, 500)
  }

  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (!token || token.split('.').length !== 3) {
    return json({ error: 'Admin sign-in required' }, 401)
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)
  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token)
  const userId = userData?.user?.id
  if (userErr || !userId) {
    return json({ error: 'Invalid session' }, 401)
  }

  const { data: roleRow } = await supabaseAdmin
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .in('role', ['admin', 'staff'])
    .maybeSingle()

  if (!roleRow) {
    return json({ error: 'Admin access required' }, 403)
  }

  let body: { orderId?: string }
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid JSON' }, 400)
  }

  const orderId = String(body.orderId ?? '').trim()
  if (!orderId) return json({ error: 'orderId is required' }, 400)

  const sheetUrl = Deno.env.get('GOOGLE_SHEET_WEBHOOK_URL')?.trim()
  const sheetSecret = Deno.env.get('GOOGLE_SHEET_SECRET')?.trim()
  if (!sheetUrl) {
    return json({ ok: true, skipped: 'GOOGLE_SHEET_WEBHOOK_URL not configured' })
  }

  const { data: order, error: orderErr } = await supabaseAdmin
    .from('orders')
    .select(`
      order_number, status, payment_method, payment_status,
      customer_name, customer_phone, customer_email,
      shipping_address, gift_note, delivery_instructions,
      total_paise, created_at,
      items:order_items(product_name, variant_name, personalization, quantity)
    `)
    .eq('id', orderId)
    .maybeSingle()

  if (orderErr || !order) {
    return json({ error: orderErr?.message || 'Order not found' }, 404)
  }

  const addr = (order.shipping_address ?? {}) as Record<string, string>
  const note = (order.gift_note ?? {}) as Record<string, string>
  const noteText = [
    note.to ? `To: ${note.to}` : '',
    note.message ?? '',
    note.from ? `From: ${note.from}` : '',
  ].filter(Boolean).join(' | ')

  const paymentLabel = `${methodName[order.payment_method] ?? order.payment_method} (${paymentStateName[order.payment_status] ?? order.payment_status})`

  try {
    const res = await fetch(sheetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'order_update',
        secret: sheetSecret ?? '',
        createdAt: order.created_at,
        orderNumber: order.order_number,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        customerEmail: order.customer_email,
        addressLine: [addr.line1, addr.line2].filter(Boolean).join(', '),
        city: addr.city ?? '',
        state: addr.state ?? '',
        pinCode: addr.pin_code ?? '',
        items: ((order.items ?? []) as Array<{ product_name: string; variant_name: string; personalization?: string; quantity: number }>).map((i) => ({
          productName: i.product_name,
          variantName: i.variant_name,
          personalization: i.personalization ?? '',
          quantity: i.quantity,
        })),
        giftNote: noteText,
        instructions: order.delivery_instructions ?? '',
        totalRupees: Math.round((order.total_paise ?? 0) / 100),
        paymentLabel,
        status: order.status,
      }),
      signal: AbortSignal.timeout(4500),
    })
    const result = await res.text()
    return json({ ok: res.ok, result })
  } catch (err) {
    return json({ ok: false, error: err instanceof Error ? err.message : 'Google Sheet sync failed' }, 502)
  }
})
