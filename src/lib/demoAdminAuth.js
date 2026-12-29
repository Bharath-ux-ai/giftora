import { readDemo, writeDemo } from '../services/demoStore.js'

const SESSION_KEY = 'gift-store:demo-admin-session'
export const DEMO_ADMIN_EVENT = 'wrapbloom:demo-admin-auth'

function emitChange() {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(DEMO_ADMIN_EVENT))
}

function readSessionFlag() {
  try {
    return sessionStorage.getItem(SESSION_KEY) === '1'
  } catch {
    return false
  }
}

function writeSessionFlag(open) {
  try {
    if (open) sessionStorage.setItem(SESSION_KEY, '1')
    else sessionStorage.removeItem(SESSION_KEY)
  } catch {
    /* ignore storage failures */
  }
}

export async function hashPasswordWithSalt(password, salt) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`${salt}:${password}`)
    const buf = await crypto.subtle.digest('SHA-256', data)
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
  }
  throw new Error('Secure hashing is not available in this browser context')
}

export function getDemoAdmin() {
  const auth = readDemo().adminAuth
  return auth?.email && auth?.passwordHash && auth?.salt ? auth : null
}

export function isDemoAdminUnlocked() {
  const auth = getDemoAdmin()
  return Boolean(auth) && readSessionFlag()
}

export async function setDemoAdminCredentials({ email, password }) {
  const cleanEmail = email.trim().toLowerCase()
  const salt = crypto.randomUUID()
  const passwordHash = await hashPasswordWithSalt(password, salt)
  writeDemo({
    adminAuth: { email: cleanEmail, salt, passwordHash, updatedAt: new Date().toISOString() },
  })
  writeSessionFlag(true)
  emitChange()
}

export async function updateDemoAdminEmail(email) {
  const current = getDemoAdmin()
  if (!current) throw new Error('Set an admin email and password first')
  writeDemo({
    adminAuth: { ...current, email: email.trim().toLowerCase(), updatedAt: new Date().toISOString() },
  })
  emitChange()
}

export async function updateDemoAdminPassword(password) {
  const current = getDemoAdmin()
  if (!current) throw new Error('Set an admin email and password first')
  const salt = crypto.randomUUID()
  const passwordHash = await hashPasswordWithSalt(password, salt)
  writeDemo({
    adminAuth: { ...current, salt, passwordHash, updatedAt: new Date().toISOString() },
  })
  writeSessionFlag(true)
  emitChange()
}

export async function verifyDemoAdminLogin({ email, password }) {
  const current = getDemoAdmin()
  if (!current) throw new Error('No demo admin credentials are set yet')
  const cleanEmail = email.trim().toLowerCase()
  const candidate = await hashPasswordWithSalt(password, current.salt)
  if (cleanEmail !== current.email || candidate !== current.passwordHash) {
    throw new Error('Invalid admin email or password')
  }
  writeSessionFlag(true)
  emitChange()
}

export function lockDemoAdminSession() {
  writeSessionFlag(false)
  emitChange()
}

export function clearDemoAdminCredentials() {
  writeDemo({ adminAuth: null })
  writeSessionFlag(false)
  emitChange()
}
