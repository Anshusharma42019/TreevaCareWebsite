"use client";

import Image from "next/image";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Star,
  Video,
} from "lucide-react";

interface HeroSectionProps {
  onQuickBook: () => void;
}

const TRUST_RIBBON = [
  "Classical Constitutional Homeopathy",
  "Zero Steroids or Harsh Chemicals",
  "Doorstep Remedy Kit Delivery",
  "15,000+ Patients Healed",
  "Safe for Infants, Kids & Seniors",
];

export default function HeroSection({ onQuickBook }: HeroSectionProps) {
  return (
    <section className="relative overflow-hidden bg-[#132238] text-white">
      {/* Full-bleed Clinic Background Image */}
      <div className="pointer-events-none absolute inset-0">
        <Image
          src="/images/hero-clinic-center.jpg"
          alt="TreevaCare Homeopathy clinic center interior"
          fill
          priority
          className="object-cover object-center"
        />
        {/* Midnight Navy Gradient Overlay for crisp text readability */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#132238]/90 via-[#132238]/75 to-[#132238]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#132238]/90 via-transparent to-[#132238]/30" />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:gap-12 sm:px-6 sm:py-16 lg:grid-cols-12 lg:px-8 lg:py-24">
        {/* Left Editorial Copy */}
        <div className="text-center lg:col-span-7 lg:text-left">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-amber-400/40 bg-[#132238]/70 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-amber-200 backdrop-blur-sm sm:text-xs lg:mx-0">
            <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            Constitutional Homeopathy • Online &amp; In-Clinic
          </div>

          <h1 className="mt-5 font-serif text-3xl font-semibold leading-[1.14] tracking-tight text-white sm:mt-6 sm:text-5xl lg:text-[3.5rem]">
            Gentle Medicine.{" "}
            <span className="italic font-normal text-amber-300">Deep</span>{" "}
            Root-Cause Healing.
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-100/90 sm:text-lg lg:mx-0">
            At TreevaCare Homeopathy, our senior MD &amp; BHMS specialists deliver
            personalized, steroid-free care focused on{" "}
            <strong className="font-semibold text-amber-200">
              Ortho &amp; Joint Pain, Male Health, and Skin Recovery
            </strong>
            .
          </p>

          {/* CTA Buttons */}
          <div className="mt-7 flex flex-col justify-center gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 lg:justify-start">
            <button
              type="button"
              onClick={onQuickBook}
              className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-amber-400 px-7 py-3.5 text-sm font-bold text-[#132238] shadow-lg shadow-slate-950/40 transition-all hover:bg-amber-300 sm:w-auto cursor-pointer"
            >
              Book Consultation
              <ArrowRight className="h-4 w-4" />
            </button>

            <a
              href="#symptom-finder"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/30 bg-[#132238]/50 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/15 sm:w-auto"
            >
              Check Your Condition
            </a>
          </div>

          {/* 3-Column Micro Stats */}
          <div className="mx-auto mt-10 grid max-w-lg grid-cols-3 gap-2 border-t border-white/20 pt-7 text-center sm:gap-4 lg:mx-0 lg:text-left">
            <div>
              <p className="font-serif text-2xl font-bold text-amber-300 sm:text-3xl">
                15k+
              </p>
              <p className="mt-0.5 text-xs text-slate-200">Patients Healed</p>
            </div>
            <div>
              <p className="font-serif text-2xl font-bold text-amber-300 sm:text-3xl">
                94%
              </p>
              <p className="mt-0.5 text-xs text-slate-200">Long-Term Relief</p>
            </div>
            <div>
              <p className="font-serif text-2xl font-bold text-amber-300 sm:text-3xl">
                4.9 / 5
              </p>
              <p className="mt-0.5 text-xs text-slate-200">Patient Rating</p>
            </div>
          </div>
        </div>

        {/* Right Floating Glassmorphic Clinic & Booking Card */}
        <div className="lg:col-span-5">
          <div className="rounded-3xl border border-white/20 bg-[#0d192b]/75 p-6 shadow-2xl backdrop-blur-md sm:p-8">
            <div className="flex items-center justify-between border-b border-white/15 pb-4">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-semibold text-amber-200">
                <ShieldCheck className="h-4 w-4 text-amber-300" />
                100% Steroid-Free
              </div>
              <div className="flex items-center gap-1 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[#132238]">
                <Star className="h-3.5 w-3.5 fill-amber-200 text-amber-200" />
                4.9 / 5
              </div>
            </div>

            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
                <span className="inline-flex items-center gap-2 font-semibold">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-400" />
                  </span>
                  <Calendar className="h-3.5 w-3.5 text-amber-300" />
                  Live Slots Open Today
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/20 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                  <Video className="h-3 w-3" /> Video &amp; In-Clinic
                </span>
              </div>

              <p className="mt-4 font-serif text-2xl font-semibold text-white">
                TreevaCare Clinic
              </p>
              <p className="mt-1 text-sm text-slate-200/85">
                Next available with Dr. Deepika Rathore (MD Hom.) today at{" "}
                <span className="font-semibold text-amber-300">4:30 PM &amp; 5:30 PM</span>.
              </p>

              <button
                type="button"
                onClick={onQuickBook}
                className="mt-6 w-full rounded-full bg-white py-3 text-sm font-bold text-[#132238] transition-colors hover:bg-amber-100 cursor-pointer"
              >
                Reserve Your Slot Now
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Trust Ribbon */}
      <div className="relative border-t border-white/10 bg-[#0d192b]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-2 px-4 py-3 text-[11px] font-medium text-slate-200 sm:gap-x-8 sm:py-3.5 sm:text-xs sm:px-6 lg:justify-between lg:px-8">
          {TRUST_RIBBON.map((item) => (
            <span key={item} className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-amber-400" />
              {item}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
