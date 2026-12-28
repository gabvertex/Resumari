"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FEATURE_SLUGS } from "@/lib/features-detail";
import Logo3D from "./logo3d/Logo3D";
import type { Act } from "./logo3d/acts";

const steps: { act: Act; title: string; description: string }[] = [
  {
    act: "link",
    title: "Incolla il link",
    description: "Va bene un video YouTube o un intero canale. In chat puoi caricare anche un PDF o un file TXT.",
  },
  {
    act: "transcribe",
    title: "Resumari trascrive",
    description: "Tutto il parlato diventa testo, con il minuto accanto a ogni passaggio.",
  },
  {
    act: "keypoints",
    title: "Hai i punti chiave",
    description: "Leggi il riassunto in italiano. Se un punto ti interessa, tocca il minuto e il video parte da lì.",
  },
];

// Stesso ordine di FEATURE_SLUGS, da cui arrivano i link alle pagine di dettaglio.
const features: { act: Act; title: string; description: string }[] = [
  {
    act: "video",
    title: "Video YouTube",
    description: "Ottieni un riassunto chiaro, con i minuti che ti portano al momento esatto del video.",
  },
  {
    act: "files",
    title: "File e foto",
    description: "Carica un PDF o un file TXT, oppure allega un'immagine in chat: Resumari ne estrae le informazioni chiave.",
  },
  {
    act: "agent",
    title: "Agente AI",
    description: "Fai domande sul contenuto e approfondisci solo i passaggi che ti servono.",
  },
  {
    act: "custom",
    title: "Riassunti su misura",
    description: "Scegli lunghezza, livello di dettaglio e argomento su cui concentrarti.",
  },
  {
    act: "languages",
    title: "Altre lingue",
    description: "Fai domande in italiano su video in altre lingue e chiedi il riassunto nella lingua che preferisci.",
  },
  {
    act: "export",
    title: "Esportazione",
    description: "Salva le conversazioni in TXT, JSON o Markdown, anche direttamente in una cartella del computer.",
  },
];

/** "Come funziona" e "Funzionalità": il logo resta fermo accanto e recita la parte del testo. */
export default function LogoStory() {
  const textRef = useRef<HTMLDivElement>(null);
  // Indice del passo sullo schermo; oltre l'ultimo ci sono le funzionalità.
  const [scene, setScene] = useState(0);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const parts = [...textRef.current!.querySelectorAll("[data-scene]")];
    // Una fascia a metà schermo, più bassa della distanza tra due testi: ne tocca uno alla volta.
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.findLast((e) => e.isIntersecting);
        if (entry) setScene(parts.indexOf(entry.target));
      },
      { rootMargin: "-45% 0px -35% 0px" },
    );
    parts.forEach((part) => observer.observe(part));
    return () => observer.disconnect();
  }, []);

  const inFeatures = scene >= steps.length;

  return (
    <div className="relative w-full overflow-x-clip bg-[#170b2e] text-[#f6f0ff]">
      <div className="mx-auto max-w-7xl min-[1920px]:max-w-[1680px] lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-x-12 lg:px-6">
        <div className="sticky top-0 z-10 h-[50svh] overflow-hidden bg-[#170b2e] pt-20 lg:order-2 lg:h-svh lg:overflow-visible lg:bg-transparent lg:py-20">
          <Logo3D act={inFeatures ? features[selected].act : steps[scene].act} className="h-full" />
        </div>

        <div ref={textRef} className="px-6 lg:px-0">
          <section id="steps" aria-labelledby="steps-title" className="scroll-mt-[50svh] lg:scroll-mt-0">
            <h2 id="steps-title" className="pt-8 text-4xl font-black tracking-tight text-balance md:text-5xl lg:pt-[22svh]">
              Come funziona Resumari
            </h2>
            <ol>
              {steps.map((step, index) => (
                <li
                  key={step.act}
                  className={`flex min-h-[55svh] items-center motion-reduce:min-h-0 motion-reduce:py-8 ${index === 0 ? "lg:min-h-[45svh]" : "lg:min-h-[80svh]"}`}
                >
                  <div data-scene className="grid grid-cols-[2.5rem_1fr] lg:grid-cols-[3.5rem_1fr]">
                    <span
                      aria-hidden
                      className={`text-3xl font-black tabular-nums transition-colors duration-500 lg:text-4xl ${scene === index ? "text-[#d08bff]" : "text-[#8a6fb8]"}`}
                    >
                      {index + 1}
                    </span>
                    <div>
                      <h3
                        className={`text-3xl font-black tracking-tight transition-colors duration-500 lg:text-4xl ${scene === index ? "" : "text-[#a995cc]"}`}
                      >
                        {step.title}
                      </h3>
                      <p className="mt-3 max-w-md text-lg leading-relaxed text-[#c9b8e6]">{step.description}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section
            id="features"
            aria-labelledby="features-title"
            className="flex scroll-mt-[50svh] flex-col justify-center pt-8 pb-20 lg:min-h-svh lg:scroll-mt-0 lg:py-24"
          >
            <h2 id="features-title" className="text-4xl font-black tracking-tight text-balance md:text-5xl">
              Cosa puoi farci
            </h2>
            <ul data-scene className="mt-6 lg:mt-8">
              {features.map((feature, index) => {
                const open = selected === index;
                return (
                  <li key={feature.act} className="border-t border-[#3a2360] last:border-b">
                    <h3>
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-controls={`feature-${feature.act}`}
                        onClick={() => setSelected(index)}
                        className={`w-full cursor-pointer py-3.5 text-left text-xl font-black tracking-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d08bff] lg:text-2xl ${open ? "" : "text-[#a995cc] hover:text-[#f6f0ff]"}`}
                      >
                        {feature.title}
                      </button>
                    </h3>
                    <div
                      id={`feature-${feature.act}`}
                      inert={!open}
                      className={`grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
                    >
                      <div className="overflow-hidden">
                        <p className="max-w-md leading-relaxed text-[#c9b8e6]">{feature.description}</p>
                        <Link
                          href={`/features/${FEATURE_SLUGS[index]}`}
                          className="mt-2 mb-5 inline-block py-1 font-bold text-[#d9a8ff] underline decoration-[#8b5cc9] underline-offset-4 hover:decoration-current"
                        >
                          Vedi i dettagli<span className="sr-only"> su {feature.title}</span>
                        </Link>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
