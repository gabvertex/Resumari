"use client";

import { useInView } from "framer-motion";
import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { featureDetails } from "@/lib/features-detail";
import Logo3D from "./logo3d/Logo3D";
import type { Act } from "./logo3d/acts";
import { pathAt, type Span } from "./logo3d/path";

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

// Dove cade l'occhio: a metà schermo, o a metà dello spazio sotto la scena sul telefono.
const readingLine = () => (window.innerWidth >= 1024 ? 0.53 : 0.72);

/** Secondi per leggere un testo con calma, più quelli per guardare la scena 3D che lo racconta. */
const readingTime = (text: string) => 3 + text.split(" ").length * 0.3;

/** "Come funziona" e "Funzionalità": il logo gira tra i testi, da un lato all'altro, e ne recita la parte. */
export default function LogoStory() {
  const textRef = useRef<HTMLDivElement>(null);
  // Indice del passo sullo schermo; oltre l'ultimo ci sono le funzionalità.
  const [scene, setScene] = useState(0);
  const [selected, setSelected] = useState(0);
  const [stopped, setStopped] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const listInView = useInView(listRef, { amount: 0.5 });

  useEffect(() => {
    const parts = [...textRef.current!.querySelectorAll("[data-scene]")];
    // Una fascia attorno alla riga di lettura, più bassa della distanza tra due testi: ne tocca uno alla volta.
    const line = readingLine() * 100;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.findLast((e) => e.isIntersecting);
        if (entry) setScene(parts.indexOf(entry.target));
      },
      { rootMargin: `-${line - 10}% 0px -${90 - line}% 0px` },
    );
    parts.forEach((part) => observer.observe(part));
    return () => observer.disconnect();
  }, []);

  // Un giro in più ogni volta che si sceglie una funzionalità.
  const spins = useRef(0);
  const select = (index: number) => {
    if (index !== selected) spins.current++;
    setSelected(index);
  };

  const track = useCallback(() => {
    // Uscendo dalla pagina i testi spariscono un attimo prima della scena.
    if (!textRef.current) return { progress: 0, spins: spins.current };
    const parts = [...textRef.current.querySelectorAll("[data-scene]")];
    const spans = parts.map((part): Span => {
      const { top, bottom } = part.getBoundingClientRect();
      return [top, bottom];
    });
    return { progress: pathAt(spans, window.innerHeight * readingLine()), spins: spins.current };
  }, []);

  const inFeatures = scene >= steps.length;
  // Le funzionalità si danno il cambio da sole, ma solo mentre qualcuno le guarda.
  const running = inFeatures && listInView && !stopped;

  return (
    <div className="relative w-full bg-white text-gray-900">
      {/* Sul telefono la scena sta sopra i testi; dal desktop occupa tutto lo schermo, dietro di loro. */}
      <div className="max-lg:contents lg:absolute lg:inset-0">
        <div className="pointer-events-none sticky top-0 z-10 h-[50svh] overflow-hidden bg-white pt-20 lg:h-svh lg:pt-0">
          <Logo3D
            act={inFeatures ? featureDetails[selected].act : steps[scene].act}
            track={track}
            side={scene % 2 === 0 ? "right" : "left"}
            className="h-full"
          />
        </div>
      </div>

      <div className="mx-auto max-w-7xl min-[1920px]:max-w-[1680px]">
        <div ref={textRef} className="px-6 lg:relative lg:z-10">
          <section id="steps" aria-labelledby="steps-title" className="scroll-mt-[50svh] lg:scroll-mt-0">
            <h2 id="steps-title" className="pt-8 text-4xl font-black tracking-tight text-balance md:text-5xl lg:w-1/2 lg:pt-[22svh] lg:pr-12">
              Come funziona Resumari
            </h2>
            <ol>
              {steps.map((step, index) => (
                <li
                  key={step.act}
                  className={`flex min-h-[55svh] items-center motion-reduce:min-h-0 motion-reduce:py-8 lg:w-1/2 ${index === 0 ? "lg:mb-[30svh] lg:min-h-[45svh]" : "lg:min-h-[100svh]"} ${index % 2 ? "lg:ml-auto lg:pl-12" : "lg:pr-12"}`}
                >
                  <div data-scene className="grid grid-cols-[2.5rem_1fr] lg:grid-cols-[3.5rem_1fr]">
                    <span
                      aria-hidden
                      className={`text-3xl font-black tabular-nums transition-colors duration-500 lg:text-4xl ${scene === index ? "text-purple-600" : "text-gray-400"}`}
                    >
                      {index + 1}
                    </span>
                    <div>
                      <h3
                        className={`text-3xl font-black tracking-tight transition-colors duration-500 lg:text-4xl ${scene === index ? "" : "text-gray-500"}`}
                      >
                        {step.title}
                      </h3>
                      <p className="mt-3 max-w-md text-lg leading-relaxed text-gray-600">{step.description}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section
            id="features"
            aria-labelledby="features-title"
            className="flex scroll-mt-[50svh] flex-col justify-center pt-8 pb-20 motion-safe:lg:mt-[25svh] lg:ml-auto lg:min-h-svh lg:w-1/2 lg:scroll-mt-0 lg:py-24 lg:pl-12"
          >
            <div data-scene>
              <div className="flex items-center justify-between gap-4">
                <h2 id="features-title" className="text-4xl font-black tracking-tight text-balance md:text-5xl">
                  Cosa puoi farci
                </h2>
                <button
                  type="button"
                  onClick={() => setStopped(!stopped)}
                  aria-label={stopped ? "Riprendi lo scorrimento automatico" : "Ferma lo scorrimento automatico"}
                  className="shrink-0 cursor-pointer rounded-full p-3 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-purple-600 motion-reduce:hidden"
                >
                  {stopped ? <Play size={18} fill="currentColor" /> : <Pause size={18} fill="currentColor" />}
                </button>
              </div>
              <ul ref={listRef} className="mt-6 lg:mt-8">
                {featureDetails.map((feature, index) => {
                  const open = selected === index;
                  return (
                    <li key={feature.act} className="relative border-t border-gray-200 last:border-b">
                      <h3>
                        <button
                          type="button"
                          aria-expanded={open}
                          aria-controls={`feature-${feature.act}`}
                          onClick={() => select(index)}
                          className={`w-full cursor-pointer py-3.5 text-left text-xl font-black tracking-tight transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600 lg:text-2xl ${open ? "" : "text-gray-500 hover:text-gray-900"}`}
                        >
                          {feature.title}
                        </button>
                      </h3>
                      <div
                        id={`feature-${feature.act}`}
                        inert={!open}
                        className={`peer grid transition-[grid-template-rows,opacity] duration-300 motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0"}`}
                      >
                        <div className="overflow-hidden">
                          <p className="max-w-md leading-relaxed text-gray-600">{feature.shortDesc}</p>
                          <Link
                            href={`/features/${feature.slug}`}
                            className="mt-2 mb-5 inline-block py-1 font-bold text-purple-700 underline decoration-purple-300 underline-offset-4 hover:decoration-current"
                          >
                            Vedi i dettagli<span className="sr-only"> su {feature.title}</span>
                          </Link>
                        </div>
                      </div>
                      {/* Quando è piena si passa al punto dopo. Aspetta chi ha il mouse o il fuoco sul testo aperto. */}
                      {open && (
                        <span
                          aria-hidden
                          onAnimationEnd={() => select((index + 1) % featureDetails.length)}
                          style={{
                            animationDuration: `${readingTime(feature.shortDesc)}s`,
                            animationPlayState: running ? undefined : "paused",
                          }}
                          className="absolute inset-x-0 -bottom-px h-0.5 origin-left animate-[reading-bar_linear_both] bg-purple-600 peer-focus-within:[animation-play-state:paused] peer-hover:[animation-play-state:paused] motion-reduce:hidden"
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
