import { extractYouTubeVideoId } from "@/lib/youtube-ids";

/**
 * Cosa fa Invio nel campo della chat. Con una risposta in corso non invia e non
 * la interrompe: per fermarla c'è il pulsante, il testo scritto resta nel campo.
 */
export function enterKeyAction(
  key: { key: string; shiftKey: boolean; isComposing: boolean },
  busy: boolean,
): "send" | "wait" | "default" {
  // Durante la composizione (accenti, tastiere asiatiche) Invio conferma il carattere.
  if (key.key !== "Enter" || key.shiftKey || key.isComposing) return "default";
  return busy ? "wait" : "send";
}

/**
 * Video da chiedere al server quando cambia il campo del link: `null` se non
 * c'è un video, `undefined` se è già stato chiesto. Ogni richiesta costa un
 * credito: incollare, ritoccare il link o premere Invio non deve ripeterla.
 */
export function videoToRequest(url: string, requested: string | null): string | null | undefined {
  const videoId = /\/@|\/channel\/|\/user\//.test(url) ? null : extractYouTubeVideoId(url);
  return videoId && videoId === requested ? undefined : videoId;
}
