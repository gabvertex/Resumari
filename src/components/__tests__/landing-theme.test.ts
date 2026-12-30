import { createElement, type ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { Providers } from '../Providers'

const nav = vi.hoisted(() => ({ pathname: '/' }))
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }))
vi.mock('next-auth/react', () => ({ SessionProvider: ({ children }: { children: ReactNode }) => children }))
vi.mock('next-themes', () => ({
  ThemeProvider: ({ forcedTheme }: { forcedTheme?: string }) => `tema:${forcedTheme ?? 'scelto'}`,
}))

describe('tema fisso delle pagine', () => {
  const themeAt = (pathname: string) => {
    nav.pathname = pathname
    return renderToStaticMarkup(createElement(Providers, null, ''))
  }

  it('la landing è sempre chiara, la documentazione sempre scura, le altre pagine seguono la scelta dell’utente', () => {
    expect(themeAt('/')).toBe('tema:light')
    expect(themeAt('/docs')).toBe('tema:dark')
    expect(themeAt('/chat')).toBe('tema:scelto')
    expect(themeAt('/features')).toBe('tema:scelto')
  })
})
