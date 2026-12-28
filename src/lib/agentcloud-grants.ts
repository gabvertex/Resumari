import crypto from 'crypto'
import { AGENTCLOUD_URL } from '@/lib/agentcloud'
import { getServiceClient, TABLES } from '@/lib/supabase'

/**
 * AgentCloud → Resumari: il consenso dell'utente.
 *
 * Una riga per utente. I token emessi per AgentCloud portano l'id della riga:
 * cancellarla (da Resumari o da AgentCloud) li spegne tutti subito.
 */

export const AGENTCLOUD_MCP_CALLBACK = `${AGENTCLOUD_URL}/api/mcp/callback`

/** Nuovo consenso, al posto del precedente. `null` se la tabella non c'è ancora. */
export async function createGrant(userId: string): Promise<string | null> {
  const id = crypto.randomUUID()
  const { error } = await getServiceClient()
    .from(TABLES.AGENTCLOUD_GRANTS)
    .upsert({ user_id: userId, id, created_at: new Date().toISOString() })
  return error ? null : id
}

export async function isGrantActive(userId: string, id: string): Promise<boolean> {
  const { data } = await getServiceClient()
    .from(TABLES.AGENTCLOUD_GRANTS)
    .select('id')
    .eq('user_id', userId)
    .eq('id', id)
    .maybeSingle()
  return Boolean(data)
}

export async function hasGrant(userId: string): Promise<boolean> {
  const { data } = await getServiceClient().from(TABLES.AGENTCLOUD_GRANTS).select('id').eq('user_id', userId).maybeSingle()
  return Boolean(data)
}

/** Senza `id` revoca il consenso qualunque sia; con `id` solo se è ancora quello. */
export async function deleteGrant(userId: string, id?: string): Promise<boolean> {
  let query = getServiceClient().from(TABLES.AGENTCLOUD_GRANTS).delete().eq('user_id', userId)
  if (id) query = query.eq('id', id)
  const { error } = await query
  return !error
}
