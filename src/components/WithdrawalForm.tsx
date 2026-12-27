"use client";

import { useState } from "react";
import { notifySupport } from "@/lib/email";

const input =
  "w-full px-5 py-3 rounded-xl border border-gray-200 dark:border-zinc-700 dark:bg-zinc-950 dark:text-gray-100 focus:border-purple-500 focus:ring-2 focus:ring-purple-100 dark:focus:ring-purple-900/40 outline-none transition-all";
const label = "block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2";
const primary =
  "flex-1 py-3 px-5 bg-linear-to-r from-purple-600 to-red-600 text-white font-bold rounded-xl disabled:opacity-50";
const secondary =
  "flex-1 py-3 px-5 rounded-xl font-bold border border-gray-200 dark:border-zinc-700 text-gray-700 dark:text-zinc-300 disabled:opacity-50";

/** Recesso in due passaggi, come chiede la legge: dichiarazione, poi conferma. */
export default function WithdrawalForm() {
  const [form, setForm] = useState({ nome: "", account: "", email: "" });
  const [step, setStep] = useState<"form" | "confirm" | "sending">("form");
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState("");

  const change = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const send = async () => {
    setStep("sending");
    setError("");
    try {
      const response = await fetch("/api/recesso", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setReceipt(data.ricevuta);
      void notifySupport(`RECESSO da gestire: ${form.account}`, {
        email: form.email || form.account,
        da_fare:
          "Rispondi a questa email con la ricevuta. Entro 14 giorni, su Stripe: controlla che l'acquisto sia di quell'account e recente, rimborsa e chiudi l'abbonamento.",
        ricevuta: data.ricevuta,
      });
    } catch (err) {
      setError((err instanceof Error && err.message) || "Errore di rete. Riprova.");
      setStep("confirm");
    }
  };

  if (receipt) {
    return (
      <div role="status" className="space-y-5">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Recesso ricevuto</h2>
        <p>
          La richiesta è registrata. Scarica la ricevuta e conservala: per il rimborso ti scriviamo a{" "}
          <strong className="break-all">{form.email || form.account}</strong>.
        </p>
        <pre className="whitespace-pre-wrap break-words text-sm font-sans p-4 rounded-xl border border-gray-200 dark:border-zinc-700">
          {receipt}
        </pre>
        <a
          href={`data:text/plain;charset=utf-8,${encodeURIComponent(receipt)}`}
          download="ricevuta-recesso-resumari.txt"
          className={`${secondary} inline-block text-center`}
        >
          Scarica la ricevuta
        </a>
      </div>
    );
  }

  if (step !== "form") {
    return (
      <div className="space-y-5">
        <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">Controlla e conferma</h2>
        <p>
          Io, <strong>{form.nome}</strong>, recedo dal contratto relativo all&apos;abbonamento a Resumari
          dell&apos;account <strong className="break-all">{form.account}</strong>. Per il rimborso scrivetemi a{" "}
          <strong className="break-all">{form.email || form.account}</strong>.
        </p>
        {error && <p role="alert" className="text-sm font-bold text-red-600 dark:text-red-400">{error}</p>}
        <div className="flex flex-col sm:flex-row gap-3">
          <button type="button" disabled={step === "sending"} onClick={() => setStep("form")} className={secondary}>
            Modifica
          </button>
          <button type="button" disabled={step === "sending"} onClick={send} className={primary}>
            {step === "sending" ? "Invio in corso..." : "Conferma recesso"}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        setStep("confirm");
      }}
    >
      <div>
        <label htmlFor="nome" className={label}>Nome e cognome</label>
        <input id="nome" required maxLength={200} pattern=".*\S.*" autoComplete="name" value={form.nome} onChange={change("nome")} className={input} />
      </div>
      <div>
        <label htmlFor="account" className={label}>Email del tuo account Resumari</label>
        <input id="account" type="email" required maxLength={200} autoComplete="email" value={form.account} onChange={change("account")} className={input} />
      </div>
      <div>
        <label htmlFor="email" className={label}>
          Email a cui scriverti{" "}
          <span className="font-normal text-gray-500 dark:text-zinc-400">(solo se diversa)</span>
        </label>
        <input id="email" type="email" maxLength={200} value={form.email} onChange={change("email")} className={input} />
      </div>
      <button type="submit" className={`${primary} w-full`}>Continua</button>
    </form>
  );
}
