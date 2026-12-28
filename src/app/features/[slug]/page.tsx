import Link from "next/link";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import JsonLd from "@/components/JsonLd";
import FeatureLogo from "@/components/logo3d/FeatureLogo";
import { faqJsonLd, pageMetadata } from "@/lib/seo";
import { featureDetails, getFeatureBySlug } from "@/lib/features-detail";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

// Stesse misure e stesse righe di "Cosa puoi farci" nella landing.
const WIDTH = "mx-auto max-w-7xl px-6 min-[1920px]:max-w-[1680px]";
const ROWS = "divide-y divide-gray-200 border-y border-gray-200 dark:divide-zinc-800 dark:border-zinc-800";
const LINK =
  "font-bold text-purple-700 underline decoration-purple-300 underline-offset-4 hover:decoration-current dark:text-purple-300 dark:decoration-purple-700";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-6 lg:grid-cols-[1fr_2fr] lg:gap-12">
      <h2 className="text-3xl font-black tracking-tight text-balance lg:text-4xl">{title}</h2>
      {children}
    </section>
  );
}

export function generateStaticParams() {
  return featureDetails.map((f) => ({ slug: f.slug }));
}

/**
 * `params` è una Promise (Next 15+): senza `await` lo slug è `undefined`,
 * `getFeatureBySlug` non trova nulla e la pagina renderizza la 404. Per questo
 * il link dalla card in home sembrava non portare da nessuna parte.
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = getFeatureBySlug(slug);
  if (!f) return {};
  return pageMetadata({ title: f.seoTitle, description: f.seoDescription, path: `/features/${slug}` });
}

export default async function FeaturePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const f = getFeatureBySlug(slug);
  if (!f) notFound();
  const others = featureDetails.filter((other) => other.slug !== slug);

  return (
    <div className="min-h-screen bg-white text-gray-900 dark:bg-zinc-950 dark:text-gray-100">
      <JsonLd data={faqJsonLd(f.faqs)} />
      <Navbar />
      <main>
        <div className="relative overflow-clip lg:min-h-svh">
          <div className={`${WIDTH} relative z-10 flex flex-col pt-32 lg:min-h-svh lg:justify-center lg:pt-24 lg:pb-16`}>
            <div className="lg:w-1/2 lg:pr-12">
              <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Funzionalità", href: "/features" }, { label: f.title }]} className="mb-8" />
              <h1 className="text-4xl font-black tracking-tight text-balance md:text-5xl lg:text-6xl">{f.seoTitle}</h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-gray-600 dark:text-gray-400">{f.longDesc}</p>
              <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
                <Link href="/chat" className="rounded-2xl bg-gray-950 px-7 py-3.5 font-black text-white transition-colors hover:bg-purple-700 dark:bg-white dark:text-gray-950 dark:hover:bg-purple-200">Prova gratis</Link>
                <Link href="/#pricing" className={LINK}>Vedi i prezzi</Link>
              </div>
            </div>
          </div>
          <FeatureLogo act={f.act} />
        </div>

        <div className={`${WIDTH} space-y-20 pt-16 pb-24 lg:space-y-28 lg:pt-24 lg:pb-32`}>
          <Section title="Cosa fa">
            <dl className={ROWS}>
              {f.highlights.map((h) => (
                <div key={h.title} className="py-6">
                  <dt className="text-xl font-black tracking-tight lg:text-2xl">{h.title}</dt>
                  <dd className="mt-2 max-w-xl leading-relaxed text-gray-600 dark:text-gray-400">{h.desc}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section title="Buono a sapersi">
            <ul className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
              {f.keyPoints.map((point) => (
                <li key={point} className="flex gap-3 font-bold leading-snug">
                  <Check size={20} strokeWidth={3} aria-hidden className="shrink-0 text-purple-600 dark:text-purple-400" />
                  {point}
                </li>
              ))}
            </ul>
          </Section>

          <Section title="Domande frequenti">
            <dl className={ROWS}>
              {f.faqs.map((faq) => (
                <div key={faq.q} className="py-6">
                  <dt className="text-lg font-black tracking-tight">{faq.q}</dt>
                  <dd className="mt-2 max-w-xl leading-relaxed text-gray-600 dark:text-gray-400">{faq.a}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section title="Altre funzionalità">
            <ul className={ROWS}>
              {others.map((other) => (
                <li key={other.slug}>
                  <Link href={`/features/${other.slug}`} className="block py-3.5 text-xl font-black tracking-tight text-gray-500 transition-colors hover:text-gray-900 dark:text-zinc-400 dark:hover:text-gray-100 lg:text-2xl">{other.title}</Link>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
