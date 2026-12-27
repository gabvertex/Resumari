import { describe, expect, it } from 'vitest'
import { enterKeyAction, videoToRequest } from '../chat-input'

const enter = { key: 'Enter', shiftKey: false, isComposing: false }

describe('enterKeyAction', () => {
  it('invia con Invio quando la chat è libera', () => {
    expect(enterKeyAction(enter, false)).toBe('send')
  })

  it("non invia e non interrompe mentre l'AI risponde o il video si carica", () => {
    expect(enterKeyAction(enter, true)).toBe('wait')
  })

  it('lascia al campo Shift+Invio, la composizione e gli altri tasti', () => {
    expect(enterKeyAction({ ...enter, shiftKey: true }, false)).toBe('default')
    expect(enterKeyAction({ ...enter, isComposing: true }, false)).toBe('default')
    expect(enterKeyAction({ ...enter, key: 'a' }, true)).toBe('default')
  })
})

describe('videoToRequest', () => {
  const url = 'https://www.youtube.com/watch?v=arj7oStGLkU'

  it('chiede una volta sola lo stesso video, anche se il link si allunga', () => {
    expect(videoToRequest(url, null)).toBe('arj7oStGLkU')
    expect(videoToRequest(url, 'arj7oStGLkU')).toBeUndefined()
    expect(videoToRequest(`${url}&t=30s`, 'arj7oStGLkU')).toBeUndefined()
  })

  it('chiede un video diverso e ignora canali e testo', () => {
    expect(videoToRequest('https://youtu.be/dQw4w9WgXcQ', 'arj7oStGLkU')).toBe('dQw4w9WgXcQ')
    expect(videoToRequest('https://m.youtube.com/watch?app=desktop&v=dQw4w9WgXcQ', null)).toBe('dQw4w9WgXcQ')
    expect(videoToRequest('https://youtube.com/@TED', 'arj7oStGLkU')).toBeNull()
    expect(videoToRequest('ciao', null)).toBeNull()
  })
})
