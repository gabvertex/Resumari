"use client";

import { Children, createContext, useContext, type ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { chatUrlTransform } from "@/lib/markdown-url";
import type { TimedSegment } from "@/lib/timestamps";
import { linkifyTimestampsForMarkdown, markdownComponents } from "./markdown";

// Rendering delle risposte AI con le parole animate: ogni parola è uno span
// inline-block con la classe `resumari-word`; finché la risposta è in streaming
// riceve anche `resumari-word-in`, così le parole già presenti restano nel DOM
// (l'animazione non riparte) e solo quelle appena generate entrano con un fade.

const WordAnimationContext = createContext(false);

function wordSpans(text: string, animate: boolean, prefix: string): ReactNode[] {
  return text
    .split(/(\s+)/)
    .filter(Boolean)
    .map((part, i) =>
      /^\s+$/.test(part) ? (
        <span key={`${prefix}-${i}`}>{part}</span>
      ) : (
        <span key={`${prefix}-${i}`} className={animate ? "resumari-word resumari-word-in" : "resumari-word"}>
          {part}
        </span>
      ),
    );
}

function decorateChildren(children: ReactNode, animate: boolean, prefix: string): ReactNode {
  let index = 0;
  return Children.map(children, (child) => {
    const keyPrefix = `${prefix}-${index++}`;
    if (typeof child === "string") return wordSpans(child, animate, keyPrefix);
    if (typeof child === "number") return wordSpans(String(child), animate, keyPrefix);
    return child;
  });
}

function withWordSpans(Component: any, tag: string) {
  return function WordSpanComponent({ children, ...props }: any) {
    const animate = useContext(WordAnimationContext);
    return <Component {...props}>{decorateChildren(children, animate, tag)}</Component>;
  };
}

function TdCell({ children, ...props }: any) {
  const animate = useContext(WordAnimationContext);
  return <td {...props}>{decorateChildren(children, animate, "td")}</td>;
}

function ThCell({ children, ...props }: any) {
  const animate = useContext(WordAnimationContext);
  return <th {...props}>{decorateChildren(children, animate, "th")}</th>;
}

// Componenti stabili a livello di modulo: se cambiassero identità a ogni render
// React rimonterebbe il markdown e le parole già mostrate tornerebbero ad animarsi.
const DECORATED_TAGS = ["p", "li", "strong", "em", "h1", "h2", "h3", "h4", "blockquote"] as const;
const STREAM_COMPONENTS: Components = {
  ...markdownComponents,
  ...Object.fromEntries(DECORATED_TAGS.map((tag) => [tag, withWordSpans((markdownComponents as any)[tag], tag)])),
  td: TdCell,
  th: ThCell,
};

export function StreamingMarkdown({
  text,
  transcript,
  animateWords = false,
  streaming = false,
}: {
  text: string;
  transcript?: TimedSegment[] | null;
  /** Le parole presenti vengono animate con un fade d'ingresso. */
  animateWords?: boolean;
  /** Mostra il cursore lampeggiante in coda alla risposta. */
  streaming?: boolean;
}) {
  const markdown = linkifyTimestampsForMarkdown(text, transcript);
  return (
    <WordAnimationContext.Provider value={animateWords}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} urlTransform={chatUrlTransform} components={STREAM_COMPONENTS}>
        {markdown}
      </ReactMarkdown>
      {streaming && <span className="resumari-caret" aria-hidden="true" />}
    </WordAnimationContext.Provider>
  );
}
