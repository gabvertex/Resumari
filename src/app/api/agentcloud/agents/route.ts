import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/auth'
import {
  deleteConnection,
  getConnection,
  listAgents,
  runAgent,
  MAX_INSTRUCTION_CHARS,
  MAX_TEXT_CHARS,
  type AgentCloudResult,
} from '@/lib/agentcloud'
import { limitBy } from '@/lib/rate-limit'

// Un agente può lavorare qualche minuto prima di rispondere.
export const maxDuration = 300

const notConnected = () =>
  NextResponse.json({ connected: false, message: 'Collega AgentCloud per usare gli agenti.' }, { status: 409 })

async function failure(userId: string, result: Extract<AgentCloudResult<unknown>, { ok: false }>) {
  if (result.status !== 401) return NextResponse.json({ message: result.message }, { status: 502 })
  // Chiave revocata da AgentCloud: il collegamento non esiste più.
  await deleteConnection(userId)
  return NextResponse.json({ connected: false, message: result.message }, { status: 409 })
}

export async function GET(request: Request) {
  const user = await getAuthenticatedUser(request)
  if (!user) return NextResponse.json({ message: 'Non autorizzato' }, { status: 401 })
  const connection = await getConnection(user.id)
  if (!connection) return notConnected()
  const result = await listAgents(connection.key)
  return result.ok ? NextResponse.json({ agents: result.data }) : failure(user.id, result)
}

/** `{ agent, instruction, text }` → `{ reply }`. Consuma i crediti di AgentCloud, non quelli di Resumari. */
export async function POST(request: Request) {
  const user = await getAuthenticatedUser(request)
  if (!user) return NextResponse.json({ message: 'Non autorizzato' }, { status: 401 })

  const body = await request.json().catch(() => null)
  const agent = typeof body?.agent === 'string' ? body.agent.trim() : ''
  const instruction = typeof body?.instruction === 'string' ? body.instruction.trim() : ''
  const text = typeof body?.text === 'string' ? body.text.trim() : ''
  if (!agent || !instruction || !text) {
    return NextResponse.json({ message: 'Scegli un agente e scrivi cosa deve fare.' }, { status: 400 })
  }
  if (instruction.length > MAX_INSTRUCTION_CHARS || text.length > MAX_TEXT_CHARS) {
    return NextResponse.json({ message: 'Il testo è troppo lungo per essere passato a un agente.' }, { status: 413 })
  }

  if (!(await limitBy(`agentcloud:${user.id}`, 10, 60_000)).success) {
    return NextResponse.json({ message: 'Troppe richieste: riprova tra un minuto.' }, { status: 429 })
  }

  const connection = await getConnection(user.id)
  if (!connection) return notConnected()
  const result = await runAgent(connection.key, agent, instruction, text)
  return result.ok ? NextResponse.json({ reply: result.data }) : failure(user.id, result)
}
