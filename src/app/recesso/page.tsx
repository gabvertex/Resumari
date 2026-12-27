import Link from "next/link";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Breadcrumb from "../../components/Breadcrumb";
import WithdrawalForm from "../../components/WithdrawalForm";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Recedere dal contratto",
  description:
    "Hai acquistato un piano Resumari da meno di 14 giorni? Recedi dal contratto da qui: bastano nome ed email e ricevi subito una ricevuta con data e ora.",
  path: "/recesso",
});

export default function WithdrawalPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-gray-900 dark:text-gray-100">
      <Navbar />
      <main className="max-w-2xl mx-auto px-6 pt-28 pb-20 text-gray-600 dark:text-gray-300 leading-relaxed">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Recesso" }]} className="mb-6" />
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight mb-4 text-gray-900 dark:text-gray-100">
          Recedere dal contratto
        </h1>
        <p className="mb-3">
          Se hai acquistato un piano come consumatore, hai 14 giorni per recedere senza dare spiegazioni e
          riavere quanto hai pagato. I dettagli sono nei{" "}
          <Link href="/terms#recesso" className="text-purple-600 font-semibold hover:underline">
            Termini di Servizio
          </Link>
          .
        </p>
        <p className="mb-8">
          Vuoi solo fermare i prossimi rinnovi? Ti basta disdire dalle{" "}
          <Link href="/settings" className="text-purple-600 font-semibold hover:underline">
            Impostazioni
          </Link>
          .
        </p>
        <WithdrawalForm />
      </main>
      <Footer />
    </div>
  );
}
