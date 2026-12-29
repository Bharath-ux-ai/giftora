/**
 * Daily keep-alive ping executed by Vercel Cron (04:00 UTC) so the free Supabase database
 * never hits the 7-day inactivity auto-pause threshold.
 */
export default async function handler(req, res) {
  const url = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').trim().replace(/\/$/, '')
  const key = (process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '').trim()

  if (!url || !key) {
    return res.status(200).json({ ok: true, supabase: 'unconfigured' })
  }

  try {
    const response = await fetch(`${url}/rest/v1/categories?select=id&limit=1`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(5000),
    })
    return res.status(200).json({ ok: response.ok, status: response.status, pingedAt: new Date().toISOString() })
  } catch (err) {
    return res.status(200).json({ ok: false, error: err instanceof Error ? err.message : 'Ping failed' })
  }
}
