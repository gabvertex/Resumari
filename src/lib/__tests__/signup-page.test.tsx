import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AuthPage from '@/app/login/page'

let query = ''
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(query),
}))
vi.mock('@/components/LanguageContext', () => ({ useLanguage: () => ({ locale: 'it' }) }))

describe('/login', () => {
  beforeEach(() => { query = '' })

  it('apre la registrazione quando arriva da /signup', () => {
    query = 'mode=signup'
    expect(renderToStaticMarkup(createElement(AuthPage))).toContain('Crea il tuo account.')
  })

  it('altrimenti apre l\'accesso', () => {
    expect(renderToStaticMarkup(createElement(AuthPage))).toContain('Bentornato.')
  })
})
