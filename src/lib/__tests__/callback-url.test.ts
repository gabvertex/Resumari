import { afterEach, describe, it, expect, vi } from 'vitest'
import { afterLoginUrl, safeCallbackUrl } from '@/lib/callback-url'

describe('safeCallbackUrl', () => {
  it('accetta i percorsi interni con i loro parametri', () => {
    expect(safeCallbackUrl('/api/mcp/oauth/authorize?state=x')).toBe('/api/mcp/oauth/authorize?state=x')
  })

  it('rifiuta tutto ciò che porta fuori dal sito', () => {
    for (const raw of [null, '', 'https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example', 'javascript:alert(1)']) {
      expect(safeCallbackUrl(raw)).toBeUndefined()
    }
  })
})

describe('afterLoginUrl', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each([
    ['resumari_pending_video', '/videos'],
    ['resumari_pending_channel', '/videos'],
    ['altro', '/'],
  ])('con %s in memoria porta a %s', (key, url) => {
    vi.stubGlobal('localStorage', { getItem: (k: string) => (k === key ? '{}' : null) })
    expect(afterLoginUrl()).toBe(url)
  })
})
