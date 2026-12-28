import { NextResponse, type NextRequest } from 'next/server'
import { CONNECT_COOKIE, exchangeCode, revokeKey, saveConnection, verifyConnect } from '@/lib/agentcloud'
import { issuerFromRequest } from '@/lib/mcp-oauth'

/** Ritorno da AgentCloud: rimanda alle Impostazioni con l'esito in `?agentcloud=`. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams
  const finish = (result: string) => {
    const response = NextResponse.redirect(`${issuerFromRequest(request)}/settings?agentcloud=${result}#agentcloud`)
    response.cookies.set(CONNECT_COOKIE, '', { path: '/api/agentcloud', maxAge: 0 })
    return response
  }

  if (params.get('error')) return finish('denied')

  const verifier = request.cookies.get(CONNECT_COOKIE)?.value
  const userId = verifyConnect(params.get('state'), verifier)
  if (!userId) return finish('expired')

  const code = params.get('code')
  const account = code ? await exchangeCode(code, verifier!) : null
  if (!account) return finish('error')

  if (await saveConnection(userId, account.key, account.email)) return finish('connected')
  // Una chiave che non possiamo salvare non deve restare attiva.
  await revokeKey(account.key)
  return finish('error')
}
