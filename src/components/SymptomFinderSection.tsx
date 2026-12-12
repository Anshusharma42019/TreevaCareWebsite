"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight, Check, Clock, Droplets, Pill, ScrollText, Sparkles } from "lucide-react";
import { DOCTORS } from "@/data/clinic";

interface ConcernMatch {
  id: string;
  label: string;
  treatmentId: string;
  doctorId: string;
  approach: string;
  timeline: string;
  remedyForm: string;
  highlights: string[];
}

const CONCERN_MATCHES: ConcernMatch[] = [
  {
    id: "ortho-joint",
    label: "Ortho: Knee, Back & Sciatica",
    treatmentId: "ortho-care",
    doctorId: "dr-meera-nair",
    approach:
      "Targets deep joint inflammation, cartilage wear, and nerve compression (sciatica/spondylosis) so mobility returns without daily painkillers.",
    timeline: "Pain & stiffness ease in 3–5 weeks; full plan 3–6 months",
    remedyForm: "Constitutional Joint Globules + Nerve & Mobility Drops",
    highlights: [
      "Reduces morning stiffness & swelling naturally",
      "Safe for stomach & kidneys (painkiller-free)",
      "Helps avoid or delay invasive procedures",
    ],
  },
  {
    id: "male-vitality",
    label: "Male Health: Vitality & Stamina",
    treatmentId: "male-health",
    doctorId: "dr-rohan-verma",
    approach:
      "100% confidential constitutional care that restores natural energy, hormonal balance, performance confidence, and stress resilience.",
    timeline: "Noticeable energy & vitality boost in 3–4 weeks",
    remedyForm: "Discreet Constitutional Doses + Rejuvenation Tincture",
    highlights: [
      "100% private consultation & discreet packaging",
      "Non-hormonal & zero habit-forming ingredients",
      "Improves stamina, sleep & stress recovery",
    ],
  },
  {
    id: "male-prostate-hair",
    label: "Male Health: Prostate & Hair Fall",
    treatmentId: "male-health",
    doctorId: "dr-rohan-verma",
    approach:
      "Addresses urinary frequency, prostate enlargement discomfort, and male-pattern hair thinning from the root without harsh side effects.",
    timeline: "Urinary comfort in 2–4 weeks; hair cycle 3–5 months",
    remedyForm: "Targeted Male Wellness Globules + Scalp Support Drops",
    highlights: [
      "Relieves night-time urinary urgency gently",
      "Strengthens hair follicles internally",
      "Personalized diet & lifestyle guidance",
    ],
  },
  {
    id: "skin-eczema-psoriasis",
    label: "Skin: Eczema, Psoriasis & Acne",
    treatmentId: "skin-care",
    doctorId: "dr-ananya-sharma",
    approach:
      "Calms overactive skin immunity and gut-skin triggers behind itching, scaling, stubborn acne, and pigmentation without steroid creams.",
    timeline: "Itching & flare-ups calm in 3–5 weeks; clear skin 3–6 months",
    remedyForm: "Constitutional Skin Globules + Soothing Botanical Drops",
    highlights: [
      "Zero topical steroids or rebound flare-ups",
      "Clears fungal infections, acne & dry patches",
      "Safe for sensitive skin & long-term use",
    ],
  },
];

interface SymptomFinderSectionProps {
  onBookMatchedPlan: (treatmentId: string, doctorId: string) => void;
}

