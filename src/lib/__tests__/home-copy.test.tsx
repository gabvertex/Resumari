import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import Hero from '@/components/Hero'
import Pricing from '@/components/Pricing'
import TranscriptionSection from '@/components/Transcription'
import { CREDITS_PER_SUMMARY, FREE_VIDEOS, PLAN_LIMITS } from '@/lib/plans'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/components/ToastProvider', () => ({ useToast: () => vi.fn() }))

const text = (component: React.ComponentType) =>
  renderToStaticMarkup(createElement(component)).replace(/<[^>]+>/g, '')

/** La home prometteva "IA Unlimited" e "No Account Req." per una funzione che chiede login e crediti. */
describe('promesse della home', () => {
  it('il riquadro trascrizione dice che servono account e crediti', () => {
    const copy = text(TranscriptionSection)
    expect(copy).not.toMatch(/unlimited|no account/i)
    expect(copy).toContain(`account gratuito, con ${PLAN_LIMITS.free} crediti di prova`)
  })

  it('i prezzi spiegano quanto costa riassumere un video', () => {
    expect(text(Pricing)).toContain(`riassumere un video ne costa ${CREDITS_PER_SUMMARY}`)
    expect(FREE_VIDEOS * CREDITS_PER_SUMMARY).toBeLessThanOrEqual(PLAN_LIMITS.free)
  })

  it('la parte alta dice per chi è', () => {
    expect(text(Hero)).toContain('Per chi studia dai video')
  })
})
