import { SITE_URL } from './seo';

/** Dove arrivano supporto e richieste di recesso. */
export const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'gabriele.forestieri0912@gmail.com';

/**
 * Manda un avviso alla casella di supporto tramite FormSubmit; `email` diventa
 * il destinatario della risposta. Lancia un errore se l'avviso non parte.
 * Va chiamata dentro `after()`: FormSubmit può impiegare anche un minuto.
 */
export async function notifySupport(subject: string, fields: Record<string, string>): Promise<void> {
  const response = await fetch(`https://formsubmit.co/ajax/${SUPPORT_EMAIL}`, {
    method: 'POST',
    // L'indirizzo va attivato una volta per sito, riconosciuto da queste intestazioni.
    headers: { 'Content-Type': 'application/json', Accept: 'application/json', Origin: SITE_URL, Referer: `${SITE_URL}/` },
    body: JSON.stringify({ _subject: subject, _template: 'box', ...fields }),
    signal: AbortSignal.timeout(120_000),
  });
  // Risponde 200 anche quando rifiuta: l'esito è in `success`, come stringa.
  const result = await response.json().catch(() => null);
  if (String(result?.success) !== 'true') throw new Error(`FormSubmit ${response.status}: ${result?.message ?? 'risposta non valida'}`);
}
