import { NO_TRANSCRIPT_MESSAGE, type TimedSegment } from "@/lib/timestamps";
import type { StoredUser } from "@/lib/session";

export const SITE = "https://resumari.vercel.app";

export type Video = { videoId: string; title: string; channel: string; transcript: TimedSegment[] | null };

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly outOfCredits = false,
  ) {
    super(message);
  }
}

/**
 * Chiama le API del sito con la sessione del sito: grazie a `host_permissions`
 * Chrome invia il cookie NextAuth, quindi il pannello non conserva alcun token.
 */
export async function api(path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(SITE + path, {
      ...init,
      credentials: "include",
      headers: { ...(init.body ? { "Content-Type": "application/json" } : {}), ...init.headers },
    });
  } catch (error) {
    if ((error as Error).name === "AbortError") throw error;
    throw new ApiError("Resumari non risponde. Controlla la connessione e riprova.", 0);
  }
  if (res.ok) return res;
  const data = await res.json().catch(() => ({}));
  const message = res.status === 401 ? "Sessione scaduta: accedi di nuovo." : data.message;
  throw new ApiError(message || "Qualcosa è andato storto. Riprova.", res.status, data.error === "insufficient_credits");
}

/** Utente collegato al sito, o `null` se non ha effettuato l'accesso. */
export async function fetchUser(): Promise<StoredUser | null> {
  try {
    return await (await api("/api/profile")).json();
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

type SavedTranscript = { video_id: string; title: string; channel: string | null; transcript: TimedSegment[] | null };

export async function fetchLibrary(): Promise<Video[]> {
  const rows: SavedTranscript[] = await (await api("/api/transcripts")).json();
  return rows
    .filter((row) => row.transcript?.length)
    .map((row) => ({ videoId: row.video_id, title: row.title, channel: row.channel || "", transcript: row.transcript }));
}

/** Trascrive il video (1 credito) e lo salva nella libreria dell'utente. */
export async function transcribe(videoId: string): Promise<{ video: Video; credits: number }> {
  const res = await api("/api/video", {
    method: "POST",
    body: JSON.stringify({ videoUrl: `https://www.youtube.com/watch?v=${videoId}` }),
  });
  const data = await res.json();
  if (!data.transcript?.length) throw new ApiError(NO_TRANSCRIPT_MESSAGE, 422);
  const video: Video = { videoId, title: data.title, channel: data.channelTitle, transcript: data.transcript };
  // La trascrizione è già pagata: se il salvataggio fallisce va mostrata comunque.
  await api("/api/transcripts", {
    method: "POST",
    body: JSON.stringify({ ...video, thumbnail: data.thumbnail, language: data.transcriptLanguage }),
  }).catch((error) => console.warn("Trascrizione non salvata:", error));
  return { video, credits: data.credits };
}
