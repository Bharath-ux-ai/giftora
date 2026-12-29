import { store } from '../config/store.js'

export const normalizeMobile = (v) => v.replace(/[\s-]/g, '').replace(/^\+91/, '')

export const rules = {
  name: (v) => (v.trim().length < 2 ? 'Enter the full name' : ''),
  mobile: (v) => (/^[6-9]\d{9}$/.test(normalizeMobile(v)) ? '' : 'Enter a 10-digit Indian mobile number'),
  optionalMobile: (v) => (!v.trim() || /^[6-9]\d{9}$/.test(normalizeMobile(v)) ? '' : 'Enter a 10-digit Indian mobile number'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Enter an email address, like name@example.com'),
  password: (v) => (v.length >= 10 ? '' : 'Use at least 10 characters'),
  requiredPassword: (v) => (v.length > 0 ? '' : 'Enter your password'),
  address: (v) => (v.trim().length < 8 ? 'Enter the house number, street and area' : ''),
  city: (v) => (v.trim().length < 2 ? 'Enter the city or town' : ''),
  label: (v) => (v.trim().length < 2 ? 'Enter a label like Home or Office' : ''),
  state: (v) => (store.deliveryStates.includes(v) ? '' : 'Choose a state we deliver to'),
  pin: (v) => {
    if (!/^[1-9]\d{5}$/.test(v.trim())) return 'Enter a 6-digit PIN code'
    return store.pinPrefixes.includes(v.trim().slice(0, 2)) ? '' : 'This PIN code is outside Karnataka & Tamil Nadu, where we deliver'
  },
  message: (v) => (v.trim().length < 10 ? 'Tell us a little more, at least 10 characters' : ''),
  orderNumber: (v) => (v.trim().length < 4 ? 'Enter the order number from your confirmation' : ''),
}

/** validate({ email: 'email', recipient: 'name' }, values) → { field: message } for failures only */
export function validate(schema, values) {
  return Object.fromEntries(
    Object.entries(schema)
      .map(([field, rule]) => [field, rules[rule](values[field] ?? '')])
      .filter(([, message]) => message),
  )
}
