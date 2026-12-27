import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import Breadcrumb from "../../components/Breadcrumb";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Termini di Servizio",
  description:
    "Le regole per usare Resumari: account, piani, pagamenti e recesso, uso consentito, proprietà intellettuale e responsabilità. Testo completo in italiano.",
  path: "/terms",
});

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-white dark:bg-zinc-950 text-gray-900 dark:text-gray-100">
      <Navbar />
      <main className="max-w-3xl mx-auto px-6 pt-28 pb-20">
        <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Termini di Servizio" }]} className="mb-6" />
        <h1 className="text-4xl md:text-5xl font-black tracking-tight mb-4">
          Terms of{" "}
          <span className="bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-red-600">
            Service
          </span>
        </h1>
        <p className="text-sm text-gray-400 dark:text-gray-500 mb-12">
          Ultimo aggiornamento: 27 dicembre 2026
        </p>

        <div className="space-y-10 text-gray-600 dark:text-gray-300 leading-relaxed">
          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              1. Accettazione dei Termini
            </h2>
            <p>
              Resumari (&quot;Piattaforma&quot;) è un servizio offerto da Vertex Startup
              (&quot;noi&quot;). Accedendo e utilizzando la Piattaforma, accetti di essere
              vincolato dai presenti Termini di Servizio. Se non accetti questi
              termini, non utilizzare la Piattaforma.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              2. Descrizione del Servizio
            </h2>
            <p>
              Resumari è una piattaforma basata su intelligenza artificiale che
              permette agli utenti di analizzare, trascrivere e riassumere contenuti
              multimediali come video YouTube, documenti PDF e altri file. Il servizio
              include un&apos;interfaccia web e un&apos;estensione per browser Chrome.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              3. Account Utente
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                Per utilizzare il servizio è necessario creare un account fornendo un
                indirizzo email valido e una password.
              </li>
              <li>
                Sei responsabile della riservatezza delle tue credenziali di accesso.
              </li>
              <li>
                Devi avere almeno 16 anni per creare un account e utilizzare la
                Piattaforma.
              </li>
              <li>
                Ti impegni a fornire informazioni accurate e aggiornate durante la
                registrazione.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              4. Piani e Pagamenti
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                Resumari offre un piano gratuito con crediti di prova e piani a
                pagamento (Standard, Pro Pack e Business) con crediti ricaricati ogni mese.
              </li>
              <li>
                I pagamenti vengono elaborati tramite Stripe. Gli abbonamenti si
                rinnovano automaticamente fino alla disdetta.
              </li>
              <li>
                Puoi disdire l&apos;abbonamento in qualsiasi momento dalle Impostazioni: non
                ci saranno altri addebiti e il piano resta attivo fino alla fine del periodo
                già pagato. Se invece elimini l&apos;account, l&apos;abbonamento termina subito.
              </li>
              <li>
                I prezzi possono essere soggetti a modifiche con preavviso di almeno
                30 giorni.
              </li>
            </ul>
          </section>

          <section id="recesso" className="scroll-mt-28">
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              5. Diritto di recesso
            </h2>
            <p className="mb-3">
              Se acquisti come consumatore, puoi recedere entro 14 giorni dall&apos;acquisto di
              un piano, senza dare spiegazioni e senza costi.
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>Come fare:</strong> prima che scadano i 14 giorni compila il modulo{" "}
                <Link href="/recesso" className="text-purple-600 font-semibold hover:underline">
                  Recedere dal contratto qui
                </Link>
                , che trovi anche in fondo a ogni pagina e nelle Impostazioni. Bastano il tuo nome e
                l&apos;email del tuo account. Dopo la conferma ti diamo una ricevuta con data e ora.
              </li>
              <li>
                <strong>In alternativa</strong> puoi scrivere a{" "}
                <a
                  href="mailto:gabriele.forestieri0912@gmail.com"
                  className="text-purple-600 font-semibold hover:underline"
                >
                  gabriele.forestieri0912@gmail.com
                </a>{" "}
                con gli stessi dati, dicendo che vuoi recedere.
              </li>
              <li>
                <strong>Rimborso:</strong> ti restituiamo l&apos;intero importo pagato per
                quell&apos;acquisto entro 14 giorni dalla tua comunicazione, con lo stesso metodo
                di pagamento. L&apos;abbonamento viene chiuso e i crediti del piano annullati.
              </li>
              <li>
                <strong>Differenza dalla disdetta:</strong> la disdetta dalle Impostazioni ferma i
                rinnovi ma non dà diritto a un rimborso. Per il recesso usa il modulo, anche se
                hai già disdetto o eliminato l&apos;account.
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              6. Utilizzo Consentito
            </h2>
            <p className="mb-3">Ti impegni a non utilizzare la Piattaforma per:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Attività illegali o che violino diritti di terzi.</li>
              <li>
                Caricare contenuti che infrangono il copyright o altri diritti di
                proprietà intellettuale.
              </li>
              <li>Tentare di accedere non autorizzato ai sistemi della Piattaforma.</li>
              <li>
                Utilizzare bot, scraper o altri mezzi automatizzati per accedere al
                servizio.
              </li>
              <li>Sovraccaricare o interferire con il funzionamento della Piattaforma.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              7. Proprietà Intellettuale
            </h2>
            <p>
              Tutti i diritti sulla Piattaforma, incluso il design, il codice, il
              marchio &quot;Resumari&quot; e i contenuti originali, appartengono a Vertex Startup. I
              contenuti generati dall&apos;IA sono forniti come output del servizio e
              l&apos;utente è responsabile del loro utilizzo.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              8. Limitazione di Responsabilità
            </h2>
            <p>
              La Piattaforma viene fornita &quot;così com&apos;è&quot; senza garanzie di alcun tipo.
              Resumari non garantisce l&apos;accuratezza, la completezza o l&apos;affidabilità
              dei risultati generati dall&apos;IA. Non siamo responsabili per danni
              diretti, indiretti, incidentali o consequenziali derivanti dall&apos;uso
              della Piattaforma, nei limiti consentiti dalla legge. Restano validi i diritti
              che la legge riconosce ai consumatori.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              9. Sospensione e Terminazione
            </h2>
            <p>
              Ci riserviamo il diritto di sospendere o terminare il tuo account in
              caso di violazione dei presenti termini, con o senza preavviso. Puoi
              eliminare il tuo account in qualsiasi momento dalle impostazioni del
              profilo.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              10. Modifiche ai Termini
            </h2>
            <p>
              Possiamo aggiornare questi Termini di Servizio in qualsiasi momento. Le
              modifiche sostanziali verranno comunicate via email o tramite avviso
              sulla Piattaforma. L&apos;uso continuato del servizio dopo le modifiche
              costituisce accettazione dei nuovi termini.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">
              11. Legge Applicabile
            </h2>
            <p>
              Questi termini sono regolati dalle leggi italiane. Qualsiasi controversia
              sarà sottoposta ai tribunali italiani. Se sei un consumatore, è competente il
              giudice del luogo in cui hai la residenza o il domicilio.
            </p>
          </section>

          <section>
            <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mb-3">12. Contatti</h2>
            <p>
              Resumari è un servizio di Vertex Startup. Per domande sui Termini di Servizio,
              contattaci all&apos;indirizzo:{" "}
              <a
                href="mailto:gabriele.forestieri0912@gmail.com"
                className="text-purple-600 font-semibold hover:underline"
              >
                gabriele.forestieri0912@gmail.com
              </a>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
