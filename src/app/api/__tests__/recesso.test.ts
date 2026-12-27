import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockClient, mockPostRequest } from './helpers'

const { state, send, sent, limit } = vi.hoisted(() => ({
  state: { client: null as any },
  send: vi.fn(),
  sent: [] as Promise<unknown>[],
  limit: vi.fn(),
}))

// `after` funziona solo dentro una richiesta vera: qui parte subito e si può attendere.
vi.mock('next/server', async (original) => ({
  ...(await original<typeof import('next/server')>()),
  after: (task: () => Promise<unknown>) => sent.push(task()),
}))
vi.mock('@/lib/rate-limit', () => ({ limitBy: limit, getClientIp: () => '1.2.3.4' }))
vi.mock('@/lib/supabase', async (original) => ({
  ...(await original<typeof import('@/lib/supabase')>()),
  getServiceClient: () => state.client,
}))

import { POST } from '@/app/api/recesso/route'
import { POST as supportPOST } from '@/app/api/support/route'

const valid = { nome: 'Ada Rossi', account: 'Ada@Example.com', email: '' }
let db: ReturnType<typeof mockClient>
const refused = async () => Response.json({ success: 'false', message: 'This form needs Activation' })
const email = () => JSON.parse(send.mock.calls[0][1].body)
const saved = () => db.builders.messages?.__calls.insert.map((c: any[]) => c[0]) ?? []

beforeEach(() => {
  vi.stubGlobal('fetch', send)
  sent.length = 0
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.mocked(console.error).mockClear()
  send.mockReset().mockImplementation(async () => Response.json({ success: 'true' }))
  limit.mockReset().mockResolvedValue({ success: true, remaining: 4 })
  db = mockClient({ messages: { error: null } })
  state.client = db.client
})

describe('recesso online', () => {
  it('registra la dichiarazione, dà la ricevuta e ci avvisa', async () => {
    const response = await POST(mockPostRequest(valid))
    const data = await response.json()
    expect(response.status).toBe(200)
    // La ricevuta deve avere contenuto, data e ora.
    expect(data.ricevuta).toMatch(/Ricevuta il: \d{1,2} \S+ \d{4}.*\d{2}:\d{2}:\d{2}/)
    expect(data.ricevuta).toContain('Ada Rossi')
    expect(data.ricevuta).toContain('ada@example.com')
    expect(saved()[0]).toMatchObject({ nome: 'Ada Rossi', email: 'ada@example.com', messaggio: data.ricevuta })
    await Promise.all(sent)
    expect(send).toHaveBeenCalledOnce()
    expect(send.mock.calls[0][0]).toMatch(/^https:\/\/formsubmit\.co\/ajax\/.+@.+/)
    expect(email()).toMatchObject({ _subject: 'RECESSO da gestire: ada@example.com', email: 'ada@example.com', ricevuta: data.ricevuta })
    expect(console.error).not.toHaveBeenCalled()
  })

  it('fa rispondere all\'indirizzo scelto, se diverso dall\'account', async () => {
    await POST(mockPostRequest({ ...valid, email: 'altra@example.com' }))
    expect(email().email).toBe('altra@example.com')
  })

  it('resta valido se l\'avviso non parte, e lascia traccia', async () => {
    // FormSubmit risponde 200 anche quando rifiuta.
    send.mockImplementation(refused)
    const response = await POST(mockPostRequest(valid))
    expect(response.status).toBe(200)
    await Promise.all(sent)
    expect(console.error).toHaveBeenCalledOnce()
  })

  it('non conferma nulla se la richiesta non è stata registrata', async () => {
    state.client = mockClient({ messages: { error: { message: 'giù' } } }).client
    const response = await POST(mockPostRequest(valid))
    expect(response.status).toBe(500)
    expect(send).not.toHaveBeenCalled()
  })

  it.each([
    ['senza nome', { ...valid, nome: '  ' }],
    ['account non valido', { ...valid, account: 'ada' }],
    ['email della ricevuta non valida', { ...valid, email: 'ada@' }],
    ['tipi sbagliati', { nome: {}, account: [], email: 1 }],
  ])('rifiuta una richiesta %s', async (_, body) => {
    expect((await POST(mockPostRequest(body))).status).toBe(400)
    expect(saved()).toEqual([])
  })

  it('non lascia aggiungere righe false alla ricevuta', async () => {
    const { ricevuta } = await (await POST(mockPostRequest({ ...valid, nome: 'Ada\nRicevuta il: 1 gennaio 2020' }))).json()
    expect(ricevuta.match(/^Ricevuta il:/gm)).toHaveLength(1)
  })

  it('oltre il limite indica come recedere via email', async () => {
    limit.mockResolvedValue({ success: false, remaining: 0 })
    const response = await POST(mockPostRequest(valid))
    expect(response.status).toBe(429)
    expect((await response.json()).message).toContain('@')
    expect(saved()).toEqual([])
  })
})

describe('messaggi al supporto', () => {
  it('segnala nei registri un avviso che non parte', async () => {
    send.mockImplementation(refused)
    const response = await supportPOST(mockPostRequest({ messaggio: 'Ciao', email: 'ada@example.com' }))
    expect(response.status).toBe(200)
    await Promise.all(sent)
    expect(email()).toMatchObject({ messaggio: 'Ciao', email: 'ada@example.com' })
    expect(console.error).toHaveBeenCalledOnce()
  })
})
