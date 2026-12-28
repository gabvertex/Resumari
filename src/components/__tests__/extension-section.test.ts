import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AddToChromeButton from '../AddToChromeButton'
import ExtensionSection from '../ExtensionSection'

const store = vi.hoisted(() => ({ EXTENSION_URL: null as string | null }))
vi.mock('@/lib/extension', () => ({
  get EXTENSION_URL() {
    return store.EXTENSION_URL
  },
}))

const button = (placeholder?: boolean) => renderToStaticMarkup(createElement(AddToChromeButton, { placeholder }))

describe('estensione Chrome sul sito', () => {
  beforeEach(() => {
    store.EXTENSION_URL = null
  })

  it('prima della pubblicazione il bottone non si vede, e nella sezione è spento', () => {
    expect(button()).toBe('')
    const section = renderToStaticMarkup(createElement(ExtensionSection))
    expect(section).toContain('disabled=""')
    expect(section).toContain('Prossimamente su Chrome')
    expect(section).not.toContain('Aggiungi a Chrome')
  })

  it('con l’indirizzo dello store tutti i bottoni portano lì', () => {
    store.EXTENSION_URL = 'https://chromewebstore.google.com/detail/resumari/prova'
    expect(button()).toContain(`href="${store.EXTENSION_URL}"`)
    const section = renderToStaticMarkup(createElement(ExtensionSection))
    expect(section).toContain(`href="${store.EXTENSION_URL}"`)
    expect(section).not.toMatch(/Prossimamente|Presto/)
  })
})
