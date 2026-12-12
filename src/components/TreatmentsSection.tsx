"use client";

import { useState } from "react";
import { Bone, UserCheck, Sparkles, ArrowUpRight } from "lucide-react";
import { TREATMENTS, Treatment } from "@/data/clinic";

const CATEGORIES: Array<"All" | Treatment["category"]> = [
  "All",
  "Ortho",
  "Male Health",
  "Skin",
];

const ICON_MAP = {
  Bone,
  UserCheck,
  Sparkles,
};

interface TreatmentsSectionProps {
  onSelectTreatment: (treatmentId: string) => void;
}

export default function TreatmentsSection({
  onSelectTreatment,
}: TreatmentsSectionProps) {
  const [activeCategory, setActiveCategory] = useState<"All" | Treatment["category"]>("All");

  const filtered =
    activeCategory === "All"
      ? TREATMENTS
      : TREATMENTS.filter((item) => item.category === activeCategory);

  return (
    <section id="treatments" className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:flex lg:min-h-[calc(100vh-80px)] lg:flex-col lg:justify-center lg:px-8">
      <div className="flex flex-col justify-between gap-6 text-center md:flex-row md:items-end md:text-left">
        <div>
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
            Our 3 Core Specialties
          </span>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#132238] sm:text-4xl">
            Focused Care for Ortho, Male Health &amp; Skin
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-base text-[#132238]/75 md:mx-0">
            Instead of masking pain or rashes temporarily, our remedies work at the root
            cause for lasting comfort and confidence.
          </p>
        </div>

        {/* Category Filter Pills */}
        <div className="flex flex-wrap justify-center gap-2 md:justify-end">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${activeCategory === cat
                  ? "bg-[#132238] text-white shadow-sm"
                  : "border border-slate-900/15 bg-white text-[#132238]/80 hover:border-amber-700/40"
                }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Treatments Grid */}
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => {
          const Icon = ICON_MAP[item.iconName];
          return (
            <div
              key={item.id}
              className="group flex flex-col justify-between rounded-2xl border border-slate-900/10 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-amber-200/30 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700 transition-colors group-hover:bg-[#132238] group-hover:text-amber-300">
                    <Icon className="h-6 w-6" />
                  </span>
                  <span className="rounded-full bg-[#faf7f2] px-3 py-1 text-xs font-semibold text-slate-800 border border-slate-900/10">
                    {item.duration}
                  </span>
                </div>

                <h3 className="mt-5 font-serif text-xl font-semibold text-[#132238]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#132238]/75">
                  {item.shortDesc}
                </p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {item.conditions.map((cond) => (
                    <span
                      key={cond}
                      className="rounded-md bg-amber-50/80 px-2.5 py-1 text-xs font-medium text-slate-900"
                    >
                      {cond}
                    </span>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onSelectTreatment(item.id)}
                className="mt-6 inline-flex items-center gap-1.5 text-sm font-bold text-slate-800 transition-colors hover:text-[#132238] cursor-pointer"
              >
                Book for {item.title}
                <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
