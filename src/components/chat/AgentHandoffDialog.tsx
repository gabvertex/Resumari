"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import { readStoredToken } from "@/lib/session";

type Agent = { slug: string; name: string; owned: boolean };

async function api(path: string, init: RequestInit = {}) {
  const token = readStoredToken();
  const res = await fetch(`/api/agentcloud${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  });
  return { ok: res.ok, data: await res.json().catch(() => ({})) };
}

const FIELD =
  "mt-1.5 w-full rounded-xl border border-gray-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-sm font-normal text-gray-900 dark:text-zinc-100 outline-none focus:border-purple-400 disabled:opacity-60";
const PRIMARY =
  "flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-purple-600 text-white font-bold text-sm hover:bg-purple-700 transition-all disabled:opacity-50";

/** Passa una risposta della chat a un agente di AgentCloud e ne riporta la risposta. */
export default function AgentHandoffDialog({
  text,
  onClose,
  onReply,
}: {
  text: string;
  onClose: () => void;
  onReply: (agentName: string, instruction: string, reply: string) => void;
}) {
  const [agents, setAgents] = useState<Agent[] | null>(null);
  const [connected, setConnected] = useState(true);
  const [slug, setSlug] = useState("");
  const [instruction, setInstruction] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // `showModal` dà blocco del focus, Esc e sfondo inerte senza codice nostro.
    dialog.current?.showModal();
    api("/agents")
      .then(({ ok, data }) => {
        if (ok) {
          const list: Agent[] = data.agents;
          const copywriter = list.find((a) => a.slug === "copywriter");
          // L'elenco arriva con gli agenti attivi per primi: se il Copywriter non lo è, vale il primo attivo.
          setSlug((list[0]?.owned && !copywriter?.owned ? list[0] : copywriter ?? list[0])?.slug ?? "");
          setAgents(list);
        } else {
          setConnected(data.connected !== false);
          setError(data.connected === false ? null : data.message || "AgentCloud non ha risposto. Riprova tra poco.");
          setAgents([]);
        }
      })
      .catch(() => {
        setError("Errore di rete. Riprova.");
        setAgents([]);
      });
    return () => abort.current?.abort();
  }, []);

  const connect = async () => {
    setBusy(true);
    const { ok, data } = await api("/connect", { method: "POST" }).catch(() => ({ ok: false, data: {} as { url?: string } }));
    if (ok && data.url) {
      window.location.href = data.url;
      return;
    }
    setError("Collegamento non disponibile. Riprova.");
    setBusy(false);
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const agent = agents?.find((a) => a.slug === slug);
    if (!agent) return;
    setBusy(true);
    setError(null);
    const controller = new AbortController();
    abort.current = controller;
    try {
      const { ok, data } = await api("/agents", {
        method: "POST",
        body: JSON.stringify({ agent: slug, instruction, text }),
        signal: controller.signal,
      });
      if (ok) return onReply(agent.name, instruction.trim(), data.reply);
      if (data.connected === false) setConnected(false);
      setError(data.message || "L’agente non ha risposto. Riprova.");
    } catch {
      if (controller.signal.aborted) return;
      setError("Errore di rete. Riprova.");
    }
    setBusy(false);
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="handoff-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white dark:bg-zinc-900 p-6 shadow-2xl backdrop:bg-black/40"
    >
      <div className="flex items-start justify-between gap-4">
        <h3 id="handoff-title" className="text-base font-black text-gray-900 dark:text-zinc-100">
          Passa a un agente
        </h3>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label="Chiudi"
          className="p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-zinc-800 text-gray-400 dark:text-zinc-500"
        >
          <X size={16} />
        </button>
      </div>

      {agents === null ? (
        <p role="status" className="mt-5 flex items-center gap-2 text-sm text-gray-500 dark:text-zinc-400">
          <Loader2 size={16} className="animate-spin" /> Carico i tuoi agenti…
        </p>
      ) : !connected ? (
        <>
          <p className="mt-3 text-sm leading-relaxed text-gray-500 dark:text-zinc-400">
            {error ?? "Collega AgentCloud per far lavorare un agente su questa risposta: può farne una newsletter, dei post o un articolo."}
          </p>
          <button type="button" onClick={connect} disabled={busy} className={`${PRIMARY} mt-5 w-full`}>
            {busy && <Loader2 size={16} className="animate-spin" />} Collega AgentCloud
          </button>
        </>
      ) : (
        <form onSubmit={send} className="mt-4 space-y-4">
          {agents.length > 0 && (
            <>
              <label className="block text-sm font-bold text-gray-700 dark:text-zinc-200">
                Agente
                <select value={slug} onChange={(e) => setSlug(e.target.value)} disabled={busy} className={FIELD}>
                  {[true, false].map((owned) => {
                    const group = agents.filter((a) => a.owned === owned);
                    return group.length > 0 && (
                      <optgroup key={String(owned)} label={owned ? "I tuoi agenti" : "Altri agenti"}>
                        {group.map((a) => (
                          <option key={a.slug} value={a.slug}>{a.name}</option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </label>
              <label className="block text-sm font-bold text-gray-700 dark:text-zinc-200">
                Cosa deve fare
                <textarea
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                  required
                  maxLength={1000}
                  rows={3}
                  disabled={busy}
                  placeholder="Fanne una newsletter"
                  className={FIELD}
                />
              </label>
              <p className="text-xs text-gray-500 dark:text-zinc-400">
                Inviamo ad AgentCloud solo questa risposta e la tua richiesta. Usa i crediti di AgentCloud.
              </p>
            </>
          )}
          {error && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
          {agents.length > 0 && (
            <button type="submit" disabled={busy || !instruction.trim()} className={`${PRIMARY} w-full`}>
              {busy && <Loader2 size={16} className="animate-spin" />}
              {busy ? "L’agente sta lavorando…" : "Invia all’agente"}
            </button>
          )}
        </form>
      )}
    </dialog>
  );
}
