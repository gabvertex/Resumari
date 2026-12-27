import { NextResponse } from 'next/server';
import { sendEmail, SUPPORT_EMAIL } from '@/lib/email';
import { getClientIp, limitBy } from '@/lib/rate-limit';
import { getServiceClient, TABLES } from '@/lib/supabase';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HOUR_MS = 60 * 60 * 1000;

/** Una riga sola e di lunghezza limitata: finisce nella ricevuta e nelle email. */
const clean = (value: unknown) => (typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 200) : '');

/**
 * Funzione di recesso online (art. 54-bis del Codice del consumo): registra la
 * dichiarazione e ne manda ricevuta con contenuto, data e ora. Non richiede
 * l'accesso, perché può recedere anche chi ha già eliminato l'account.
 * Rimborso e chiusura dell'abbonamento restano manuali, da Stripe.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const nome = clean(body?.nome);
  const account = clean(body?.account).toLowerCase();
  const email = clean(body?.email).toLowerCase() || account;

  if (!nome || !EMAIL.test(account) || !EMAIL.test(email)) {
    return NextResponse.json({ message: 'Inserisci il tuo nome e un indirizzo email valido.' }, { status: 400 });
  }

  const { success } = await limitBy(`recesso:${getClientIp(request.headers)}`, 5, HOUR_MS);
  if (!success) {
    return NextResponse.json({ message: `Troppe richieste. Scrivi a ${SUPPORT_EMAIL}: vale allo stesso modo.` }, { status: 429 });
  }

  const now = new Date();
  const quando = now.toLocaleString('it-IT', { dateStyle: 'long', timeStyle: 'medium', timeZone: 'Europe/Rome' });
  const ricevuta = [
    'RICEVUTA DELLA DICHIARAZIONE DI RECESSO',
    '',
    `Ricevuta il: ${quando} (ora italiana)`,
    `Nome: ${nome}`,
    `Contratto: abbonamento a Resumari dell'account ${account}`,
    `Email per la conferma: ${email}`,
    '',
    'Dichiarazione: "Recedo dal contratto relativo al mio abbonamento a Resumari."',
    '',
    'Se la richiesta rientra nei 14 giorni dall\'acquisto, rimborsiamo l\'importo pagato entro 14 giorni da questa data, con lo stesso metodo di pagamento.',
    `Per qualsiasi domanda: ${SUPPORT_EMAIL}`,
    '',
    'Resumari, un servizio di Vertex Startup',
  ].join('\n');

  const { error } = await getServiceClient()
    .from(TABLES.MESSAGES)
    .insert({ nome, email, messaggio: ricevuta, created_at: now.toISOString() });
  if (error) {
    console.error('Recesso non registrato:', error);
    return NextResponse.json({ message: `Non siamo riusciti a registrare la richiesta. Riprova o scrivi a ${SUPPORT_EMAIL}.` }, { status: 500 });
  }

  // Da qui il recesso è valido: un'email che non parte non deve farlo sembrare fallito.
  const [toCustomer, toOwner] = await Promise.allSettled([
    sendEmail({ to: email, subject: 'Ricevuta del tuo recesso da Resumari', text: ricevuta, replyTo: SUPPORT_EMAIL }),
    sendEmail({
      to: SUPPORT_EMAIL,
      subject: `RECESSO da gestire: ${account}`,
      text: `Da fare entro 14 giorni, su Stripe: controllare che l'acquisto sia di quell'account e recente, rimborsare e chiudere l'abbonamento.\n\n${ricevuta}`,
      replyTo: email,
    }),
  ]);
  for (const result of [toCustomer, toOwner]) {
    if (result.status === 'rejected') console.error('Email di recesso non inviata:', result.reason);
  }

  return NextResponse.json({ ricevuta, emailInviata: toCustomer.status === 'fulfilled' });
}
