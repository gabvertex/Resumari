import { beforeEach, expect, it, vi } from 'vitest'
import { notifySupport } from '../email'

const send = vi.fn()

beforeEach(() => {
  vi.stubGlobal('fetch', send)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.mocked(console.error).mockClear()
  send.mockReset()
})

it('manda oggetto e campi alla casella di supporto', async () => {
  send.mockResolvedValue(Response.json({ success: 'true' }))
  await notifySupport('Nuovo feedback', { email: 'ada@example.com', messaggio: 'Ciao' })
  const [url, options] = send.mock.calls[0]
  expect(url).toBe('https://formsubmit.co/ajax/gabriele.forestieri0912@gmail.com')
  expect(JSON.parse(options.body)).toMatchObject({ _subject: 'Nuovo feedback', email: 'ada@example.com', messaggio: 'Ciao' })
  expect(console.error).not.toHaveBeenCalled()
})

it.each([
  // FormSubmit risponde 200 anche quando rifiuta.
  ['rifiuta con 200', () => Promise.resolve(Response.json({ success: 'false', message: 'This form needs Activation' }))],
  ['risponde con una pagina di blocco', () => Promise.resolve(new Response('<html>', { status: 403 }))],
  ['non è raggiungibile', () => Promise.reject(new TypeError('Failed to fetch'))],
])('se FormSubmit %s lascia traccia senza interrompere la pagina', async (_, reply) => {
  send.mockImplementation(reply)
  await expect(notifySupport('x', {})).resolves.toBeUndefined()
  expect(console.error).toHaveBeenCalledOnce()
})
