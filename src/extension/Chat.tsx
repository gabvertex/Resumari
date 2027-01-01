import { useCallback, useEffect, useRef, useState, type MouseEvent } from "react";
import { Copy, Loader2, Send, Square } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { markdownComponents, stripEmoji } from "@/components/chat/markdown";
import { StreamingMarkdown } from "@/components/chat/StreamingMarkdown";
import { toChatHistory } from "@/lib/chat-history";
import { enterKeyAction } from "@/lib/chat-input";
import { CHAT_TOOLS } from "@/lib/chat-tools";
import { chatUrlTransform } from "@/lib/markdown-url";
import { CREDIT_COSTS } from "@/lib/plans";
import { readSseStream } from "@/lib/sse";
import type { TimedSegment } from "@/lib/timestamps";
import { api, ApiError, type Video } from "./api";
import { ErrorNotice } from "./notices";
import { seekTo } from "./youtube-tab";

/** Stesso formato della web app, così la conversazione si riapre anche lì. */
type ChatMessage = {
  id?: string;
  sender: "user" | "system";
  text: string;
  time: string;
  videoId?: string;
  transcript?: TimedSegment[] | null;
};
type SavedChat = { chatId: string; messages: ChatMessage[] | null };

const bubble =
  "min-w-0 rounded-2xl border border-purple-100 bg-purple-50 px-4 py-3 text-sm leading-relaxed break-words text-gray-800 dark:border-purple-900 dark:bg-purple-950 dark:text-zinc-200";
// La trascrizione ha già la sua scheda.
const TOOLS = CHAT_TOOLS.filter((tool) => tool.id !== "transcript");

function createMessage(sender: ChatMessage["sender"], text: string, videoId: string): ChatMessage {
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  return { id: `${sender === "user" ? "u" : "ai"}-${Date.now()}`, sender, text, time, videoId };
}

