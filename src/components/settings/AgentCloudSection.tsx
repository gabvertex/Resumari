"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Bot, CheckCircle2, ExternalLink, Loader2 } from "lucide-react";
import { readStoredToken } from "@/lib/session";

type Status = { connected: boolean; email: string | null; granted: boolean };
type Notice = { type: "success" | "error"; text: string } | null;

/** Esito del ritorno da AgentCloud (`/settings?agentcloud=…`). */
const RESULT_MESSAGES: Record<string, Notice> = {
  connected: { type: "success", text: "AgentCloud collegato. In chat trovi “Passa a un agente” sotto ogni risposta." },
  denied: { type: "error", text: "Collegamento annullato: non hai dato il consenso su AgentCloud." },
  expired: { type: "error", text: "Il collegamento è scaduto. Riprova da questa pagina." },
  error: { type: "error", text: "AgentCloud non ha completato il collegamento. Riprova tra qualche minuto." },
};

const BUTTON =
  "shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border border-gray-200 dark:border-zinc-700 text-gray-600 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-800 transition-colors disabled:opacity-50";

/** Impostazioni → AgentCloud: i due versi del collegamento, ognuno con il suo Scollega. */
export default function AgentCloudSection() {
  const [status, setStatus] = useState<Status | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  const request = useCallback(async (path: string, method: string) => {
    const token = readStoredToken();
    const res = await fetch(`/api/agentcloud${path}`, {
      method,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "AgentCloud non è disponibile. Riprova.");
    return data;
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("agentcloud");
    if (result) {
      params.delete("agentcloud");
      const query = params.toString();
      window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}#agentcloud`);
    }
    request("", "GET")
      .then((data) => {
        setStatus(data);
        if (result) setNotice(RESULT_MESSAGES[result] ?? RESULT_MESSAGES.error);
      })
      .catch((e: Error) => setNotice({ type: "error", text: e.message }))
      .finally(() => setLoading(false));
  }, [request]);

  const run = async (name: string, action: () => Promise<void>) => {
    setBusy(name);
    setNotice(null);
    try {
      await action();
    } catch (e) {
      setNotice({ type: "error", text: e instanceof Error ? e.message : "Operazione non riuscita. Riprova." });
    }
    setBusy(null);
  };

  const connect = () =>
    run("connect", async () => {
      window.location.href = (await request("/connect", "POST")).url;
    });

  const disconnect = (direction: "agents" | "access") =>
    run(direction, async () => {
      const { revoked } = await request(`?direction=${direction}`, "DELETE");
      setStatus((s) => s && (direction === "agents" ? { ...s, connected: false, email: null } : { ...s, granted: false }));
      setNotice(
        revoked
          ? { type: "success", text: "Collegamento rimosso." }
          : { type: "error", text: "Rimosso da Resumari, ma AgentCloud non ha risposto: elimina lì la chiave “Resumari” dalle chiavi API del tuo account." },
      );
    });

  return (
    <div id="agentcloud" className="scroll-mt-24">
      <h2 className="text-xs font-black text-gray-400 dark:text-zinc-500 uppercase tracking-widest mb-4">AgentCloud</h2>
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-gray-100 dark:border-zinc-800 p-5">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-zinc-800 flex items-center justify-center text-gray-600 dark:text-zinc-300 shrink-0">
            <Bot size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-gray-900 dark:text-zinc-100 text-sm">Agenti di AgentCloud</p>
            <p className="text-xs text-gray-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
              Passa una risposta della chat a un agente, per esempio al Copywriter per farne una
              newsletter. Inviamo ad AgentCloud solo il testo che scegli. Ogni servizio usa i propri crediti.
            </p>
          </div>
        </div>

        {notice && (
          <div
            role="status"
            className={`mt-4 flex items-start gap-2 rounded-xl px-3 py-2.5 text-sm ${
              notice.type === "success"
                ? "bg-green-50 text-green-800 dark:bg-green-500/10 dark:text-green-300"
                : "bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300"
            }`}
          >
            {notice.type === "success" ? <CheckCircle2 size={16} className="mt-0.5 shrink-0" /> : <AlertCircle size={16} className="mt-0.5 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}

        {loading ? (
          <div className="mt-4 h-24 rounded-xl bg-gray-50 dark:bg-zinc-800 animate-pulse" aria-hidden="true" />
        ) : status && (
          <ul className="mt-4 divide-y divide-gray-100 dark:divide-zinc-800 rounded-xl border border-gray-100 dark:border-zinc-800">
            <li className="flex items-center gap-3 px-3 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-gray-900 dark:text-zinc-100">Usa gli agenti in Resumari</p>
                <p className="text-xs text-gray-500 dark:text-zinc-400 truncate">
                  {status.connected ? `Collegato${status.email ? ` come ${status.email}` : ""}` : "Non collegato"}
                </p>
              </div>
              {status.connected ? (
                <button onClick={() => disconnect("agents")} disabled={busy !== null} className={BUTTON}>
                  {busy === "agents" ? "Scollego…" : "Scollega"}
                </button>
              ) : (
                <button
                  onClick={connect}
                  disabled={busy !== null}
                  className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-gray-900 text-white dark:bg-white dark:text-zinc-900 hover:bg-gray-700 dark:hover:bg-zinc-200 transition-colors disabled:opacity-50"
                >
                  {busy === "connect" && <Loader2 size={16} className="animate-spin" />}
                  Collega AgentCloud
                </button>
              )}
            </li>
            <li className="flex items-center gap-3 px-3 py-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-gray-900 dark:text-zinc-100">Usa Resumari negli agenti</p>
                <p className="text-xs text-gray-500 dark:text-zinc-400">
                  {status.granted
                    ? "I tuoi agenti possono trascrivere video con i crediti di Resumari"
                    : "Si collega da AgentCloud, nella pagina Connetti app"}
                </p>
              </div>
              {status.granted ? (
                <button onClick={() => disconnect("access")} disabled={busy !== null} className={BUTTON}>
                  {busy === "access" ? "Scollego…" : "Scollega"}
                </button>
              ) : (
                <a href="https://www.agentcloud.agency/dashboard/connections" target="_blank" rel="noopener noreferrer" className={BUTTON}>
                  Apri AgentCloud <ExternalLink size={12} />
                </a>
              )}
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}
