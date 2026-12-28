import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { featureDetails } from '@/lib/features-detail'
import LogoStory from '../LogoStory'
import { pathAt, type Span } from '../logo3d/path'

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

  it('solo la funzionalità aperta ha la barra, ferma finché non la si guarda', () => {
    const bars = [...html.matchAll(/animation-duration:([\d.]+)s;animation-play-state:(\w+)/g)]
    expect(bars).toHaveLength(1)
    // 15 parole: 3 secondi per la scena più 0,3 a parola.
    expect(Number(bars[0][1])).toBeCloseTo(7.5)
    expect(bars[0][2]).toBe('paused')
  })
})

describe('pathAt: dove si trova il logo tra i testi', () => {
  // Tre testi alti 100, separati da 800 pixel vuoti.
  const at = (scroll: number) => pathAt([0, 900, 1800].map((top): Span => [top - scroll, top + 100 - scroll]), 450)

  it('sta fermo accanto a ogni testo e non esce dagli estremi', () => {
    expect([-2000, -400, 500, 1400, 9000].map(at)).toEqual([0, 0, 1, 2, 2])
  })

  it('è a metà strada quando a metà schermo passa il centro del vuoto', () => {
    expect(at(50)).toBeCloseTo(0.5)
    expect(at(950)).toBeCloseTo(1.5)
  })

  it('scendendo non torna mai indietro', () => {
    const path = Array.from({ length: 200 }, (_, i) => at(-500 + i * 12))
    expect(path).toEqual([...path].sort((a, b) => a - b))
  })
})
