import { beforeEach, describe, expect, it, vi } from 'vitest'
import { mockClient, mockPostRequest } from './helpers'

const { state, send, limit } = vi.hoisted(() => ({
  state: { client: null as any },
  send: vi.fn(),
  limit: vi.fn(),
}))

vi.mock('resend', () => ({ Resend: class { emails = { send } } }))
vi.mock('@/lib/rate-limit', () => ({ limitBy: limit, getClientIp: () => '1.2.3.4' }))
vi.mock('@/lib/supabase', async (original) => ({
  ...(await original<typeof import('@/lib/supabase')>()),
  getServiceClient: () => state.client,
}))

import { POST } from '@/app/api/recesso/route'
import { POST as supportPOST } from '@/app/api/support/route'

const valid = { nome: 'Ada Rossi', account: 'Ada@Example.com', email: '' }
let db: ReturnType<typeof mockClient>
const saved = () => db.builders.messages?.__calls.insert.map((c: any[]) => c[0]) ?? []

beforeEach(() => {
  vi.stubEnv('RESEND_API_KEY', 're_finta')
  vi.stubEnv('EMAIL_FROM', 'Resumari <noreply@example.com>')
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.mocked(console.error).mockClear()
  send.mockReset().mockResolvedValue({ data: { id: 'x' }, error: null })
  limit.mockReset().mockResolvedValue({ success: true, remaining: 4 })
  db = mockClient({ messages: { error: null } })
  state.client = db.client
})

describe('recesso online', () => {
  it('registra la dichiarazione e manda ricevuta al cliente e avviso a noi', async () => {
    const response = await POST(mockPostRequest(valid))
    const data = await response.json()
    expect(response.status).toBe(200)
    expect(data.emailInviata).toBe(true)
    // La ricevuta deve avere contenuto, data e ora.
    expect(data.ricevuta).toMatch(/Ricevuta il: \d{1,2} \S+ \d{4}.*\d{2}:\d{2}:\d{2}/)
    expect(data.ricevuta).toContain('Ada Rossi')
    expect(data.ricevuta).toContain('ada@example.com')
    expect(saved()[0]).toMatchObject({ nome: 'Ada Rossi', email: 'ada@example.com', messaggio: data.ricevuta })
    expect(send).toHaveBeenCalledTimes(2)
    expect(send.mock.calls[0][0]).toMatchObject({ to: 'ada@example.com', text: data.ricevuta })
    expect(send.mock.calls[1][0].subject).toContain('RECESSO da gestire')
  })

  it('manda la ricevuta all\'indirizzo scelto, se diverso dall\'account', async () => {
    await POST(mockPostRequest({ ...valid, email: 'altra@example.com' }))
    expect(send.mock.calls[0][0].to).toBe('altra@example.com')
  })

  it('resta valido se l\'email non parte, e lo dice', async () => {
    send.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'domain not verified' } })
    const response = await POST(mockPostRequest(valid))
    expect(response.status).toBe(200)
    expect((await response.json()).emailInviata).toBe(false)
    expect(console.error).toHaveBeenCalledTimes(2)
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
    send.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'domain not verified' } })
    const response = await supportPOST(mockPostRequest({ messaggio: 'Ciao', email: 'ada@example.com' }))
    expect(response.status).toBe(200)
    expect(console.error).toHaveBeenCalledOnce()
  })
})
