-- Collegamento reciproco con AgentCloud (Impostazioni → AgentCloud).
-- Solo tabelle nuove: nessun dato esistente viene toccato. Idempotente.
-- Gestite solo dal service role: nessun accesso diretto dal browser.

-- Resumari → AgentCloud: la chiave dell'utente, cifrata (AES-256-GCM).
CREATE TABLE IF NOT EXISTS agentcloud_connections (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  key_encrypted TEXT NOT NULL,
  account_email TEXT,
  connected_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE agentcloud_connections ENABLE ROW LEVEL SECURITY;

-- AgentCloud → Resumari: il consenso dato ad AgentCloud. Qui non c'è nessun
-- segreto: i token portano questo id e smettono di valere se la riga sparisce.
CREATE TABLE IF NOT EXISTS agentcloud_grants (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  id UUID NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE agentcloud_grants ENABLE ROW LEVEL SECURITY;
