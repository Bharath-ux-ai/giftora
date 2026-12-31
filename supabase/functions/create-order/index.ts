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

const escapeHtml = (value: unknown) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')

const formatInr = (paise: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Math.round(paise / 100))

async function sendBrevoEmail({
  apiKey,
  fromEmail,
  toEmail,
  toName,
  subject,
  htmlContent,
}: {
  apiKey: string
  fromEmail: string
  toEmail: string
  toName?: string
  subject: string
  htmlContent: string
}) {
  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender: { name: 'Wrapbloom', email: fromEmail },
      to: [{ email: toEmail, name: toName || toEmail }],
      subject,
      htmlContent,
    }),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Brevo error (${res.status}): ${errText}`)
  }
}

function buildOrderEmailHtml(
  order: {
    orderNumber: string
    subtotalPaise: number
    deliveryFeePaise: number
    codFeePaise: number
    totalPaise: number
    items?: Array<{ product_name: string; variant_name: string; personalization?: string; quantity: number; line_total_paise: number }>
  },
  payload: {
    customer: { name: string; mobile: string; email: string }
    shippingAddress: { line1: string; line2?: string; city: string; state: string; pinCode: string }
    giftNote?: { to?: string; from?: string; message?: string }
  },
  isAdmin = false,
) {
  const itemsHtml = (order.items ?? [])
    .map(
      (i) =>
        `<tr>
          <td style="padding:8px 0;border-bottom:1px solid #e6dce1;">${escapeHtml(i.product_name)}${i.variant_name !== 'Standard' ? ` (${escapeHtml(i.variant_name)})` : ''}${i.personalization ? `<br/><span style="color:#6c5f66;font-size:12px;">Personalization: &ldquo;${escapeHtml(i.personalization)}&rdquo;</span>` : ''} &times; ${i.quantity}</td>
          <td style="padding:8px 0;border-bottom:1px solid #e6dce1;text-align:right;">${escapeHtml(formatInr(i.line_total_paise))}</td>
        </tr>`,
    )
    .join('')

  const a = payload.shippingAddress
  const note = payload.giftNote
  const hasNote = Boolean(note?.to || note?.from || note?.message)

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#fff9fb;font-family:Georgia,serif;color:#2d1722;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #f1d9e3;padding:28px;">
      <p style="margin:0;font-size:12px;letter-spacing:0.2em;text-transform:uppercase;color:#b83d6f;">WRAPBLOOM · BELLARI</p>
      <h1 style="margin:10px 0 6px;font-size:24px;font-weight:normal;">${isAdmin ? `New COD order ${escapeHtml(order.orderNumber)}` : `Thank you, ${escapeHtml(payload.customer.name)}`}</h1>
      <p style="margin:0 0 20px;color:#6c5f66;font-family:system-ui,sans-serif;font-size:14px;">
        ${isAdmin ? 'A new Cash on Delivery order has been placed.' : `Your order <strong>${escapeHtml(order.orderNumber)}</strong> is confirmed for Cash on Delivery.`}
      </p>
      <table style="width:100%;border-collapse:collapse;font-family:system-ui,sans-serif;font-size:14px;">
        ${itemsHtml}
        <tr><td style="padding:8px 0;color:#6c5f66;">Subtotal</td><td style="padding:8px 0;text-align:right;">${escapeHtml(formatInr(order.subtotalPaise))}</td></tr>
        <tr><td style="padding:8px 0;color:#6c5f66;">Delivery</td><td style="padding:8px 0;text-align:right;">${order.deliveryFeePaise ? escapeHtml(formatInr(order.deliveryFeePaise)) : 'Free'}</td></tr>
        ${order.codFeePaise ? `<tr><td style="padding:8px 0;color:#6c5f66;">Cash on delivery fee</td><td style="padding:8px 0;text-align:right;">${escapeHtml(formatInr(order.codFeePaise))}</td></tr>` : ''}
        <tr><td style="padding:12px 0 0;border-top:1px solid #2a0e31;font-weight:600;">Amount payable on delivery</td><td style="padding:12px 0 0;border-top:1px solid #2a0e31;text-align:right;font-weight:600;">${escapeHtml(formatInr(order.totalPaise))}</td></tr>
      </table>
      <div style="margin-top:24px;padding-top:16px;border-top:1px solid #e6dce1;font-family:system-ui,sans-serif;font-size:14px;">
        <p style="margin:0 0 6px;font-weight:600;">Delivery address</p>
        <p style="margin:0;color:#6c5f66;">
          ${escapeHtml(payload.customer.name)}<br/>
          ${escapeHtml(a.line1)}${a.line2 ? `<br/>${escapeHtml(a.line2)}` : ''}<br/>
          ${escapeHtml(a.city)}, ${escapeHtml(a.state)} — ${escapeHtml(a.pinCode)}<br/>
          Mobile: ${escapeHtml(payload.customer.mobile)}
        </p>
        ${hasNote ? `<p style="margin:14px 0 4px;font-weight:600;">Gift note</p><p style="margin:0;color:#535c7d;">${note?.to ? `To: ${escapeHtml(note.to)}<br/>` : ''}${escapeHtml(note?.message ?? '')}${note?.from ? `<br/>From: ${escapeHtml(note.from)}` : ''}</p>` : ''}
      </div>
    </div>
  </body>
</html>`
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: 'Supabase server environment variables are missing' }, 500)
  }

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ error: 'Invalid request JSON' }, 400)
  }

  if (body.paymentMethod !== 'cod') {
    return json({ error: 'Online payments open in Phase 5. Choose Cash on delivery for now.' }, 400)
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

  let userId: string | null = null
  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  if (token && token.split('.').length === 3) {
    const { data } = await supabaseAdmin.auth.getUser(token)
    if (data?.user?.id && data.user.role === 'authenticated') {
      userId = data.user.id
    }
  }

  if (!userId) {
    return json({ error: 'Please sign in before placing an order.' }, 401)
  }

  const { data: order, error } = await supabaseAdmin.rpc('create_cod_order', {
    p_user_id: userId,
    p_payload: body,
  })

  if (error) {
    return json({ error: error.message || 'Could not place order' }, 400)
  }

  let emailSent = false
  let emailError: string | null = null
  const emailApiKey = Deno.env.get('EMAIL_API_KEY')?.trim()
  const emailFrom = Deno.env.get('EMAIL_FROM')?.trim()
  const adminEmail = Deno.env.get('ADMIN_NOTIFY_EMAIL')?.trim()
  const sheetUrl = Deno.env.get('GOOGLE_SHEET_WEBHOOK_URL')?.trim()
  const sheetSecret = Deno.env.get('GOOGLE_SHEET_SECRET')?.trim()

  const payload = body as {
    customer: { name: string; mobile: string; email: string }
    shippingAddress: { line1: string; line2?: string; city: string; state: string; pinCode: string }
    giftNote?: { to?: string; from?: string; message?: string }
    instructions?: string
  }

  if (order?.created && emailApiKey && emailFrom) {
    try {
      await sendBrevoEmail({
        apiKey: emailApiKey,
        fromEmail: emailFrom,
        toEmail: payload.customer.email,
        toName: payload.customer.name,
        subject: `Order ${order.orderNumber} confirmed (Cash on Delivery) — Wrapbloom`,
        htmlContent: buildOrderEmailHtml(order, payload, false),
      })
      if (adminEmail && adminEmail.toLowerCase() !== payload.customer.email.toLowerCase()) {
        await sendBrevoEmail({
          apiKey: emailApiKey,
          fromEmail: emailFrom,
          toEmail: adminEmail,
          toName: 'Wrapbloom Admin',
          subject: `New COD Order ${order.orderNumber} — ${formatInr(order.totalPaise)}`,
          htmlContent: buildOrderEmailHtml(order, payload, true),
        })
      }
      emailSent = true
    } catch (err) {
      emailError = err instanceof Error ? err.message : 'Email notification failed'
      console.error('Brevo email error:', emailError)
    }
  }

  if (order?.created && sheetUrl) {
    try {
      const noteText = [
        payload.giftNote?.to ? `To: ${payload.giftNote.to}` : '',
        payload.giftNote?.message ?? '',
        payload.giftNote?.from ? `From: ${payload.giftNote.from}` : '',
      ].filter(Boolean).join(' | ')
      await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'order',
          secret: sheetSecret ?? '',
          createdAt: order.createdAt,
          orderNumber: order.orderNumber,
          customerName: payload.customer.name,
          customerPhone: payload.customer.mobile,
          customerEmail: payload.customer.email,
          addressLine: [payload.shippingAddress.line1, payload.shippingAddress.line2].filter(Boolean).join(', '),
          city: payload.shippingAddress.city,
          state: payload.shippingAddress.state,
          pinCode: payload.shippingAddress.pinCode,
          items: (order.items ?? []).map((i: { product_name: string; variant_name: string; personalization?: string; quantity: number }) => ({
            productName: i.product_name,
            variantName: i.variant_name,
            personalization: i.personalization ?? '',
            quantity: i.quantity,
          })),
          giftNote: noteText,
          instructions: payload.instructions ?? '',
          totalRupees: Math.round((order.totalPaise ?? 0) / 100),
          paymentLabel: 'Cash on Delivery (Unpaid)',
          status: order.status ?? 'pending',
        }),
        signal: AbortSignal.timeout(3500),
      })
    } catch (err) {
      console.error('Google Sheet sync error:', err instanceof Error ? err.message : err)
    }
  }

  return json({ order, emailSent, emailError })
})
