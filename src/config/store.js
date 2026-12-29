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

  deliveryStates: ['Karnataka', 'Tamil Nadu'],
  // First two digits of PIN codes across Karnataka (56-59) and Tamil Nadu (60-64).
  pinPrefixes: ['56', '57', '58', '59', '60', '61', '62', '63', '64'],

  contact: {
    email: null,
    phone: '9345364017',
    whatsapp: '9345364017',
    address: 'Aishwarya Nilaya, Gandhi Nagar Housing Board,\nKHB Colony, LIG 282, Near Water Boost Moak Road,\nBellari - 583101, Karnataka',
    hours: 'Mon–Sat, 10:00 AM – 7:00 PM IST',
  },
  legal: { businessName: 'Wrapbloom', gstin: null },
  social: { instagram: null, facebook: null },

  features: {
    accounts: isSupabaseConfigured,
    checkout: isSupabaseConfigured,
    onlinePayments: false, // Razorpay online checkout coming soon
  },
}
