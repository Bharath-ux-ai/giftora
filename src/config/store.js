import { isSupabaseConfigured } from '../lib/supabase.js'

/**
 * Store settings. In Phase 7 the delivery, COD and contact values move to the
 * database so they can be edited from the admin dashboard.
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
  // A first check only: the server will make the final decision in Phase 4.
  pinPrefixes: ['60', '61', '62', '63', '64'],

  // Leave as null until confirmed. Pages say so instead of showing invented details.
  contact: { email: null, phone: null, whatsapp: null, address: null, hours: null },
  legal: { businessName: null, gstin: null },
  social: { instagram: null, facebook: null },

  // Turn each on only when its backend phase is finished.
  features: {
    accounts: isSupabaseConfigured, // Phase 3
    checkout: false, // Phases 4 and 5
  },
}
