"use client";

import { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Phone,
  Sparkles,
} from "lucide-react";

const RECOVERY_STORIES = [
  {
    category: "Ortho & Joint Care",
    title: "Knee Stiffness & Sciatica Relief",
    timeline: "8 Weeks",
    summary:
      "Patient (46 yrs) experienced morning knee stiffness and radiating lower-back pain. Constitutional remedies reduced stiffness without painkillers.",
  },
  {
    category: "Skin & Hair Restoration",
    title: "Chronic Eczema & Flare Control",
    timeline: "12 Weeks",
    summary:
      "Patient (27 yrs) had recurring dry, itchy patches after stopping topical steroids. Gradual internal healing calmed flare-ups and restored skin barrier.",
  },
  {
    category: "Male Health & Wellness",
    title: "Energy, Stress & Vitality Recovery",
    timeline: "10 Weeks",
    summary:
      "Patient (34 yrs) struggled with fatigue, poor sleep, and hair thinning. Individualized homeopathic drops improved sleep quality and vitality.",
  },
];

const CARE_TIPS = [
  {
    title: "15–30 Minute Gap Around Remedies",
    short: "Keep your mouth clean before & after taking drops or globules.",
    detail:
      "For best absorption through sublingual mucosa, avoid food, coffee, mint, toothpaste, raw onion, or garlic for 15–30 minutes before and after your homeopathic dose.",
  },
  {
    title: "Why Steroid-Free Healing Lasts Longer",
    short: "Treating root susceptibility rather than suppressing surface symptoms.",
    detail:
      "Topical steroids often suppress skin rashes temporarily, causing rebound flares. Classical homeopathy works gently on your immune balance so relief is steady and lasting.",
  },
  {
    title: "Consistent Follow-Ups Matter",
    short: "Potency adjustments are tailored as your symptoms evolve.",
    detail:
      "Your doctor reviews sleep, digestion, stress, and symptom shifts during follow-ups to fine-tune potency and dosage for steady recovery.",
  },
];

interface ClinicExtrasSectionProps {
  onBookClick: () => void;
}

export default function ClinicExtrasSection({
  onBookClick,
}: ClinicExtrasSectionProps) {
  const [openTipIdx, setOpenTipIdx] = useState<number | null>(0);

  return (
    <div className="space-y-0">
      {/* Patient Recovery Stories */}
      <section id="recovery" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
            Clinical Outcomes
          </span>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#132238] sm:text-4xl">
            Real Recovery Timelines
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#132238]/75">
            Anonymized patient journeys showing how gentle, constitutional care works over time.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {RECOVERY_STORIES.map((story) => (
            <div
              key={story.title}
              className="flex flex-col justify-between rounded-2xl border border-slate-900/10 bg-white p-6 shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-amber-100/80 px-3 py-1 text-[11px] font-bold text-amber-900">
                    {story.category}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                    <Sparkles className="h-3.5 w-3.5" />
                    {story.timeline}
                  </span>
                </div>
                <h3 className="mt-4 font-serif text-lg font-semibold text-[#132238]">
                  {story.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#132238]/75">
                  {story.summary}
                </p>
              </div>
              <div className="mt-4 flex items-center gap-1.5 border-t border-slate-900/10 pt-3 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                100% Steroid-Free Protocol
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Homeopathy Care Tips */}
      <section id="care-tips" className="border-y border-slate-900/10 bg-white py-14 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
              Patient Guide
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#132238] sm:text-4xl">
              Homeopathy Care &amp; Precautions
            </h2>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {CARE_TIPS.map((tip, idx) => {
              const isOpen = openTipIdx === idx;
              return (
                <div
                  key={tip.title}
                  className="rounded-2xl border border-slate-900/10 bg-[#faf7f2] p-5 transition-colors hover:border-amber-700/30"
                >
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#132238] text-amber-300">
                      <BookOpen className="h-4 w-4" />
                    </span>
                    <div>
                      <h3 className="font-serif text-base font-bold text-[#132238]">
                        {tip.title}
                      </h3>
                      <p className="mt-1 text-xs text-[#132238]/75">{tip.short}</p>
                    </div>
                  </div>
                  {isOpen && (
                    <p className="mt-3 rounded-xl bg-white p-3 text-xs leading-relaxed text-[#132238]/80 border border-slate-900/5">
                      {tip.detail}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setOpenTipIdx(isOpen ? null : idx)}
                    className="mt-3 text-xs font-bold text-amber-800 hover:text-amber-700 cursor-pointer"
                  >
                    {isOpen ? "Hide Tip" : "Read Full Tip →"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Visit Our Clinic & Map */}
      <section id="visit-clinic" className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:flex lg:min-h-[calc(100vh-80px)] lg:flex-col lg:justify-center lg:px-8">
        <div className="grid gap-8 overflow-hidden rounded-3xl border border-slate-900/10 bg-white p-6 shadow-sm sm:p-8 lg:grid-cols-2 lg:items-center">
          <div className="space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
                Visit Our Clinic
              </span>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#132238]">
                TreevaCare Homeopathy, Kanpur
              </h2>
              <p className="mt-2 text-sm text-[#132238]/75">
                Walk in for your scheduled consultation or connect with our physicians online from anywhere.
              </p>
            </div>

            <div className="space-y-3 text-sm text-[#132238]/85">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
                <span>
                  Krishna Complex, Keshavpuram, Kalyanpur, near Cylinder Chauraha,
                  Kanpur, Uttar Pradesh 208019
                </span>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-5 w-5 shrink-0 text-amber-700" />
                <span>Mon–Sat: 9:30 AM – 8:00 PM (Sunday Closed)</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0 text-amber-700" />
                <a href="tel:+919235384525" className="font-semibold hover:text-amber-700">
                  +91 92353 84525
                </a>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-1">
              <a
                href="https://www.google.com/maps/search/?api=1&query=Krishna+Complex+Keshavpuram+Kalyanpur+Cylinder+Chauraha+Kanpur+Uttar+Pradesh+208019"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#132238] px-5 py-2.5 text-xs font-bold text-amber-300 hover:bg-slate-800"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Get Directions
              </a>
              <button
                type="button"
                onClick={onBookClick}
                className="rounded-full border border-slate-900/15 bg-[#faf7f2] px-5 py-2.5 text-xs font-bold text-[#132238] hover:bg-amber-50 cursor-pointer"
              >
                Book In-Clinic Visit
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-900/10 bg-[#faf7f2]">
            <iframe
              title="TreevaCare Homeopathy Kanpur Location Map"
              src="https://maps.google.com/maps?q=Krishna+Complex,+Keshavpuram,+Kalyanpur,+Cylinder+Chauraha,+Kanpur,+Uttar+Pradesh+208019&t=&z=16&ie=UTF8&iwloc=&output=embed"
              className="h-64 w-full border-0 sm:h-72"
              loading="lazy"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
