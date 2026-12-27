import type { Components } from "react-markdown";
import { alignTimestampsInMarkdown, type TimedSegment } from "@/lib/timestamps";

// Rendering dei messaggi della chat, condiviso con il pannello dell'estensione Chrome.

/** Toglie emoji e sequenze ZWJ dalle risposte AI (la chat resta testuale). */
export const stripEmoji = (text: string) =>
  text.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "");

/**
 * Converte una stringa di tempo (es: "1:23" o "1:02:34") in secondi totali
 */
function parseTimeToSeconds(timeStr: string) {
  const parts = timeStr.split(":").map(Number);
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 0;
}

/**
 * Prepara il testo di un messaggio AI per il rendering.
 *
 * I timestamp che il modello scrive sono quasi sempre inventati (i secondi non
 * erano nel contesto), quindi prima vengono riallineati alla trascrizione reale
 * del video: il tempo mostrato è quello in cui il video dice davvero quel
 * contenuto, e i timestamp non verificabili vengono tolti invece di produrre
 * link che portano nel posto sbagliato. Poi i timestamp superstiti diventano
 * link markdown con schema `timestamp:` e il componente `a` di ReactMarkdown li
 * rende come bottoni `.timestamp-link`.
 *
 * Nel link finisce **solo il secondaggio**: l'etichetta che il modello ha
 * inventato resta nel testo per l'allineamento, ma non viene mostrata.
 */
export function linkifyTimestampsForMarkdown(text: string, transcript?: TimedSegment[] | null): string {
  if (!text) return text;
  const aligned = alignTimestampsInMarkdown(text, transcript ?? null);
  return aligned.replace(
    /\[(\d{1,3}:\d{2}(?::\d{2})?)[^\]]*?\]/g,
    (_match, time) => `[${time}](timestamp:${parseTimeToSeconds(time)})`,
  );
}

/**
 * Componenti personalizzati per il rendering di ReactMarkdown
 */
export const markdownComponents: Components = {
  code: ({ className, children, ...props }: any) => {
    const isInline = !className;
    if (isInline) {
      return <code className="bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-300 px-1.5 py-0.5 rounded-md text-xs font-mono" {...props}>{children}</code>;
    }
    return (
      <pre className="bg-gray-900 dark:bg-zinc-900 dark:border dark:border-zinc-700/50 text-gray-100 rounded-xl p-4 my-3 overflow-x-auto text-sm font-mono leading-relaxed">
        <code className={className} {...props}>{children}</code>
      </pre>
    );
  },
  // Link `timestamp:<secondi>` generati da linkifyTimestampsForMarkdown:
  // bottoni viola cliccabili che spostano la preview (stesso handler
  // documentale dei vecchi .timestamp-link). Mostrano solo il secondaggio.
  // Gli altri link restano anchor.
  a: ({ href, children, ...props }: any) => {
    if (href && String(href).startsWith("timestamp:")) {
      const seconds = parseInt(String(href).slice("timestamp:".length), 10) || 0;
      return (
        <button
          type="button"
          data-seconds={seconds}
          title={`Vai al secondo ${seconds} del video`}
          className="timestamp-link scroll-my-8 bg-purple-50 dark:bg-purple-950/60 border border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 px-1.5 py-0.5 rounded-md font-mono font-bold hover:bg-purple-100 dark:hover:bg-purple-900/50 transition-colors cursor-pointer inline-flex items-center gap-1"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="currentColor" className="text-purple-500 dark:text-purple-400 shrink-0"><path d="m7 4 12 8-12 8V4z" /></svg>
          {children}
        </button>
      );
    }
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="text-purple-600 dark:text-purple-400 underline hover:text-purple-800 dark:hover:text-purple-300" {...props}>{children}</a>
    );
  },
  ul: ({ children, ...props }: any) => <ul className="list-disc pl-5 my-2.5 space-y-1.5" {...props}>{children}</ul>,
  ol: ({ children, ...props }: any) => <ol className="list-decimal pl-5 my-2.5 space-y-1.5" {...props}>{children}</ol>,
  li: ({ children, ...props }: any) => <li className="text-gray-800 dark:text-zinc-200 leading-relaxed" {...props}>{children}</li>,
  p: ({ children, ...props }: any) => <p className="mb-2.5 last:mb-0 leading-relaxed" {...props}>{children}</p>,
  h1: ({ children, ...props }: any) => <h1 className="text-xl font-black mt-4 mb-2 text-gray-900 dark:text-zinc-50 leading-tight" {...props}>{children}</h1>,
  h2: ({ children, ...props }: any) => <h2 className="text-lg font-black mt-4 mb-2 text-gray-900 dark:text-zinc-50 leading-snug" {...props}>{children}</h2>,
  h3: ({ children, ...props }: any) => <h3 className="text-base font-bold mt-3 mb-1.5 text-gray-900 dark:text-zinc-100 leading-snug" {...props}>{children}</h3>,
  h4: ({ children, ...props }: any) => <h4 className="text-sm font-bold mt-3 mb-1 text-gray-900 dark:text-zinc-100" {...props}>{children}</h4>,
  blockquote: ({ children, ...props }: any) => <blockquote className="border-l-4 border-purple-300 dark:border-purple-700 pl-3 my-2.5 italic text-gray-600 dark:text-zinc-400" {...props}>{children}</blockquote>,
  strong: ({ children, ...props }: any) => <strong className="font-bold text-gray-900 dark:text-zinc-100" {...props}>{children}</strong>,
  em: ({ children, ...props }: any) => <em className="italic" {...props}>{children}</em>,
};
