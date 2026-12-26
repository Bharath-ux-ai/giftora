import { store } from '../config/store.js'
import { supabase } from '../lib/supabase.js'
import { readDemo } from './demoStore.js'

/** Contact details set in the admin portal win over the ones in config/store.js. */
export async function getContact() {
  let saved = readDemo().contact
  if (supabase) {
    const { data, error } = await supabase.from('delivery_settings').select('contact_email, contact_phone, contact_whatsapp, business_address, business_hours').eq('id', 1).maybeSingle()
    if (error) throw new Error(error.message)
    saved = data && { email: data.contact_email, phone: data.contact_phone, whatsapp: data.contact_whatsapp, address: data.business_address, hours: data.business_hours }
  }
  return Object.fromEntries(Object.entries(store.contact).map(([key, value]) => [key, saved?.[key] || value]))
}