export default function SymptomFinderSection({
  onBookMatchedPlan,
}: SymptomFinderSectionProps) {
  const [activeId, setActiveId] = useState<string>(CONCERN_MATCHES[0].id);

  const activeMatch =
    CONCERN_MATCHES.find((c) => c.id === activeId) ?? CONCERN_MATCHES[0];
  const matchedDoctor =
    DOCTORS.find((d) => d.id === activeMatch.doctorId) ?? DOCTORS[0];

  return (
    <section
      id="symptom-finder"
      className="mx-auto max-w-7xl px-4 pt-12 pb-4 sm:px-6 sm:pt-16 lg:px-8"
    >
      <div className="rounded-3xl border border-slate-900/10 bg-white p-4 shadow-sm sm:p-10">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-900/10 pb-6 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
              <Sparkles className="h-3.5 w-3.5" />
              Interactive Care Matcher
            </span>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-[#132238] sm:text-3xl">
              What&apos;s Troubling You Today?
            </h2>
            <p className="mt-1.5 text-sm text-[#132238]/75">
              Select your Ortho, Male Health, or Skin concern to preview the TreevaCare
              homeopathic plan and matched specialist.
            </p>
          </div>
        </div>

        {/* Concern Pills */}
        <div className="mt-6 flex flex-wrap gap-2.5">
          {CONCERN_MATCHES.map((item) => {
            const isActive = item.id === activeId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveId(item.id)}
                className={`rounded-full px-3.5 py-2 text-xs font-bold transition-all cursor-pointer sm:px-4 sm:py-2.5 sm:text-sm ${
                  isActive
                    ? "bg-[#132238] text-amber-300 shadow-sm"
                    : "border border-slate-900/15 bg-[#faf7f2] text-[#132238]/80 hover:border-amber-700/40"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Matched Result Card */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Left: Approach + Timeline */}
          <div className="rounded-2xl bg-[#faf7f2] p-6 border border-slate-900/10 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Recommended Homeopathic Approach
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#132238] border border-slate-900/10">
                <Clock className="h-3.5 w-3.5 text-amber-700" />
                {activeMatch.timeline}
              </span>
            </div>

            <p className="mt-3 text-base leading-relaxed text-[#132238]/85">
              {activeMatch.approach}
            </p>

            <div className="mt-5 space-y-2">
              {activeMatch.highlights.map((h) => (
                <div key={h} className="flex items-center gap-2 text-sm text-[#132238]/85">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                    <Check className="h-3.5 w-3.5" />
                  </span>
                  <span>{h}</span>
                </div>
              ))}
            </div>

            {/* Remedy Kit Preview */}
            <div className="mt-6 rounded-xl border border-slate-900/10 bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                Personalized Kit Includes
              </p>
              <p className="mt-1 text-sm font-semibold text-[#132238]">
                {activeMatch.remedyForm}
              </p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#132238]/75">
                <span className="inline-flex items-center gap-1">
                  <Pill className="h-3.5 w-3.5 text-amber-700" /> Sweet Globules
                </span>
                <span className="inline-flex items-center gap-1">
                  <Droplets className="h-3.5 w-3.5 text-amber-700" /> Liquid Dilution/Drops
                </span>
                <span className="inline-flex items-center gap-1">
                  <ScrollText className="h-3.5 w-3.5 text-amber-700" /> Diet &amp; Trigger Guide
                </span>
              </div>
            </div>
          </div>

          {/* Right: Matched Specialist Card */}
          <div className="flex flex-col justify-between rounded-2xl bg-[#132238] p-6 text-white lg:col-span-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
                Matched Specialist
              </span>

              <div className="mt-4 flex items-center gap-4">
                <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-white/20">
                  <Image
                    src={matchedDoctor.image}
                    alt={matchedDoctor.name}
                    fill
                    className="object-cover object-top"
                  />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-semibold text-white">
                    {matchedDoctor.name}
                  </h3>
                  <p className="text-xs font-semibold text-amber-300">
                    {matchedDoctor.qualification}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    {matchedDoctor.experience}
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-200/85">
                {matchedDoctor.bio}
              </p>
            </div>

            <div className="mt-6 border-t border-white/15 pt-5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-300">Consultation Fee</span>
                <span className="text-lg font-bold text-amber-300">
                  ₹{matchedDoctor.fee}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onBookMatchedPlan(activeMatch.treatmentId, matchedDoctor.id)
                }
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-amber-400 py-3 text-sm font-bold text-[#132238] transition-colors hover:bg-amber-300 cursor-pointer"
              >
                Book This Matched Plan
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
