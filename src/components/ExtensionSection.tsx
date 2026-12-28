import Image from "next/image";
import Link from "next/link";
import { FileText, Library, MessageSquare, Play } from "lucide-react";
import { EXTENSION_URL } from "@/lib/extension";
import AddToChromeButton from "./AddToChromeButton";

const lines = [
  { time: "0:00", text: "Oggi vediamo come funziona la memoria." },
  { time: "0:14", text: "Già dopo un giorno abbiamo perso una parte di quello che abbiamo studiato." },
  { time: "0:31", text: "Questa è la curva dell’oblio.", current: true },
  { time: "0:48", text: "Ripassare a distanza di giorni la rallenta." },
];

/** Disegno di YouTube con il bottone e il pannello dell'estensione: stessi colori e testi di quelli veri. */
function Preview() {
  return (
    <div
      role="img"
      aria-label="Una lezione su YouTube con il bottone Trascrivi sotto al video e, di fianco, il pannello di Resumari con la trascrizione."
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl shadow-purple-500/10 select-none sm:grid sm:grid-cols-[1.35fr_1fr]"
    >
      <div className="p-4">
        <div className="relative aspect-video overflow-hidden rounded-xl bg-[#24453b]">
          <svg viewBox="0 0 320 180" fill="none" strokeLinecap="round" strokeLinejoin="round" className="h-full w-full">
            <path d="M52 30v112h222" stroke="#e9efe9" strokeOpacity=".7" strokeWidth="2.5" />
            <path d="M54 40c14 58 48 82 214 88" stroke="#e9efe9" strokeWidth="3.5" />
            <path d="M54 40c10 22 20 33 32 40V44c18 24 34 34 54 40V48c30 20 70 30 128 33" stroke="#f6c453" strokeWidth="2.5" strokeDasharray="1 6" />
          </svg>
          <div className="absolute inset-x-0 bottom-0 h-1 bg-white/30">
            <div className="h-full w-[34%] bg-red-600" />
          </div>
          <Play size={16} fill="currentColor" className="absolute bottom-3 left-3 text-white" />
        </div>
        <p className="mt-3 text-sm font-bold text-gray-900">Perché dimentichiamo quello che studiamo</p>
        <div className="mt-3 flex items-center gap-2">
          <span className="size-8 shrink-0 rounded-full bg-gray-200" />
          <span className="h-2.5 w-16 rounded-full bg-gray-200" />
          <span className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full border border-purple-600/40 bg-gray-100 px-4 text-sm font-medium text-gray-950 shadow-[0_0_12px_rgba(147,51,234,0.35)]">
            <Image src="/resumari.png" alt="" width={24} height={24} className="size-6" />
            Trascrivi
          </span>
        </div>
      </div>

      <div className="border-t border-gray-200 p-4 sm:border-t-0 sm:border-l">
        <div className="flex items-center gap-2">
          <Image src="/resumari.png" alt="" width={28} height={28} className="size-7" />
          <span className="font-black tracking-tight text-gray-900">Resumari</span>
        </div>
        <div className="mt-3 flex gap-1 rounded-2xl bg-gray-100 p-1 text-xs font-bold text-gray-500">
          <span className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-white py-2 text-gray-900 shadow-sm">
            <FileText size={14} /> Trascrizione
          </span>
          <span className="flex items-center px-3"><MessageSquare size={14} /></span>
          <span className="flex items-center px-3"><Library size={14} /></span>
        </div>
        <div className="mt-3 space-y-1">
          {lines.map(({ time, text, current }) => (
            <p
              key={time}
              className={`flex gap-2 rounded-lg px-1.5 py-1 text-[13px] leading-relaxed ${current ? "bg-purple-50 font-semibold text-gray-900 ring-1 ring-purple-200" : "text-gray-600"}`}
            >
              <span className="h-fit w-9 shrink-0 rounded bg-purple-50 text-center font-mono text-xs leading-5 font-bold text-purple-600">{time}</span>
              {text}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ExtensionSection() {
  return (
    <section id="extension" aria-labelledby="extension-title" className="scroll-mt-20 bg-white px-6 py-16 text-gray-900 lg:py-24">
      <div className="mx-auto grid max-w-7xl items-center gap-12 min-[1920px]:max-w-[1680px] lg:grid-cols-[2fr_3fr] lg:gap-16">
        <div>
          <h2 id="extension-title" className="text-4xl font-black tracking-tight text-balance md:text-5xl">
            {EXTENSION_URL ? "Resumari dentro YouTube" : "Presto anche dentro YouTube"}
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-gray-600">
            Con l’estensione per Chrome premi Trascrivi sotto al video e leggi il testo di fianco, senza cambiare scheda.
            Nello stesso pannello fai domande e ritrovi i video già trascritti.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <AddToChromeButton placeholder />
            <Link
              href="/docs#estensione"
              className="py-1 font-bold text-purple-700 underline decoration-purple-300 underline-offset-4 hover:decoration-current"
            >
              Come funziona l’estensione
            </Link>
          </div>
        </div>
        <Preview />
      </div>
    </section>
  );
}
