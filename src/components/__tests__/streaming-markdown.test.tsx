import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StreamingMarkdown } from '../chat/StreamingMarkdown'

describe('StreamingMarkdown', () => {
  it('durante lo streaming anima le parole e mostra il cursore', () => {
    const html = renderToStaticMarkup(
      createElement(StreamingMarkdown, { text: 'Ciao mondo', animateWords: true, streaming: true }),
    )
    expect(html).toContain('resumari-word resumari-word-in')
    expect(html).toContain('resumari-caret')
    expect(html.match(/resumari-word(?!-)/g)?.length).toBe(2)
  })

  it('a risposta conclusa tiene gli span ma senza animazione né cursore', () => {
    const html = renderToStaticMarkup(createElement(StreamingMarkdown, { text: 'Ciao mondo' }))
    expect(html).toContain('resumari-word')
    expect(html).not.toContain('resumari-word-in')
    expect(html).not.toContain('resumari-caret')
  })

  it('non spezza il codice in parole animate', () => {
    const html = renderToStaticMarkup(
      createElement(StreamingMarkdown, { text: '`const x = 1`', animateWords: true }),
    )
    expect(html).not.toContain('resumari-word')
  })
})
