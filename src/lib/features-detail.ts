import type { Act } from "@/components/logo3d/acts";

export interface FeatureDetail {
  slug: string;
  /** La scena che il logo 3D recita per questa funzionalità. */
  act: Act;
  /** Nome breve, uguale nella landing e nelle pagine interne. */
  title: string;
  /** Titolo della pagina, anche per i motori di ricerca. */
  seoTitle: string;
  seoDescription: string;
  shortDesc: string;
  longDesc: string;
  highlights: { title: string; desc: string }[];
  keyPoints: string[];
  faqs: { q: string; a: string }[];
}

export const featureDetails: FeatureDetail[] = [
  {
    slug: "video-summary",
    seoTitle: "Riassunto di video YouTube con l'AI",
    seoDescription: "Incolla il link di un video YouTube e ottieni un riassunto in italiano con punti chiave, capitoli e timestamp verificati da cliccare. Provalo gratis.",
    act: "video",
    title: "Video YouTube",
    shortDesc: "Ottieni un riassunto chiaro, con i minuti che ti portano al momento esatto del video.",
    longDesc: "Incolla il link di un video YouTube: Resumari recupera la trascrizione e l'AI ne ricava un riassunto con punti chiave, capitoli e timestamp cliccabili. Ideale per lezioni, podcast e conferenze.",
    highlights: [
      { title: "Tutti i link YouTube", desc: "Video normali, Shorts, link brevi youtu.be e link di incorporamento." },
      { title: "Capitoli su richiesta", desc: "Lo strumento rapido Capitoli divide il video in sezioni con titolo e orario." },
      { title: "Timestamp interattivi", desc: "Clicca un orario e salta al momento esatto del video." },
    ],
    keyPoints: ["Trascrizione accanto al video, sincronizzata con la riproduzione", "Citazioni testuali con il momento in cui vengono dette", "Timestamp controllati sulla trascrizione reale", "Conversazione esportabile in TXT, JSON e Markdown"],
    faqs: [
      { q: "Quali link sono supportati?", a: "I link YouTube: video, Shorts, youtu.be e video incorporati. Altre piattaforme non sono supportate." },
      { q: "Il video deve avere i sottotitoli?", a: "Sì, vanno bene quelli dell'autore o quelli automatici di YouTube. Se mancano, la trascrizione non è disponibile e non paghi crediti." },
      { q: "Posso analizzare un intero canale?", a: "In chat si lavora su un video alla volta. Con le API puoi trascrivere canali e playlist, nei limiti dei tuoi crediti." },
    ],
  },
  {
    slug: "file-synthesis",
    seoTitle: "Riassumere PDF, testi e immagini con l'AI",
    seoDescription: "Carica un PDF o un file TXT e chiedi un riassunto o una risposta precisa. In chat puoi allegare anche immagini, come lo screenshot di una slide.",
    act: "files",
    title: "File e foto",
    shortDesc: "Carica un PDF o un file TXT, oppure allega un'immagine in chat: Resumari ne estrae le informazioni chiave.",
    longDesc: "Carica un documento e chiedi all'AI un riassunto, i concetti principali o la risposta a una domanda precisa. In chat puoi anche allegare un'immagine, per esempio lo screenshot di una slide.",
    highlights: [
      { title: "PDF e TXT", desc: "Il testo viene estratto e usato come contesto per le risposte." },
      { title: "Immagini in chat", desc: "Allega PNG, JPEG, WebP o GIF e chiedi cosa mostrano." },
      { title: "Risposte strutturate", desc: "Elenchi e tabelle quando servono, basta chiederli." },
    ],
    keyPoints: ["Supporta PDF con testo selezionabile e file TXT", "Immagini PNG, JPEG, WebP e GIF in chat", "Livello di dettaglio regolabile con il menu dell'impegno", "Domande sul documento in chat"],
    faqs: [
      { q: "Dimensione massima dei file?", a: "4 MB per documento. L'AI legge i primi 16.000 caratteri, circa 2.500 parole." },
      { q: "Funziona con i PDF scansionati?", a: "No, serve un PDF con testo selezionabile. Puoi però allegare in chat l'immagine di una pagina." },
      { q: "Posso caricare più file?", a: "Uno alla volta: per un documento lungo carica la parte che ti interessa." },
    ],
  },
  {
    slug: "ai-agent",
    seoTitle: "Fai domande a un video YouTube con l'AI",
    seoDescription: "Chatta con un video YouTube o un documento: domande suggerite, quiz, flashcard e risposte che indicano il minuto esatto in cui si parla di un tema.",
    act: "agent",
    title: "Agente AI",
    shortDesc: "Fai domande sul contenuto e approfondisci solo i passaggi che ti servono.",
    longDesc: "Non fermarti al riassunto: fai domande sul video o sul documento come faresti a un tutor. L'agente tiene conto della conversazione e, per i video, indica i timestamp dei passaggi citati.",
    highlights: [
      { title: "Chat contestuale", desc: "Le risposte tengono conto del video o del documento e dei messaggi precedenti." },
      { title: "Domande suggerite", desc: "Proposte generate in base al contenuto." },
      { title: "Timestamp verificati", desc: "Gli orari che non trovano riscontro nella trascrizione vengono tolti." },
    ],
    keyPoints: ["Passaggi del video citati con il timestamp", "Cambia tono: formale, semplice, a elenco", "Crea quiz e flashcard dal contenuto", "Esporta la chat in TXT, JSON o Markdown"],
    faqs: [
      { q: "L'agente può sbagliare?", a: "Sì, come ogni AI. I timestamp vengono controllati sulla trascrizione, ma per le informazioni importanti verifica il passaggio nel video." },
      { q: "Posso correggere una risposta?", a: "Sì, usa Rigenera oppure riformula la domanda." },
      { q: "Ritrovo le chat precedenti?", a: "Sì, le conversazioni restano nella barra laterale. Ogni chat è separata dalle altre." },
    ],
  },
  {
    slug: "advanced-customization",
    seoTitle: "Riassunti su misura: lunghezza, tono e focus",
    seoDescription: "Decidi quanto è lungo il riassunto, il tono e su cosa concentrarsi: solo dati, solo decisioni o cose da fare. Tre livelli di impegno allo stesso costo.",
    act: "custom",
    title: "Riassunti su misura",
    shortDesc: "Scegli lunghezza, livello di dettaglio e argomento su cui concentrarti.",
    longDesc: "Decidi quanto deve essere lungo il riassunto, che registro usare e su cosa concentrarsi. Scegli l'impegno dell'AI dal menu della chat e scrivi il resto nella richiesta.",
    highlights: [
      { title: "Impegno dell'AI", desc: "Rapido, Bilanciato o Approfondito, allo stesso costo in crediti." },
      { title: "Tono", desc: "Accademico, amichevole, tecnico o semplice: basta chiederlo." },
      { title: "Focus", desc: "Solo decisioni, solo dati o solo cose da fare." },
    ],
    keyPoints: ["Strumenti rapidi per riassunto, citazioni, quiz e post social", "Ogni richiesta pronta si può modificare prima dell'invio", "Risposte in un'altra lingua su richiesta", "Puoi usare un modello AI sul tuo computer"],
    faqs: [
      { q: "Cosa posso salvare in Impostazioni?", a: "Lingua dell'interfaccia, tema, formato di esportazione e modello AI." },
      { q: "Un'analisi approfondita costa di più?", a: "No, il costo in crediti non cambia: la risposta è solo più lenta." },
      { q: "Funziona in inglese?", a: "Sì, usa lo strumento rapido In inglese o chiedilo nel messaggio." },
    ],
  },
  {
    slug: "multilingual-analysis",
    seoTitle: "Riassumere in italiano video in altre lingue",
    seoDescription: "Fai domande in italiano su video YouTube in inglese o in altre lingue. La lingua viene riconosciuta da sola e gli orari restano quelli originali.",
    act: "languages",
    title: "Altre lingue",
    shortDesc: "Fai domande in italiano su video in altre lingue e chiedi il riassunto nella lingua che preferisci.",
    longDesc: "Supera le barriere linguistiche: Resumari recupera la trascrizione nella lingua disponibile su YouTube e l'AI ti risponde in italiano, o in un'altra lingua se lo chiedi.",
    highlights: [
      { title: "Lingua rilevata", desc: "La lingua della trascrizione viene riconosciuta da sola." },
      { title: "Risposte in italiano", desc: "Riassunti e spiegazioni nella tua lingua anche da video stranieri." },
      { title: "Timestamp conservati", desc: "Gli orari restano quelli del video originale." },
    ],
    keyPoints: ["Nessuna lingua da impostare", "Risposte in italiano, o in altre lingue su richiesta", "Trascrizione nella lingua dei sottotitoli", "Utile per corsi e conferenze estere"],
    faqs: [
      { q: "Devo specificare la lingua?", a: "No, viene rilevata dalla trascrizione." },
      { q: "La traduzione è fedele?", a: "È fatta dall'AI, quindi può contenere errori. Per le citazioni importanti controlla la trascrizione originale." },
      { q: "Quali lingue funzionano?", a: "Quelle per cui il video ha sottotitoli. La qualità delle risposte può variare da una lingua all'altra." },
    ],
  },
  {
    slug: "smart-export",
    seoTitle: "Esportare chat e riassunti in Markdown e TXT",
    seoDescription: "Salva le conversazioni con i tuoi video e documenti in TXT, JSON o Markdown, pronte per appunti, documenti e automazioni. Copia rapida con un clic.",
    act: "export",
    title: "Esportazione",
    shortDesc: "Salva le conversazioni in TXT, JSON o Markdown, anche direttamente in una cartella del computer.",
    longDesc: "Esporta un'intera conversazione nel formato che preferisci. Su Chrome ed Edge puoi scegliere la cartella del computer in cui salvarla.",
    highlights: [
      { title: "Tre formati", desc: "TXT, JSON e Markdown." },
      { title: "Cartella personalizzata", desc: "Su Chrome ed Edge scegli dove salvare in Impostazioni." },
      { title: "Copia rapida", desc: "Copia una singola risposta con un clic." },
    ],
    keyPoints: ["Markdown per appunti e documenti", "JSON per automazioni e script", "Formato predefinito nelle Impostazioni", "Nome del file preso dal titolo della chat"],
    faqs: [
      { q: "Dove trovo i file esportati?", a: "Nei download del browser o nella cartella scelta in Impostazioni." },
      { q: "Posso esportare la chat completa?", a: "Sì, con il comando Esporta conversazione." },
      { q: "Posso convertire dei sottotitoli?", a: "Sì, il convertitore di sottotitoli gratuito passa tra SRT, VTT e testo." },
    ],
  },
];

export function getFeatureBySlug(slug: string) {
  return featureDetails.find((f) => f.slug === slug);
}

/**
 * Slug in ordine di mostrare sulla home.
 *
 * Vive qui e non nella sezione "Funzionalità" della landing: due elenchi
 * paralleli possono divergere e il sintomo è una card che porta a una pagina
 * inesistente (404 silenzioso).
 */
export const FEATURE_SLUGS: string[] = featureDetails.map((f) => f.slug);
