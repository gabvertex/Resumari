import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { featureDetails } from '@/lib/features-detail'
import LogoStory from '../LogoStory'

// Il 3D parte solo nel browser: testi e link devono esserci già nell'HTML del server.
describe('Come funziona e Funzionalità', () => {
  const html = renderToStaticMarkup(createElement(LogoStory))

  it('contiene i tre passi, le ancore del menu e l’immagine di riserva', () => {
    for (const text of ['Incolla il link', 'Resumari trascrive', 'Hai i punti chiave', 'id="steps"', 'id="features"', 'resumari.png']) {
      expect(html).toContain(text)
    }
  })

  it('ogni funzionalità porta alla sua pagina di dettaglio', () => {
    const links = [...html.matchAll(/href="\/features\/([^"]+)".*?<span class="sr-only"> su ([^<]+)</g)].map((m) => [m[2], m[1]])
    expect(links).toEqual([
      ['Video YouTube', 'video-summary'],
      ['File e foto', 'file-synthesis'],
      ['Agente AI', 'ai-agent'],
      ['Riassunti su misura', 'advanced-customization'],
      ['Altre lingue', 'multilingual-analysis'],
      ['Esportazione', 'smart-export'],
    ])
    expect(links).toHaveLength(featureDetails.length)
  })
})
