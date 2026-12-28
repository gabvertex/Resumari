/** Cima e fondo di un testo sullo schermo, in pixel. */
export type Span = [top: number, bottom: number];

/**
 * A che punto è il lettore tra i testi: 0 sul primo, 1 sul secondo e così via.
 * `middle` è la riga di lettura. Il valore cambia solo mentre lì passa lo spazio
 * vuoto tra due testi: il modello attraversa la pagina senza coprirli.
 */
export function pathAt(spans: Span[], middle: number) {
  const next = spans.findIndex(([top]) => top > middle);
  if (next === 0) return 0;
  if (next === -1) return spans.length - 1;
  const from = spans[next - 1][1];
  const along = (middle - from) / (spans[next][0] - from);
  const t = Math.min(1, Math.max(0, (along - 0.15) / 0.7));
  return next - 1 + t * t * (3 - 2 * t);
}
