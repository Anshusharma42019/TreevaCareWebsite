"use client";

import { useState } from "react";
import { ChevronDown, Quote, Star } from "lucide-react";
import { FAQS, TESTIMONIALS } from "@/data/clinic";

export default function TestimonialsAndFaq() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* Testimonials */}
      <section id="testimonials" className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:flex lg:min-h-[calc(100vh-80px)] lg:flex-col lg:justify-center lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
            Patient Stories
          </span>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#132238] sm:text-4xl">
            Real Healing, Lasting Trust
          </h2>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
          {TESTIMONIALS.map((t) => (
            <div
              key={t.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-900/10 bg-white p-6 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex gap-1">
                    {Array.from({ length: t.rating }).map((_, idx) => (
                      <Star
                        key={idx}
                        className="h-4 w-4 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>
                  <Quote className="h-5 w-5 text-amber-700/30" />
                </div>
                <p className="mt-4 text-sm leading-relaxed text-[#132238]/85">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>

              <div className="mt-6 border-t border-slate-900/10 pt-4">
                <p className="text-sm font-bold text-[#132238]">{t.patient}</p>
                <p className="text-xs text-amber-700 font-medium">
                  {t.condition} • {t.location}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" className="border-t border-slate-900/10 bg-white py-14 sm:py-20 lg:flex lg:min-h-[calc(100vh-80px)] lg:flex-col lg:justify-center">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
              Common Questions
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#132238] sm:text-4xl">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.question}
                  className="rounded-2xl border border-slate-900/10 bg-[#faf7f2] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left cursor-pointer sm:px-6 sm:py-4"
                  >
                    <span className="text-sm font-bold text-[#132238] sm:text-base">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-amber-700 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-sm leading-relaxed text-[#132238]/75 sm:px-6 sm:pb-5">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
