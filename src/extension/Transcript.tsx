import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { formatTimestamp, groupTranscript } from "@/lib/timestamps";
import type { Video } from "./api";
import { playerTime, seekTo } from "./youtube-tab";

const SEGMENT_SECONDS = 10;

export default function Transcript({ video, active }: { video: Video; active: boolean }) {
  const lines = useMemo(() => groupTranscript(video.transcript ?? [], SEGMENT_SECONDS), [video.transcript]);
  const [time, setTime] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const listRef = useRef<HTMLOListElement>(null);
  const hovering = useRef(false);

  useEffect(() => {
    if (!active) return;
    const timer = setInterval(() => void playerTime(video.videoId).then(setTime), 1000);
    return () => clearInterval(timer);
  }, [active, video.videoId]);

  const current = time === null ? -1 : lines.findLastIndex((line) => line.time <= time);

  // Segue il video, ma non strappa la pagina a chi sta leggendo altrove.
  useEffect(() => {
    if (current < 0 || hovering.current) return;
    listRef.current?.children[current]?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [current]);

  const copy = async () => {
    await navigator.clipboard.writeText(lines.map((l) => `[${formatTimestamp(l.time)}] ${l.text}`).join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section className={`mx-4 mb-4 min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-gray-100 dark:border-zinc-800 ${active ? "flex" : "hidden"}`}>
      <div className="flex shrink-0 items-center justify-between border-b border-gray-100 bg-gray-50 px-4 py-2 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-xs font-bold text-purple-600 dark:text-purple-400">Trascrizione</h2>
        <button type="button" onClick={copy} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-medium text-gray-600 transition-colors hover:bg-gray-200/70 dark:text-zinc-300 dark:hover:bg-zinc-800">
          {copied ? <Check size={13} /> : <Copy size={13} />}
          {copied ? "Copiata" : "Copia"}
        </button>
      </div>
      <ol
        ref={listRef}
        onMouseEnter={() => (hovering.current = true)}
        onMouseLeave={() => (hovering.current = false)}
        className="flex-1 space-y-1 overflow-y-auto p-3"
      >
        {lines.map((line, i) => (
          <li
            key={line.time}
            aria-current={i === current ? "true" : undefined}
            className={`flex gap-2 rounded-lg px-1.5 py-1 text-[13px] leading-relaxed transition-colors ${
              i === current
                ? "bg-purple-50 font-semibold ring-1 ring-purple-200 dark:bg-purple-950/50 dark:ring-purple-800"
                : "text-gray-600 dark:text-zinc-400"
            }`}
          >
            <button
              type="button"
              onClick={() => void seekTo(video.videoId, line.time)}
              title="Vai a questo punto del video"
              className="h-fit shrink-0 rounded bg-purple-50 px-1 font-mono text-xs leading-5 font-bold text-purple-600 transition-colors hover:bg-purple-100 dark:bg-purple-950/60 dark:text-purple-400 dark:hover:bg-purple-900/50"
            >
              {formatTimestamp(line.time)}
            </button>
            <span>{line.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
