"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Act } from "./acts";
import type { LogoScene, Track } from "./scene";

interface Logo3DProps {
  act?: Act;
  /** Letta a ogni fotogramma: deve restare la stessa funzione. */
  track: Track;
  /** Lato dell'immagine di riserva; il modello 3D si sposta da solo con `track`. */
  side: "left" | "right";
  className?: string;
}

/**
 * Il logo in 3D. Finché la scena non è pronta, e per sempre se manca WebGL o
 * sono attive le animazioni ridotte, resta un'immagine dello stesso modello.
 */
export default function Logo3D({ act, track, side, className = "" }: Logo3DProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const sceneRef = useRef<LogoScene>(undefined);
  const actRef = useRef(act);

  useEffect(() => {
    actRef.current = act;
    sceneRef.current?.show(act);
  }, [act]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let scene: LogoScene | undefined;
    let loading = false;
    let visible = false;
    let cancelled = false;

    const load = async () => {
      try {
        // Le scritte delle scene sono disegnate su canvas: serve il font già caricato.
        const [{ createLogoScene }] = await Promise.all([import("./scene"), document.fonts.load("800 40px Inter")]);
        if (cancelled) return;
        const created = await createLogoScene(canvas, track);
        if (cancelled) return created.dispose();
        scene = sceneRef.current = created;
        scene.show(actRef.current);
        scene.setRunning(visible);
        setReady(true);
      } catch (error) {
        console.warn("Logo 3D non disponibile, resta l'immagine:", error);
      }
    };
    // Si scarica poco prima di arrivarci e si ferma fuori schermo.
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || loading) return;
        loading = true;
        void load();
      },
      { rootMargin: "600px" },
    );
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      scene?.setRunning(visible);
    });
    near.observe(canvas);
    onScreen.observe(canvas);
    const onContextLost = () => setReady(false);
    canvas.addEventListener("webglcontextlost", onContextLost);

    return () => {
      cancelled = true;
      near.disconnect();
      onScreen.disconnect();
      canvas.removeEventListener("webglcontextlost", onContextLost);
      scene?.dispose();
      sceneRef.current = undefined;
    };
  }, [track]);

  return (
    <div className={`relative ${className}`}>
      <div className={`absolute inset-y-0 left-0 w-full lg:w-1/2 ${side === "right" ? "lg:translate-x-full" : ""}`}>
        <Image
          src="/logo-plastilina.webp"
          alt=""
          fill
          sizes="(min-width: 1024px) 50vw, 90vw"
          className={`object-contain transition-opacity duration-500 ${ready ? "opacity-0" : ""}`}
        />
      </div>
      <canvas
        ref={canvasRef}
        aria-hidden
        className={`absolute inset-0 size-full transition-opacity duration-500 ${ready ? "" : "opacity-0"}`}
      />
    </div>
  );
}
