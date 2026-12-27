import { NextResponse } from 'next/server'
import {
  ACCESS_TOKEN_TTL_SECONDS,
  isAllowedRedirectUri,
  signAccessToken,
  signRefreshToken,
  verifyAuthCode,
  verifyPkce,
  verifyRefreshToken,
} from '@/lib/mcp-oauth'
import { AGENTCLOUD_MCP_CALLBACK, createGrant, isGrantActive } from '@/lib/agentcloud-grants'
import { findUserById } from '@/lib/db'
import { isSessionCurrent } from '@/lib/session-token'

function tokenResponse(accessToken: string, refreshToken?: string) {
  return NextResponse.json(
    {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
      scope: 'mcp:read',
      ...(refreshToken ? { refresh_token: refreshToken } : {}),
    },
    { headers: { 'Cache-Control': 'no-store' } },
  )
}

/**
 * Endpoint di scambio del codice di autorizzazione in token d'accesso.
 *
 * Sono supportati `authorization_code` con PKCE S256 e, solo per AgentCloud,
 * `refresh_token` (vedi `agentcloud-grants.ts`). Il vecchio grant
 * `client_credentials` (dove il `client_id` veniva trattato come email e
 * bastava conoscere un'email registrata per ottenere un token) è stato
 * rimosso perché era un bypass di autenticazione.
 */
export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    // Lo standard OAuth (RFC 6749) prevede il formato form; il JSON resta
    // accettato per i client già collegati.
    body = request.headers.get('content-type')?.includes('application/json')
      ? await request.json()
      : Object.fromEntries(new URLSearchParams(await request.text()))
  } catch {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }

  const grantType = body.grant_type
  const code = typeof body.code === 'string' ? body.code : ''
  const redirectUri = typeof body.redirect_uri === 'string' ? body.redirect_uri : ''
  const codeVerifier = typeof body.code_verifier === 'string' ? body.code_verifier : ''
  const clientId = typeof body.client_id === 'string' ? body.client_id : undefined

  if (grantType === 'refresh_token') {
    try {
      const { userId, email, pv, gid } = verifyRefreshToken(typeof body.refresh_token === 'string' ? body.refresh_token : '')
      const user = (await isGrantActive(userId, gid)) ? await findUserById(userId) : null
      if (!user || !isSessionCurrent(pv, user)) throw new Error('invalid_grant')
      return tokenResponse(signAccessToken({ userId, email, clientId, pv, gid }))
    } catch {
      return NextResponse.json({ error: 'invalid_grant' }, { status: 400 })
    }
  }

  if (grantType !== 'authorization_code') {
    return NextResponse.json({ error: 'unsupported_grant_type' }, { status: 400 })
  }

  if (!code || !redirectUri || !codeVerifier) {
    return NextResponse.json({ error: 'invalid_request' }, { status: 400 })
  }

  try {
    const issuer = new URL(request.url).origin
    if (!isAllowedRedirectUri(redirectUri, issuer)) {
      return NextResponse.json({ error: 'invalid_grant' }, { status: 400 })
    }

    const payload = verifyAuthCode(code, { redirectUri, clientId })

    if (!verifyPkce(payload.codeChallenge, codeVerifier)) {
      return NextResponse.json({ error: 'invalid_grant', error_description: 'code_verifier non valido' }, { status: 400 })
    }

    const { userId, email, pv } = payload
    const gid = redirectUri === AGENTCLOUD_MCP_CALLBACK ? await createGrant(userId) : null
    if (!gid) return tokenResponse(signAccessToken({ userId, email, clientId, pv }))
    return tokenResponse(
      signAccessToken({ userId, email, clientId, pv, gid }),
      signRefreshToken({ userId, email, pv, gid }),
    )
  } catch {
    // Codice scaduto, firmato con un altro segreto o PKCE non corrispondente:
    // stessa risposta per ogni caso, senza distinguere i dettagli.
    return NextResponse.json({ error: 'invalid_grant' }, { status: 400 })
  }
}