export default function Chat({
  video,
  active,
  onCredits,
  onError,
}: {
  video: Video;
  active: boolean;
  onCredits: (credits: number) => void;
  onError: (error: ApiError) => void;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>();
  const [answer, setAnswer] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState<ApiError | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const chatId = useRef(`ext-${video.videoId}`);
  const busy = answer !== null;

  const loaded = messages !== undefined;
  useEffect(() => {
    if (!active || loaded) return;
    api("/api/chats")
      .then((res) => res.json())
      .then((chats: SavedChat[]) => {
        const saved = chats.find((c) => c.chatId === chatId.current)?.messages ?? [];
        setMessages(saved.filter((m) => !m.transcript));
      })
      .catch(() => {
        // Non sapendo cosa c'è già salvato, si scrive in una conversazione nuova.
        chatId.current = `ext-${video.videoId}-${Date.now()}`;
        setMessages([]);
      });
  }, [active, loaded, video.videoId]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Segue la risposta solo se si è già in fondo.
  const atBottom = useRef(true);
  useEffect(() => {
    const el = scrollRef.current;
    if (el && atBottom.current) el.scrollTop = el.scrollHeight;
  }, [messages, answer, active, error]);

  const save = useCallback(
    (next: ChatMessage[]) => {
      const intro: ChatMessage = {
        sender: "system",
        text: "Video caricato. Come posso aiutarti con l'analisi?",
        time: next[0].time,
        videoId: video.videoId,
        transcript: video.transcript,
      };
      api("/api/chats", {
        method: "POST",
        body: JSON.stringify({ chatId: chatId.current, title: video.title, messages: [intro, ...next] }),
      }).catch((e) => console.warn("Conversazione non salvata:", e));
    },
    [video],
  );

  const send = async (text: string) => {
    const question = text.trim();
    if (!question || busy || !messages) return;
    const asked: ChatMessage[] = [...messages, createMessage("user", question, video.videoId)];
    const controller = new AbortController();
    abortRef.current = controller;
    atBottom.current = true;
    setMessages(asked);
    setInput("");
    setError(null);
    setAnswer("");

    let full = "";
    let failure: ApiError | null = null;
    try {
      const res = await api("/api/ai/chat", {
        method: "POST",
        headers: { Accept: "text/event-stream" },
        body: JSON.stringify({ message: question, videoId: video.videoId, transcript: video.transcript, history: toChatHistory(messages) }),
        signal: controller.signal,
      });
      let painted = 0;
      await readSseStream(res, ({ event, data }) => {
        const payload = (data ?? {}) as { text?: string; response?: string; credits?: number; message?: string };
        if (event === "delta") {
          full += payload.text ?? "";
          if (Date.now() - painted < 50) return;
          painted = Date.now();
          setAnswer(stripEmoji(full));
        } else if (event === "done") {
          full = payload.response ?? full;
          if (typeof payload.credits === "number") onCredits(payload.credits);
        } else if (event === "error") {
          failure = new ApiError(payload.message || "Errore nella risposta. Riprova.", 0);
        }
      });
      if (!full.trim() && !failure) failure = new ApiError("L'AI non ha risposto. Riprova.", 0);
    } catch (e) {
      if (!controller.signal.aborted) failure = e instanceof ApiError ? e : new ApiError("Risposta interrotta. Riprova.", 0);
    }

    setAnswer(null);
    if (full.trim()) {
      const next: ChatMessage[] = [...asked, createMessage("system", stripEmoji(full), video.videoId)];
      setMessages(next);
      save(next);
    } else {
      // Nessuna risposta: la domanda torna nel campo, pronta da rimandare.
      setMessages(messages);
      setInput(question);
    }
    if (failure) {
      setError(failure);
      onError(failure);
    }
  };

  const onTimestamp = (e: MouseEvent) => {
    const seconds = (e.target as Element).closest<HTMLElement>(".timestamp-link")?.dataset.seconds;
    if (seconds) void seekTo(video.videoId, Number(seconds));
  };

  const markdown = (message: Pick<ChatMessage, "sender" | "text">, streaming = false) =>
    message.sender === "system" ? (
      <StreamingMarkdown
        text={message.text}
        transcript={video.transcript}
        animateWords={streaming}
        streaming={streaming}
      />
    ) : (
      <ReactMarkdown remarkPlugins={[remarkGfm]} urlTransform={chatUrlTransform} components={markdownComponents}>
        {message.text}
      </ReactMarkdown>
    );

  return (
    <section className={`min-h-0 flex-1 flex-col ${active ? "flex" : "hidden"}`}>
      <div
        ref={scrollRef}
        onClick={onTimestamp}
        onScroll={(e) => {
          const el = e.currentTarget;
          atBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
        }}
        className="flex-1 space-y-4 overflow-y-auto px-4 py-2"
      >
        {!loaded && <Loader2 role="status" aria-label="Caricamento" size={18} className="mx-auto mt-6 animate-spin text-purple-500" />}
        {loaded && messages.length === 0 && !busy && (
          <div className="grid grid-cols-2 gap-2">
            {TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                title={tool.hint}
                onClick={() => void send(tool.prompt)}
                className="rounded-xl border border-gray-100 p-3 text-left transition-colors hover:border-purple-200 hover:bg-purple-50 focus-visible:outline-2 focus-visible:outline-purple-500 dark:border-zinc-800 dark:hover:border-purple-800 dark:hover:bg-purple-950"
              >
                <span className="block text-sm font-bold">{tool.label}</span>
                <span className="mt-0.5 block text-xs text-gray-500 dark:text-zinc-400">{tool.hint}</span>
              </button>
            ))}
          </div>
        )}
        {messages?.map((message, i) =>
          message.sender === "user" ? (
            <div key={message.id ?? i} className="resumari-msg-in-right flex justify-end">
              <div className={`${bubble} max-w-[85%] rounded-br-sm`}>{markdown(message)}</div>
            </div>
          ) : (
            <div key={message.id ?? i} className="resumari-msg-in">
              <div className={`${bubble} rounded-bl-sm`}>{markdown(message)}</div>
              <button
                type="button"
                title="Copia"
                aria-label="Copia la risposta"
                onClick={() => void navigator.clipboard.writeText(message.text)}
                className="mt-1 rounded-md p-1 text-gray-400 transition-all hover:bg-gray-100 hover:text-gray-600 dark:text-zinc-500 dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
              >
                <Copy size={13} />
              </button>
            </div>
          ),
        )}
        {busy && (
          <div aria-live="polite" className={`${bubble} resumari-msg-in rounded-bl-sm`}>
            {answer ? (
              markdown({ sender: "system", text: answer }, true)
            ) : (
              <span className="flex items-center gap-2 font-bold text-purple-700 dark:text-purple-300">
                <Loader2 size={14} className="animate-spin" /> Elaborazione in corso...
              </span>
            )}
          </div>
        )}
        {error && <ErrorNotice error={error} />}
      </div>

      <div className="shrink-0 px-4 pt-2 pb-4">
        {loaded && messages.length > 0 && (
          <div className="scrollbar-none mb-2 flex gap-1.5 overflow-x-auto">
            {TOOLS.map((tool) => (
              <button
                key={tool.id}
                type="button"
                title={tool.hint}
                disabled={busy}
                onClick={() => void send(tool.prompt)}
                className="shrink-0 rounded-full border border-gray-200 px-3 py-1 text-xs font-medium text-gray-600 transition-colors hover:border-purple-300 hover:text-purple-700 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-purple-700"
              >
                {tool.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-1 rounded-2xl border border-gray-200 bg-gray-50 p-1.5 transition-all focus-within:border-purple-300 focus-within:ring-2 focus-within:ring-purple-500/10 dark:border-zinc-700 dark:bg-zinc-800 dark:focus-within:border-purple-700">
          <textarea
            rows={1}
            value={input}
            disabled={!loaded}
            aria-label="Messaggio"
            placeholder="Chiedi qualcosa a Resumari..."
            title="Shift+Invio per andare a capo"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              const action = enterKeyAction(e.nativeEvent, busy);
              if (action === "default") return;
              e.preventDefault();
              if (action === "send") void send(input);
            }}
            className="field-sizing-content max-h-32 flex-1 resize-none bg-transparent px-2.5 py-1.5 text-sm font-medium focus:outline-none"
          />
          <button
            type="button"
            onClick={() => (busy ? abortRef.current?.abort() : void send(input))}
            disabled={!busy && !input.trim()}
            aria-label={busy ? "Interrompi risposta" : "Invia"}
            className={`flex size-8 shrink-0 items-center justify-center rounded-lg transition-all ${
              busy
                ? "bg-red-500 text-white"
                : input.trim()
                  ? "bg-gray-900 text-white hover:scale-105 active:scale-95 dark:bg-zinc-100 dark:text-zinc-900"
                  : "bg-gray-200 text-gray-400 dark:bg-zinc-700 dark:text-zinc-500"
            }`}
          >
            {busy ? <Square size={14} className="fill-current" /> : <Send size={16} />}
          </button>
        </div>
        <p className="mt-1.5 text-center text-[11px] text-gray-400 dark:text-zinc-500">Ogni richiesta usa {CREDIT_COSTS.chat} credito</p>
      </div>
    </section>
  );
}
