import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/auth'
import { CONNECT_COOKIE, CONNECT_TTL_SECONDS, createConnect } from '@/lib/agentcloud'

/** Avvia il collegamento: restituisce la pagina di consenso di AgentCloud. */
export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request)
  if (!user) return NextResponse.json({ message: 'Non autorizzato' }, { status: 401 })

  const { url, verifier } = createConnect(user.id)
  const response = NextResponse.json({ url })
  response.cookies.set(CONNECT_COOKIE, verifier, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    // `lax`: il cookie viaggia nel ritorno da AgentCloud, che è una navigazione GET.
    sameSite: 'lax',
    path: '/api/agentcloud',
    maxAge: CONNECT_TTL_SECONDS,
  })
  return response
}
