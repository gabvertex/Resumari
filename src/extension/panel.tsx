/* eslint-disable @next/next/no-img-element -- il pannello gira fuori da Next */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { ArrowUpRight, FileText, Library, Loader2, MessageSquare, Play, Sun } from "lucide-react";
import { CREDIT_COSTS, getCreditsUsage } from "@/lib/plans";
import type { StoredUser } from "@/lib/session";
import { ApiError, fetchLibrary, fetchUser, SITE, transcribe, type Video } from "./api";
import Chat from "./Chat";
import { ErrorNotice } from "./notices";
import Transcript from "./Transcript";
import { currentTabVideo, type TabVideo } from "./youtube-tab";

type View = "transcript" | "chat" | "library";
/** Richiesta lasciata da background.js quando si preme un bottone su YouTube. */
type OpenRequest = { videoId: string; title?: string; windowId: number };
/** Video scelto a mano: vale finché nella scheda resta aperto lo stesso video. */
type Picked = { videoId: string; title: string; tabVideoId?: string };
type Job = "running" | ApiError;

const VIEWS: { id: View; label: string; icon: typeof FileText }[] = [
  { id: "transcript", label: "Trascrizione", icon: FileText },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "library", label: "Libreria", icon: Library },
];

const primaryButton =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-sm font-bold text-white transition-all hover:bg-purple-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-500 disabled:opacity-50 dark:bg-purple-600 dark:hover:bg-purple-500";

function toApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError("Qualcosa è andato storto. Riprova.", 0);
}

/** Video della scheda in primo piano; `undefined` finché non è stata letta. */
function useTabVideo(): TabVideo | null | undefined {
  const [video, setVideo] = useState<TabVideo | null>();
  useEffect(() => {
    const update = () => void currentTabVideo().then(setVideo);
    update();
    chrome.tabs.onActivated.addListener(update);
    chrome.tabs.onUpdated.addListener(update);
    return () => {
      chrome.tabs.onActivated.removeListener(update);
      chrome.tabs.onUpdated.removeListener(update);
    };
  }, []);
  return video;
}

// Il tema è chiaro per scelta, altrimenti quello di YouTube (lo pubblica content.js;
// finché non si è mai aperto YouTube vale quello del sistema).
let youtubeDark = matchMedia("(prefers-color-scheme: dark)").matches;
const alwaysLight = () => localStorage.getItem("theme") === "light";
const applyTheme = () => document.documentElement.classList.toggle("dark", !alwaysLight() && youtubeDark);
async function readYouTubeTheme() {
  const saved = (await chrome.storage.local.get("youtubeDark")).youtubeDark;
  if (typeof saved === "boolean") youtubeDark = saved;
  applyTheme();
}

function ThemeSwitch() {
  const [light, setLight] = useState(alwaysLight);
  const choose = (next: boolean) => {
    localStorage.setItem("theme", next ? "light" : "youtube");
    applyTheme();
    setLight(next);
  };
  const option = (value: boolean, label: string, icon: ReactNode) => (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={light === value}
      onClick={() => choose(value)}
      className={`rounded-md p-1.5 transition-colors focus-visible:outline-2 focus-visible:outline-purple-500 ${
        light === value
          ? "bg-white text-purple-700 shadow-sm dark:bg-zinc-900 dark:text-purple-300"
          : "text-gray-500 hover:text-gray-700 dark:text-zinc-400 dark:hover:text-zinc-200"
      }`}
    >
      {icon}
    </button>
  );
  return (
    <div role="group" aria-label="Tema" className="flex shrink-0 rounded-lg bg-gray-100 p-0.5 dark:bg-zinc-800">
      {option(true, "Tema chiaro", <Sun size={15} />)}
      {option(
        false,
        "Tema di YouTube",
        <svg viewBox="0 0 24 24" width={15} height={15} aria-hidden="true" fill="currentColor" fillRule="evenodd">
          <path d="M6 4h12a5 5 0 0 1 5 5v6a5 5 0 0 1-5 5H6a5 5 0 0 1-5-5V9a5 5 0 0 1 5-5Zm4 4.5v7l6-3.5Z" />
        </svg>,
      )}
    </div>
  );
}

