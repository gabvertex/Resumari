/** Dove arrivano supporto e richieste di recesso. */
export const SUPPORT_EMAIL = 'gabriele.forestieri0912@gmail.com';

/**
 * Avvisa la casella di supporto tramite FormSubmit; `email` diventa il
 * destinatario della risposta. Va chiamata dal browser, perché FormSubmit
 * rifiuta le richieste dai server di Vercel, e solo dopo aver salvato la
 * richiesta: può impiegare un minuto e, se fallisce, resta la copia nel database.
 */
export async function notifySupport(subject: string, fields: Record<string, string>): Promise<void> {
  try {
    const response = await fetch(`https://formsubmit.co/ajax/${SUPPORT_EMAIL}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ _subject: subject, _template: 'box', ...fields }),
      keepalive: true, // l'invio prosegue anche se si cambia pagina
    });
    // Risponde 200 anche quando rifiuta: l'esito è in `success`, come stringa.
    const result = await response.json();
    if (String(result.success) !== 'true') throw new Error(result.message);
  } catch (error) {
    console.error('Avviso al supporto non inviato:', error);
  }
}
