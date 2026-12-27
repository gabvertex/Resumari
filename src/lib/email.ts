import { Resend } from 'resend';

/** Dove arrivano supporto e richieste di recesso. */
export const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || 'gabriele.forestieri0912@gmail.com';

type Message = { to: string; subject: string; text: string; replyTo?: string };

/**
 * Invia un'email di solo testo e lancia un errore se non parte.
 * Resend non lancia: un mittente non verificato torna in `error`, e ignorarlo
 * faceva sparire gli avvisi senza lasciare traccia.
 */
export async function sendEmail(message: Message): Promise<void> {
  const { RESEND_API_KEY, EMAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !EMAIL_FROM) throw new Error('Email non configurate: servono RESEND_API_KEY ed EMAIL_FROM');
  const { error } = await new Resend(RESEND_API_KEY).emails.send({ from: EMAIL_FROM, ...message });
  if (error) throw new Error(`${error.name}: ${error.message}`);
}
