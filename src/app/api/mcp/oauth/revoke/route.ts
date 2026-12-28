import { NextResponse } from 'next/server'
import { deleteGrant } from '@/lib/agentcloud-grants'
import { grantOfToken } from '@/lib/mcp-oauth'

/**
 * Revoca (RFC 7009): AgentCloud la chiama quando l'utente scollega Resumari.
 * Un token sconosciuto risponde comunque 200, come chiede lo standard.
 */
export async function POST(request: Request) {
  const token = new URLSearchParams(await request.text()).get('token')
  const grant = token ? grantOfToken(token) : null
  if (grant && !(await deleteGrant(grant.userId, grant.gid))) {
    return NextResponse.json({ error: 'temporarily_unavailable' }, { status: 503 })
  }
  return new NextResponse(null, { status: 200 })
}
