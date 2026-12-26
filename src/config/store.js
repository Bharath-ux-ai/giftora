import { isSupabaseConfigured } from '../lib/supabase.js'

/**
 * Store settings. Admin → Settings overrides contact and delivery details in Supabase.
 */
export const store = {
  currency: 'INR',
  locale: 'en-IN',
  pageSize: 12,
  lowStockAt: 5,
  maxPerLine: 10,
  noteMaxLength: 220,

  deliveryStates: ['Tamil Nadu'],
  // First two digits of PIN codes in the Tamil Nadu postal circle.
  // The server verifies the full delivery and COD rules at checkout.
  pinPrefixes: ['60', '61', '62', '63', '64'],

  contact: {
    email: null,
    phone: '9345364017',
    whatsapp: '9345364017',
    address: 'Coimbatore, Tamil Nadu',
    hours: 'Mon–Sat, 10:00 AM – 7:00 PM IST',
  },
  legal: { businessName: null, gstin: null },
  social: { instagram: null, facebook: null },

  features: {
    accounts: isSupabaseConfigured,
    checkout: isSupabaseConfigured,
    onlinePayments: false, // Razorpay online checkout coming soon
  },
}
