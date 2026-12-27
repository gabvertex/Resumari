import { extractYouTubeVideoId } from "@/lib/youtube-ids";

export type TabVideo = { videoId: string; title: string };

async function activeTab(): Promise<chrome.Tab | undefined> {
  return (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
}

/** "(3) Titolo - YouTube" → "Titolo". */
export function cleanTabTitle(title = ""): string {
  return title.replace(/^\(\d+\+?\)\s*/, "").replace(/\s*-\s*YouTube$/, "");
}

/** Video aperto nella scheda in primo piano. */
export async function currentTabVideo(): Promise<TabVideo | null> {
  const tab = await activeTab();
  const videoId = extractYouTubeVideoId(tab?.url ?? "");
  return videoId ? { videoId, title: cleanTabTitle(tab?.title) } : null;
}

/** Parla con il lettore solo se la scheda mostra proprio quel video. */
async function askPlayer(videoId: string, message: unknown): Promise<unknown> {
  const tab = await activeTab();
  if (!tab?.id || extractYouTubeVideoId(tab.url ?? "") !== videoId) return null;
  return chrome.tabs.sendMessage(tab.id, message).catch(() => null);
}

export async function playerTime(videoId: string): Promise<number | null> {
  const time = await askPlayer(videoId, { type: "time" });
  return typeof time === "number" ? time : null;
}

/** Porta il video al secondo indicato, aprendolo se la scheda mostra altro. */
export async function seekTo(videoId: string, seconds: number): Promise<void> {
  if (await askPlayer(videoId, { type: "seek", seconds })) return;
  const url = `https://www.youtube.com/watch?v=${videoId}&t=${Math.floor(seconds)}s`;
  const tab = await activeTab();
  if (tab?.id && tab.url?.startsWith("https://www.youtube.com/")) await chrome.tabs.update(tab.id, { url });
  else await chrome.tabs.create({ url });
}
