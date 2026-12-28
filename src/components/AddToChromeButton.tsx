import { EXTENSION_URL } from "@/lib/extension";
import ChromeIcon from "./ChromeIcon";

const shape = "inline-flex items-center justify-center gap-2 rounded-2xl px-7 py-3.5 text-base font-black";

/**
 * Bottone "Aggiungi a Chrome". Finché l'estensione non è pubblicata non si vede,
 * tranne con `placeholder`: allora resta al suo posto, spento, con "Prossimamente".
 */
export default function AddToChromeButton({ placeholder = false }: { placeholder?: boolean }) {
  if (EXTENSION_URL) {
    return (
      <a
        href={EXTENSION_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`${shape} bg-white text-gray-950 shadow-xl shadow-gray-500/20 transition-all hover:-translate-y-1 hover:shadow-2xl active:scale-95`}
      >
        <ChromeIcon size={18} />
        Aggiungi a Chrome
      </a>
    );
  }
  if (!placeholder) return null;
  return (
    <button type="button" disabled className={`${shape} cursor-not-allowed border border-gray-300 bg-gray-50 text-gray-600`}>
      <ChromeIcon size={18} />
      Prossimamente su Chrome
    </button>
  );
}
