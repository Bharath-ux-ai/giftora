import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearDemoAdminCredentials,
  getDemoAdmin,
  isDemoAdminUnlocked,
  lockDemoAdminSession,
  setDemoAdminCredentials,
  updateDemoAdminEmail,
  updateDemoAdminPassword,
  verifyDemoAdminLogin,
} from '../src/lib/demoAdminAuth.js'

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    clear: () => map.clear(),
  }
}

describe('demoAdminAuth', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage()
    globalThis.sessionStorage = createMemoryStorage()
  })

  it('requires login immediately and supports setting, updating, and resetting credentials', async () => {
    expect(getDemoAdmin()).toBeNull()
    expect(isDemoAdminUnlocked()).toBe(false)

    await setDemoAdminCredentials({ email: 'Owner@Giftora.in', password: 'initial-password-123' })
    const saved = getDemoAdmin()
    expect(saved.email).toBe('owner@giftora.in')
    expect(saved.passwordHash).not.toContain('initial-password-123')
    expect(isDemoAdminUnlocked()).toBe(true)

    lockDemoAdminSession()
    expect(isDemoAdminUnlocked()).toBe(false)

    await expect(verifyDemoAdminLogin({ email: 'owner@giftora.in', password: 'wrong-password' })).rejects.toThrow(/Invalid/)
    await verifyDemoAdminLogin({ email: 'owner@giftora.in', password: 'initial-password-123' })
    expect(isDemoAdminUnlocked()).toBe(true)

    await updateDemoAdminEmail('Admin@Giftora.in')
    lockDemoAdminSession()
    await verifyDemoAdminLogin({ email: 'admin@giftora.in', password: 'initial-password-123' })

    await updateDemoAdminPassword('updated-password-456')
    lockDemoAdminSession()
    await expect(verifyDemoAdminLogin({ email: 'admin@giftora.in', password: 'initial-password-123' })).rejects.toThrow(/Invalid/)
    await verifyDemoAdminLogin({ email: 'admin@giftora.in', password: 'updated-password-456' })

    clearDemoAdminCredentials()
    expect(getDemoAdmin()).toBeNull()
    expect(isDemoAdminUnlocked()).toBe(false)
  })
})
