import { isSupabaseConfigured, supabase } from '../lib/supabase.js'

async function extractError(error) {
  const ctx = error?.context
  if (ctx && typeof ctx.json === 'function') {
    const body = await ctx.json().catch(() => null)
    if (body?.error) return body.error
  }
  if (/Failed to send a request/i.test(error?.message ?? '')) {
    return 'Messaging service is being updated. Please chat with us on WhatsApp for quick support.'
  }
  return error?.message || 'Could not submit right now'
}

export async function submitContactMessage({ name, email, message, website = '' }) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Messaging is unavailable right now. Please chat with us on WhatsApp.')
  }
  const { data, error } = await supabase.functions.invoke('contact-submit', {
    body: { type: 'contact', name, email, message, website },
  })
  if (error) throw new Error(await extractError(error))
  if (data?.error) throw new Error(data.error)
  return data
}

export async function subscribeNewsletter({ email, website = '' }) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Newsletter sign-up is unavailable right now.')
  }
  const { data, error } = await supabase.functions.invoke('contact-submit', {
    body: { type: 'newsletter', email, website },
  })
  if (error) throw new Error(await extractError(error))
  if (data?.error) throw new Error(data.error)
  return data
}
