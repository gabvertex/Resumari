import { Lock } from "lucide-react";
import { SITE, type ApiError } from "./api";

export function ErrorNotice({ error }: { error: ApiError }) {
  if (!error.outOfCredits) {
    return (
      <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:border-red-900 dark:bg-red-950 dark:text-red-400">
        {error.message}
      </p>
    );
  }
  return (
    <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900 dark:bg-amber-950/40">
      <p className="flex items-center gap-2 text-sm font-bold text-amber-800 dark:text-amber-300">
        <Lock size={15} /> Limite del piano raggiunto
      </p>
      <p className="mt-1 mb-3 text-xs text-amber-700 dark:text-amber-400">{error.message}</p>
      <a href={`${SITE}/#pricing`} target="_blank" className="inline-block rounded-xl bg-purple-600 px-3 py-2 text-xs font-black text-white transition-all hover:bg-purple-700">
        Aggiorna piano
      </a>
    </div>
  );
}
