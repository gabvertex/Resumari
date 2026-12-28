import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import Breadcrumb from "@/components/Breadcrumb";
import FeatureLogo from "@/components/logo3d/FeatureLogo";
import { pageMetadata } from "@/lib/seo";
import { featureDetails } from "@/lib/features-detail";

export const metadata = pageMetadata({
  title: "Funzionalità",
  description:
    "Cosa fa Resumari: riassunti di video YouTube con timestamp, sintesi di PDF, chat con i contenuti, video in altre lingue ed esportazione in Markdown.",
  path: "/features",
});

export default function FeaturesIndex() {
  return (
    <div className="min-h-screen bg-white text-gray-900 dark:bg-zinc-950 dark:text-gray-100">
      <Navbar />
      <main className="relative overflow-clip">
        <div className="relative z-10 mx-auto max-w-7xl px-6 pt-32 min-[1920px]:max-w-[1680px] lg:pb-24">
          <div className="lg:w-1/2 lg:pr-12">
            <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Funzionalità" }]} className="mb-8" />
            <h1 className="text-4xl font-black tracking-tight text-balance md:text-5xl lg:text-6xl">Cosa puoi fare con Resumari</h1>
            <ul className="mt-10 divide-y divide-gray-200 border-y border-gray-200 dark:divide-zinc-800 dark:border-zinc-800">
              {featureDetails.map((f) => (
                <li key={f.slug}>
                  <Link href={`/features/${f.slug}`} className="group block py-5">
                    <h2 className="text-xl font-black tracking-tight transition-colors group-hover:text-purple-700 dark:group-hover:text-purple-300 lg:text-2xl">{f.title}</h2>
                    <p className="mt-1.5 max-w-md leading-relaxed text-gray-600 dark:text-gray-400">{f.shortDesc}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <FeatureLogo />
      </main>
      <Footer />
    </div>
  );
}
