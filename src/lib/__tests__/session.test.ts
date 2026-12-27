import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { clearSession, refreshUser } from '../session'

vi.mock('next-auth/react', () => ({ signOut: vi.fn(async () => {}) }))
vi.mock('../auth-sync', () => ({
  syncAuthToExtension: vi.fn(),
  syncLogoutToExtension: vi.fn(),
  notifyAuthStateChange: vi.fn(),
  notifyAuthStateLogout: vi.fn(),
}))

let store: Record<string, string>

beforeEach(() => {
  store = { token: 't', user: '{"credits":10,"plan":"free"}', resumari_chats: '[1]', resumari_chat_messages: '{}', theme: 'dark' }
  vi.stubGlobal('window', {})
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store[k] ?? null,
    setItem: (k: string, v: string) => { store[k] = v },
    removeItem: (k: string) => { delete store[k] },
  })
})
afterEach(() => vi.unstubAllGlobals())

describe('clearSession', () => {
  it("toglie anche le chat, così non le vede chi accede dopo", () => {
    clearSession()
    expect(store).toEqual({ theme: 'dark' })
  })
})

describe('refreshUser', () => {
  it('salva crediti e piano aggiornati dal server', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ credits: 1000, plan: 'standard' })))
    expect(await refreshUser()).toEqual({ credits: 1000, plan: 'standard' })
    expect(JSON.parse(store.user)).toEqual({ credits: 1000, plan: 'standard' })
  })

  it('se il server non risponde lascia il profilo com’è', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 500 })))
    expect(await refreshUser()).toBeNull()
    expect(JSON.parse(store.user).credits).toBe(10)
  })
})
