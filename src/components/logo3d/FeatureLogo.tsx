"use client";

import Logo3D from "./Logo3D";
import type { Act } from "./acts";

// Nelle pagine interne il logo resta a destra del testo, senza girare con lo scorrimento.
const still = () => ({ progress: 0, spins: 0 });

/** Accanto al testo sullo schermo grande (e lo segue), sotto sul telefono. Il contenitore deve essere `relative`. */
export default function FeatureLogo({ act }: { act?: Act }) {
  return (
    <div className="pointer-events-none lg:absolute lg:inset-0">
      <Logo3D act={act} track={still} side="right" className="h-[46svh] lg:sticky lg:top-0 lg:h-svh" />
    </div>
  );
}
