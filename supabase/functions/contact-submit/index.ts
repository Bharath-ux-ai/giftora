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

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

async function sendBrevoEmail({
  apiKey,
  fromEmail,
  toEmail,
  replyToEmail,
  replyToName,
  subject,
  htmlContent,
}: {
  apiKey: string
  fromEmail: string
  toEmail: string
  replyToEmail?: string
  replyToName?: string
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
      to: [{ email: toEmail, name: 'Wrapbloom Team' }],
      ...(replyToEmail ? { replyTo: { email: replyToEmail, name: replyToName || replyToEmail } } : {}),
      subject,
      htmlContent,
    }),
  })
  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Brevo error (${res.status}): ${errText}`)
  }
}

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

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

  // Hidden spam-trap field: silently accept bots without storing or notifying.
  if (String(body.website ?? '').trim() !== '') {
    return json({ ok: true })
  }

  const forwarded = req.headers.get('x-forwarded-for') ?? ''
  const clientIp = forwarded.split(',')[0].trim() || req.headers.get('cf-connecting-ip') || 'unknown'
  const ipHash = await sha256Hex(clientIp)
  const since = new Date(Date.now() - 15 * 60 * 1000).toISOString()

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)
  const type = String(body.type ?? 'contact').trim()

  if (type === 'newsletter') {
    const email = String(body.email ?? '').trim().toLowerCase()
    if (!emailRe.test(email) || email.length > 254) {
      return json({ error: 'Enter a valid email address' }, 400)
    }

    const { count: recentIpCount } = await supabaseAdmin
      .from('newsletter_subscribers')
      .select('id', { count: 'exact', head: true })
      .eq('ip_hash', ipHash)
      .gte('created_at', since)
    if ((recentIpCount ?? 0) >= 5) {
      return json({ error: 'Too many requests. Please try again in a few minutes.' }, 429)
    }

    const { data: existing } = await supabaseAdmin
      .from('newsletter_subscribers')
      .select('id')
      .ilike('email', email)
      .maybeSingle()

    if (existing) {
      return json({ ok: true, alreadySubscribed: true })
    }

    const { error } = await supabaseAdmin.from('newsletter_subscribers').insert({
      email,
      ip_hash: ipHash,
    })
    if (error) {
      if (error.code === '23505') return json({ ok: true, alreadySubscribed: true })
      return json({ error: error.message || 'Could not save your email' }, 500)
    }

    const sheetUrl = Deno.env.get('GOOGLE_SHEET_WEBHOOK_URL')?.trim()
    const sheetSecret = Deno.env.get('GOOGLE_SHEET_SECRET')?.trim()
    if (sheetUrl) {
      try {
        await fetch(sheetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'newsletter', secret: sheetSecret ?? '', email, createdAt: new Date().toISOString() }),
          signal: AbortSignal.timeout(3500),
        })
      } catch (err) {
        console.error('Google Sheet newsletter sync error:', err instanceof Error ? err.message : err)
      }
    }

    return json({ ok: true, alreadySubscribed: false })
  }

  if (type !== 'contact') {
    return json({ error: 'Unsupported submission type' }, 400)
  }

  const name = String(body.name ?? '').trim()
  const email = String(body.email ?? '').trim()
  const message = String(body.message ?? '').trim()

  if (name.length < 2 || name.length > 120) {
    return json({ error: 'Enter your name' }, 400)
  }
  if (!emailRe.test(email) || email.length > 254) {
    return json({ error: 'Enter a valid email address' }, 400)
  }
  if (message.length < 10 || message.length > 2000) {
    return json({ error: 'Write at least a few words (10 to 2,000 characters)' }, 400)
  }

  const [{ count: recentEmailCount }, { count: recentIpCount }] = await Promise.all([
    supabaseAdmin
      .from('contact_messages')
      .select('id', { count: 'exact', head: true })
      .ilike('email', email)
      .gte('created_at', since),
    supabaseAdmin
      .from('contact_messages')
      .select('id', { count: 'exact', head: true })
      .eq('ip_hash', ipHash)
      .gte('created_at', since),
  ])

  if ((recentEmailCount ?? 0) >= 3 || (recentIpCount ?? 0) >= 5) {
    return json({ error: 'Too many messages sent recently. Please wait a few minutes or chat on WhatsApp.' }, 429)
  }

  const { error: insertError } = await supabaseAdmin.from('contact_messages').insert({
    name,
    email,
    message,
    ip_hash: ipHash,
  })
  if (insertError) {
    return json({ error: insertError.message || 'Could not save your message' }, 500)
  }

  let emailed = false
  const emailApiKey = Deno.env.get('EMAIL_API_KEY')?.trim()
  const emailFrom = Deno.env.get('EMAIL_FROM')?.trim()
  const adminEmail = Deno.env.get('ADMIN_NOTIFY_EMAIL')?.trim() || emailFrom

  if (emailApiKey && emailFrom && adminEmail) {
    try {
      await sendBrevoEmail({
        apiKey: emailApiKey,
        fromEmail: emailFrom,
        toEmail: adminEmail,
        replyToEmail: email,
        replyToName: name,
        subject: `New Wrapbloom enquiry from ${name}`,
        htmlContent: `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f8f4f2;font-family:system-ui,sans-serif;color:#2a0e31;">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e6dce1;padding:24px;">
      <p style="margin:0;font-size:12px;letter-spacing:0.18em;text-transform:uppercase;color:#7e1489;">WRAPBLOOM · CONTACT MESSAGE</p>
      <h1 style="margin:10px 0 12px;font-size:20px;font-weight:600;">New message from ${escapeHtml(name)}</h1>
      <p style="margin:0 0 8px;"><strong>Email:</strong> ${escapeHtml(email)}</p>
      <p style="margin:0 0 6px;"><strong>Message:</strong></p>
      <div style="padding:12px;background:#fbe3ee;border:1px solid #f7c6db;white-space:pre-line;">${escapeHtml(message)}</div>
    </div>
  </body>
</html>`,
      })
      emailed = true
    } catch (err) {
      console.error('Brevo contact alert error:', err instanceof Error ? err.message : err)
    }
  }

  const sheetUrl = Deno.env.get('GOOGLE_SHEET_WEBHOOK_URL')?.trim()
  const sheetSecret = Deno.env.get('GOOGLE_SHEET_SECRET')?.trim()
  if (sheetUrl) {
    try {
      await fetch(sheetUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'contact',
          secret: sheetSecret ?? '',
          name,
          email,
          message,
          createdAt: new Date().toISOString(),
        }),
        signal: AbortSignal.timeout(3500),
      })
    } catch (err) {
      console.error('Google Sheet contact sync error:', err instanceof Error ? err.message : err)
    }
  }

  return json({ ok: true, emailed })
})
