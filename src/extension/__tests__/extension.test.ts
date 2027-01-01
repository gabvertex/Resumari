import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { groupTranscript } from '@/lib/timestamps'
import { buildExtension } from '../../../scripts/build-extension.mjs'
import { cleanTabTitle } from '../youtube-tab'

const folder = path.resolve(__dirname, '../../../extension')
const read = (name: string) => readFileSync(path.join(folder, name), 'utf8').replaceAll('\r\n', '\n')

describe('cartella extension/', () => {
  it('contiene il pannello generato dai sorgenti attuali (altrimenti: npm run build:extension)', async () => {
    for (const [name, text] of Object.entries(await buildExtension())) {
      expect(read(name) === text.replaceAll('\r\n', '\n'), `${name} non aggiornato`).toBe(true)
    }
  }, 30_000)

  it('contiene tutti i file indicati nel manifest e nel pannello', () => {
    const manifest = JSON.parse(read('manifest.json'))
    const files: string[] = [
      manifest.background.service_worker,
      manifest.side_panel.default_path,
      ...Object.values<string>(manifest.icons),
      ...manifest.content_scripts.flatMap((s: { js: string[]; css: string[] }) => [...s.js, ...s.css]),
      ...manifest.web_accessible_resources.flatMap((r: { resources: string[] }) => r.resources),
      ...[...read('content.js').matchAll(/getURL\('([^']+)'\)/g)].map((m) => m[1]),
      ...[...read('panel.html').matchAll(/(?:src|href)="([^"]+)"/g)].map((m) => m[1]),
      ...[...read('panel.css').matchAll(/url\(["']?(fonts\/[^"')]+)/g)].map((m) => m[1]),
    ]
    expect(files.length).toBeGreaterThan(6)
    expect(files.filter((file) => !existsSync(path.join(folder, file)))).toEqual([])
  })
})

describe('bottoni sulle miniature', () => {
  it('il pannello playlist usa il bottone ridotto, definito nel CSS', () => {
    expect(read('content.js')).toContain("closest('ytd-playlist-panel-video-renderer')")
    expect(read('content.js')).toContain("classList.add('resumari-thumb-sm')")
    expect(read('styles.css')).toMatch(
      /\.resumari-btn\.resumari-thumb\.resumari-thumb-sm\s*\{[^}]*width:\s*24px;[^}]*height:\s*24px;/,
    )
  })
})

describe('cleanTabTitle', () => {
  it('toglie il numero di notifiche e il nome del sito', () => {
    expect(cleanTabTitle('(3) Come funziona - YouTube')).toBe('Come funziona')
    expect(cleanTabTitle('(99+) Come funziona - YouTube')).toBe('Come funziona')
  })

  it('non tocca parentesi e trattini che fanno parte del titolo', () => {
    expect(cleanTabTitle('(Live) Napoli - Milano - YouTube')).toBe('(Live) Napoli - Milano')
    expect(cleanTabTitle()).toBe('')
  })
})

describe('groupTranscript', () => {
  it('unisce le righe dello stesso intervallo e salta quelli vuoti', () => {
    const lines = [
      { time: 0, text: 'uno' },
      { time: 9.9, text: 'due' },
      { time: 10, text: 'tre' },
      { time: 45, text: 'quattro' },
    ]
    expect(groupTranscript(lines, 10)).toEqual([
      { time: 0, text: 'uno due' },
      { time: 10, text: 'tre' },
      { time: 40, text: 'quattro' },
    ])
  })
})