function Header({ user }: { user?: StoredUser | null }) {
  const usage = user ? getCreditsUsage(user) : null;
  return (
    <header className="flex shrink-0 items-center gap-2 border-b border-gray-100 px-4 py-3 dark:border-zinc-800">
      <img src="icons/icon48.png" alt="" className="size-7 shrink-0 rounded-lg" />
      <span className="text-base font-black tracking-tight max-[350px]:sr-only">Resumari</span>
      <span className="flex-1" />
      {usage && (
        <a
          href={`${SITE}/#pricing`}
          target="_blank"
          title={`Piano ${usage.planName}`}
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap tabular-nums ${
            usage.exhausted
              ? "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400"
              : "bg-purple-50 text-purple-700 dark:bg-purple-950 dark:text-purple-300"
          }`}
        >
          {usage.remaining === 1 ? "1 credito" : `${usage.remaining.toLocaleString("it-IT")} crediti`}
        </a>
      )}
      <ThemeSwitch />
      <a href={`${SITE}/chat`} target="_blank" title="Apri la web app" aria-label="Apri la web app" className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 dark:text-zinc-400 dark:hover:bg-zinc-800">
        <ArrowUpRight size={16} />
      </a>
    </header>
  );
}

function Message({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
      <h1 className="text-xl font-black tracking-tight text-balance">{title}</h1>
      <p className="mt-2 mb-5 max-w-xs text-sm text-gray-500 dark:text-zinc-400">{text}</p>
      <div className="w-full max-w-xs space-y-2">{children}</div>
    </div>
  );
}

function VideoCard({ video }: { video: { videoId: string; title: string; channel?: string } }) {
  return (
    <div className="flex items-center gap-3">
      <img src={`https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`} alt="" className="aspect-video w-24 shrink-0 rounded-lg bg-gray-100 object-cover dark:bg-zinc-800" />
      <div className="min-w-0 text-left">
        <p className="line-clamp-2 text-sm leading-snug font-bold">{video.title || "Video YouTube"}</p>
        {video.channel && <p className="mt-0.5 truncate text-xs text-gray-500 dark:text-zinc-400">{video.channel}</p>}
      </div>
    </div>
  );
}

function App() {
  const [user, setUser] = useState<StoredUser | null>();
  const [library, setLibrary] = useState<Video[]>();
  const [loadError, setLoadError] = useState<ApiError | null>(null);
  const [view, setView] = useState<View>("transcript");
  const [picked, setPicked] = useState<Picked | null>(null);
  const [request, setRequest] = useState<OpenRequest | null>(null);
  const [jobs, setJobs] = useState<Record<string, Job>>({});
  // Il click su un bottone e quello nel pannello non devono pagare due volte.
  const running = useRef(new Set<string>());
  const tabVideo = useTabVideo();

  const load = useCallback(async () => {
    try {
      const current = await fetchUser();
      if (current) setLibrary(await fetchLibrary());
      setUser(current);
      setLoadError(null);
    } catch (error) {
      setLoadError(toApiError(error));
    }
  }, []);

  // L'accesso e l'uscita avvengono sul sito: si ricontrolla tornando al pannello
  // e, finché manca la sessione, a ogni cambio di scheda.
  useEffect(() => {
    void load();
    window.addEventListener("focus", load);
    return () => window.removeEventListener("focus", load);
  }, [load]);
  const loggedOut = user === null;
  useEffect(() => {
    if (!loggedOut) return;
    chrome.tabs.onUpdated.addListener(load);
    return () => chrome.tabs.onUpdated.removeListener(load);
  }, [loggedOut, load]);

  const handleError = useCallback((error: ApiError) => {
    if (error.status === 401) setUser(null);
  }, []);
  const setCredits = useCallback((credits: number) => setUser((prev) => prev && { ...prev, credits }), []);

  const startTranscription = useCallback(
    async (videoId: string) => {
      if (running.current.has(videoId)) return;
      running.current.add(videoId);
      setJobs((prev) => ({ ...prev, [videoId]: "running" }));
      try {
        const { video, credits } = await transcribe(videoId);
        setLibrary((prev = []) => [video, ...prev.filter((v) => v.videoId !== videoId)]);
        setCredits(credits);
        setJobs(({ [videoId]: _done, ...rest }) => rest);
      } catch (error) {
        const failure = toApiError(error);
        handleError(failure);
        setJobs((prev) => ({ ...prev, [videoId]: failure }));
      } finally {
        running.current.delete(videoId);
      }
    },
    [handleError, setCredits],
  );

  // Richieste dai bottoni su YouTube, solo quelle di questa finestra.
  useEffect(() => {
    const read = async () => {
      const [{ request: next }, { id }] = await Promise.all([chrome.storage.session.get("request"), chrome.windows.getCurrent()]);
      if (!next || (next as OpenRequest).windowId !== id) return;
      await chrome.storage.session.remove("request");
      setRequest(next as OpenRequest);
    };
    void read();
    chrome.storage.session.onChanged.addListener(read);
    return () => chrome.storage.session.onChanged.removeListener(read);
  }, []);

  // Aspetta accesso e libreria: un video già trascritto si apre senza pagarlo di nuovo.
  useEffect(() => {
    if (!request || !user || !library || tabVideo === undefined) return;
    setRequest(null);
    setView("transcript");
    setPicked({ videoId: request.videoId, title: request.title || "", tabVideoId: tabVideo?.videoId });
    if (!library.some((v) => v.videoId === request.videoId)) void startTranscription(request.videoId);
  }, [request, user, library, tabVideo, startTranscription]);

  const target = picked && picked.tabVideoId === tabVideo?.videoId ? picked : tabVideo;
  const saved = library?.find((v) => v.videoId === target?.videoId);
  const job = target ? jobs[target.videoId] : undefined;

  let body: ReactNode;
  if (loadError && !user) {
    body = (
      <Message title="Connessione non riuscita" text={loadError.message}>
        <button type="button" onClick={load} className={primaryButton}>Riprova</button>
      </Message>
    );
  } else if (user === undefined || (user && !library)) {
    body = <Loader2 role="status" aria-label="Caricamento" className="m-auto animate-spin text-purple-500" />;
  } else if (!user) {
    body = (
      <Message title="Accedi a Resumari" text="Trascrivi i video, leggi il riassunto e fai domande restando su YouTube. Il pannello usa lo stesso account della web app.">
        <a href={`${SITE}/login`} target="_blank" className={primaryButton}>Accedi</a>
        <a href={`${SITE}/signup`} target="_blank" className="block py-2 text-sm font-bold text-purple-600 hover:text-purple-700 dark:text-purple-400">Crea un account gratis</a>
      </Message>
    );
  } else {
    body = (
      <>
        <nav className="shrink-0 px-4 pt-3">
          <div className="flex gap-1 rounded-2xl bg-gray-100 p-1 dark:bg-zinc-800">
            {VIEWS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={view === id ? "page" : undefined}
                onClick={() => setView(id)}
                className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all focus-visible:outline-2 focus-visible:outline-purple-500 ${
                  view === id
                    ? "bg-white shadow-sm dark:bg-zinc-900"
                    : "text-gray-500 hover:text-gray-700 dark:text-zinc-400 dark:hover:text-zinc-200"
                }`}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>
        </nav>

        {view === "library" && (
          <ul className="flex-1 space-y-1 overflow-y-auto p-3">
            {library?.map((video) => (
              <li key={video.videoId}>
                <button
                  type="button"
                  onClick={() => {
                    setPicked({ ...video, tabVideoId: tabVideo?.videoId });
                    setView("transcript");
                  }}
                  className="w-full rounded-xl p-2 transition-colors hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-purple-500 dark:hover:bg-zinc-900"
                >
                  <VideoCard video={video} />
                </button>
              </li>
            ))}
            {!library?.length && (
              <li className="p-6 text-center text-sm text-gray-500 dark:text-zinc-400">I video che trascrivi compaiono qui e nella web app.</li>
            )}
          </ul>
        )}

        {view !== "library" && !target && (
          <Message title="Apri un video" text="Vai su un video YouTube, oppure passa il mouse su una miniatura e premi il bottone Resumari.">
            <a href="https://www.youtube.com/" target="_blank" className={primaryButton}>Apri YouTube</a>
          </Message>
        )}

        {target && (
          <div className={`min-h-0 flex-1 flex-col ${view === "library" ? "hidden" : "flex"}`}>
            <div className="shrink-0 px-4 py-3">
              <VideoCard video={saved ?? target} />
            </div>
            {saved ? (
              <>
                <Transcript key={`t-${saved.videoId}`} video={saved} active={view === "transcript"} />
                <Chat key={`c-${saved.videoId}`} video={saved} active={view === "chat"} onCredits={setCredits} onError={handleError} />
              </>
            ) : (
              <div className="space-y-3 px-4">
                {job instanceof ApiError && <ErrorNotice error={job} />}
                <button type="button" disabled={job === "running"} onClick={() => startTranscription(target.videoId)} className={primaryButton}>
                  {job === "running" ? <Loader2 size={16} className="animate-spin" /> : <Play size={15} className="fill-current" />}
                  {job === "running" ? "Trascrizione in corso..." : job ? "Riprova" : "Trascrivi il video"}
                </button>
                <p className="text-center text-xs text-gray-500 dark:text-zinc-400">
                  {view === "chat" ? "Per chattare serve prima la trascrizione. " : ""}
                  Costa {CREDIT_COSTS.transcription} credito, solo se il video ha una trascrizione.
                </p>
              </div>
            )}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="flex h-screen flex-col bg-white font-sans text-gray-900 dark:bg-zinc-950 dark:text-zinc-100">
      <Header user={user} />
      {body}
    </div>
  );
}

chrome.storage.local.onChanged.addListener(readYouTubeTheme);
void readYouTubeTheme().finally(() => createRoot(document.getElementById("root")!).render(<App />));
