"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown, HelpCircle } from "lucide-react";
import Link from "next/link";
import { faqData } from "@/lib/faq";

export default function Faq() {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  return (
    <section className="py-12 md:py-16 px-6 bg-gradient-to-b from-white via-purple-50/20 to-white relative" id="faq">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-6">
          <div className="w-16 h-1 bg-gradient-to-r from-purple-600 to-red-500 rounded-full mb-4 mx-auto" />
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-100 text-purple-700 text-xs font-bold uppercase tracking-wider mb-3"
          >
            <HelpCircle size={12} />
            Supporto
          </motion.div>
          <motion.h2
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            className="text-3xl md:text-4xl font-black text-gray-900 mb-2"
          >
            Domande Frequenti
          </motion.h2>
        </div>

        <div className="space-y-2">
          {faqData.map((item, index) => {
            const isActive = activeIndex === index;
            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`group rounded-2xl border transition-all duration-300 ${
                  isActive
                    ? "bg-white border-purple-200 shadow-md"
                    : "bg-white/50 border-gray-200 hover:border-purple-300 hover:bg-white"
                }`}
              >
                <button
                  className="w-full flex justify-between items-center p-4 text-left cursor-pointer"
                  onClick={() => setActiveIndex(isActive ? null : index)}
                  aria-expanded={isActive}
                >
                  <span
                    className={`text-sm font-bold transition-colors duration-300 ${isActive ? "text-purple-700" : "text-gray-900 group-hover:text-purple-600"}`}
                  >
                    {item.question}
                  </span>
                  <div
                    className={`p-1.5 rounded-lg transition-all duration-300 ${isActive ? "bg-purple-600 text-white rotate-180" : "bg-gray-100 text-gray-400 group-hover:bg-purple-100 group-hover:text-purple-500"}`}
                  >
                    <ChevronDown size={16} strokeWidth={2.5} />
                  </div>
                </button>

                {/* Sempre nell'HTML: chi non apre la domanda (motori e AI) legge comunque la risposta. */}
                <motion.div
                  initial={false}
                  animate={{ height: isActive ? "auto" : 0, opacity: isActive ? 1 : 0 }}
                  transition={{ duration: 0.3, ease: "easeInOut" }}
                  className="overflow-hidden"
                  inert={!isActive}
                >
                  <div className="px-4 pb-4 text-sm text-gray-600 leading-relaxed border-t border-gray-50 pt-3 mt-1">
                    {item.answer}
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          className="mt-8 text-center p-6 rounded-2xl bg-linear-to-r from-purple-600/5 to-red-600/5 border border-purple-100"
        >
          <p className="text-sm text-gray-700 font-medium mb-2">Hai altre domande?</p>
          <Link
            href="/support"
            className="text-sm text-purple-700 font-bold hover:underline"
          >
            Contatta il nostro team di supporto &rarr;
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
