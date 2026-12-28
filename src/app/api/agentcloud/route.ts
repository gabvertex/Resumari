import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/auth'
import { deleteConnection, getConnection, revokeKey } from '@/lib/agentcloud'
import { deleteGrant, hasGrant } from '@/lib/agentcloud-grants'

/** Stato dei due versi del collegamento con AgentCloud. */
export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request)
  if (!user) return NextResponse.json({ message: 'Non autorizzato' }, { status: 401 })
  const [connection, granted] = await Promise.all([getConnection(user.id), hasGrant(user.id)])
  return NextResponse.json({ connected: Boolean(connection), email: connection?.email ?? null, granted })
}

/** `?direction=agents` scollega gli agenti, `?direction=access` toglie ad AgentCloud l'uso di Resumari. */
export async function DELETE(request: Request) {
  const user = await getAuthenticatedUser(request)
  if (!user) return NextResponse.json({ message: 'Non autorizzato' }, { status: 401 })

  const direction = new URL(request.url).searchParams.get('direction')
  if (direction !== 'agents' && direction !== 'access') {
    return NextResponse.json({ message: 'Richiesta non valida' }, { status: 400 })
  }

  let revoked = true
  let deleted: boolean
  if (direction === 'access') {
    deleted = await deleteGrant(user.id)
  } else {
    const connection = await getConnection(user.id)
    if (connection) revoked = await revokeKey(connection.key)
    deleted = await deleteConnection(user.id)
  }
  if (!deleted) return NextResponse.json({ message: 'Non è stato possibile scollegare. Riprova.' }, { status: 500 })
  // `revoked: false`: la chiave è sparita da qui ma AgentCloud non ha confermato.
  return NextResponse.json({ success: true, revoked })
}
