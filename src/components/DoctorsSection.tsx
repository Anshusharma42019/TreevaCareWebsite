"use client";

import { useState } from "react";
import Image from "next/image";
import {
  Calendar,
  Award,
  Languages,
  ShieldCheck,
  Video,
  MapPin,
  Clock,
  GraduationCap,
  Users,
  X,
} from "lucide-react";
import { DOCTORS, Doctor } from "@/data/clinic";

interface DoctorsSectionProps {
  doctors: Doctor[];
  onSelectDoctor: (doctorId: string) => void;
}

export default function DoctorsSection({
  doctors,
  onSelectDoctor,
}: DoctorsSectionProps) {
  const [activeDoc, setActiveDoc] = useState<Doctor | null>(null);

  return (
    <section id="doctors" className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:flex lg:min-h-[calc(100vh-80px)] lg:flex-col lg:justify-center lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
          Meet Our Specialists
        </span>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-[#132238] sm:text-4xl">
          Experienced Homeopathic Physicians
        </h2>
        <p className="mt-3 text-base text-[#132238]/75">
          Every consultation is led by a qualified BHMS / MD specialist dedicated to unhurried,
          compassionate care.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
        {doctors.map((doc) => (
          <div
            key={doc.id}
            className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-900/10 bg-white shadow-sm transition-all hover:-translate-y-1 hover:border-amber-700/30 hover:shadow-md"
          >
            <div>
              {/* Doctor Portrait or Monogram Avatar for newly registered doctors */}
              <div className="relative flex h-56 w-full items-center justify-center bg-[#132238] sm:h-64">
                {doc.image ? (
                  <Image
                    src={doc.image}
                    alt={doc.name}
                    fill
                    className="object-cover object-top"
                  />
                ) : (
                  <span className="font-serif text-5xl font-bold text-amber-300">
                    {doc.initials}
                  </span>
                )}
              </div>

              <div className="p-6 pb-0">
                <h3 className="font-serif text-xl font-semibold text-[#132238]">
                  {doc.name}
                </h3>
                <p className="text-xs font-bold uppercase tracking-wide text-amber-700">
                  {doc.qualification}
                </p>
                <p className="mt-0.5 text-xs text-[#132238]/70">{doc.specialty}</p>

                <p className="mt-4 text-sm leading-relaxed text-[#132238]/75">{doc.bio}</p>

                <div className="mt-5 space-y-2 border-t border-slate-900/10 pt-4 text-xs text-[#132238]/80">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-amber-700" />
                    <span>{doc.experience}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Languages className="h-4 w-4 text-amber-700" />
                    <span>Speaks: {doc.languages}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-amber-700" />
                    <span>Next Slot: {doc.nextAvailable}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="m-6 mt-5 flex items-center justify-between gap-2 border-t border-slate-900/10 pt-4">
              <div>
                <span className="block text-[11px] uppercase tracking-wider text-[#132238]/60">
                  Consultation Fee
                </span>
                <span className="text-lg font-bold text-[#132238]">₹{doc.fee}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveDoc(doc)}
                  className="rounded-full border border-slate-900/15 px-3.5 py-2.5 text-xs font-semibold text-[#132238] transition-colors hover:bg-slate-100 cursor-pointer"
                >
                  Profile
                </button>
                <button
                  type="button"
                  onClick={() => onSelectDoctor(doc.id)}
                  className="rounded-full bg-[#132238] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-slate-800 cursor-pointer"
                >
                  Book
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Doctor Profile Modal */}
      {activeDoc && (() => {
        const seedDoc = DOCTORS.find((d) => d.id === activeDoc.id);
        const docInfo: Doctor = { ...seedDoc, ...activeDoc };
        return (
          <div
            onClick={() => setActiveDoc(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#132238]/70 p-3 sm:p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
            >
              {/* Navy Doctor Hero Header */}
              <div className="flex items-start justify-between gap-4 bg-[#132238] px-5 py-4 text-white sm:px-6">
                <div className="flex items-center gap-3.5">
                  <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-slate-800 ring-2 ring-amber-300/40">
                    {docInfo.image ? (
                      <Image
                        src={docInfo.image}
                        alt={docInfo.name}
                        fill
                        className="object-cover object-top"
                      />
                    ) : (
                      <span className="font-serif text-xl font-bold text-amber-300">
                        {docInfo.initials}
                      </span>
                    )}
                  </div>
                  <div>
                    <h3 className="font-serif text-xl font-bold leading-tight text-white">
                      {docInfo.name}
                    </h3>
                    <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      {docInfo.qualification}
                    </p>
                    <p className="text-xs text-slate-200/85">{docInfo.specialty}</p>
                    {docInfo.registrationNo && (
                      <p className="mt-0.5 text-[10px] text-slate-300/75">
                        Reg. No: {docInfo.registrationNo}
                      </p>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Close doctor profile"
                  onClick={() => setActiveDoc(null)}
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scroll-safe 2-Column Body */}
              <div className="overflow-y-auto p-5 sm:p-6 text-sm text-[#132238]">
                <div className="grid gap-4 md:grid-cols-12">
                  {/* Left Column: Bio, Treatment Approach & Conditions */}
                  <div className="space-y-3.5 md:col-span-7">
                    <p className="text-xs sm:text-sm leading-relaxed text-[#132238]/85">
                      {docInfo.bio}
                    </p>

                    <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-900">
                        Doctor&apos;s Treatment Approach
                      </p>
                      <p className="mt-1 leading-relaxed text-[#132238]/85">
                        {docInfo.treatmentApproach ||
                          "Follows a root-cause constitutional homeopathic evaluation tailored to your symptoms, medical history, and lifestyle."}
                      </p>
                    </div>

                    {docInfo.conditionsTreated && docInfo.conditionsTreated.length > 0 && (
                      <div>
                        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[#132238]/60">
                          Key Conditions Treated
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {docInfo.conditionsTreated.map((cond) => (
                            <span
                              key={cond}
                              className="rounded-full border border-amber-200 bg-amber-50/70 px-2.5 py-0.5 text-[11px] font-medium text-amber-900"
                            >
                              {cond}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Credentials & Timings Card */}
                  <div className="space-y-2.5 rounded-2xl border border-slate-900/10 bg-[#faf7f2] p-4 text-xs md:col-span-5">
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-amber-700 shrink-0" />
                      <span className="font-semibold">{docInfo.experience}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-amber-700 shrink-0" />
                      <span>{docInfo.patientsTreated || "3,000+ Cases Managed"}</span>
                    </div>
                    {docInfo.education && (
                      <div className="flex items-start gap-2">
                        <GraduationCap className="mt-0.5 h-4 w-4 text-amber-700 shrink-0" />
                        <span>{docInfo.education}</span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Languages className="h-4 w-4 text-amber-700 shrink-0" />
                      <span>Speaks: {docInfo.languages}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-amber-700 shrink-0" />
                      <span>{docInfo.clinicTimings || "Mon–Sat • 10:00 AM – 7:00 PM"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-amber-700 shrink-0" />
                      <span>Next Slot: {docInfo.nextAvailable}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0" />
                      <span>{docInfo.consultationDuration || "30–40 Min Case-Taking"}</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 border-t border-slate-900/10 pt-2.5 text-[11px] text-[#132238]/80">
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-900/10 bg-white px-2.5 py-0.5">
                        <MapPin className="h-3 w-3 text-amber-700" /> In-Clinic
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full border border-slate-900/10 bg-white px-2.5 py-0.5">
                        <Video className="h-3 w-3 text-amber-700" /> Video Consult
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Always-Visible Footer CTA */}
              <div className="flex items-center justify-between border-t border-slate-900/10 bg-[#faf7f2] px-5 py-3.5 sm:px-6">
                <div>
                  <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#132238]/60">
                    Consultation Fee
                  </span>
                  <span className="text-xl font-bold text-[#132238]">₹{docInfo.fee}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const id = docInfo.id;
                    setActiveDoc(null);
                    onSelectDoctor(id);
                  }}
                  className="rounded-full bg-[#132238] px-6 py-2.5 text-xs font-bold text-amber-300 shadow-sm hover:bg-slate-800 cursor-pointer"
                >
                  Book with {docInfo.name.split(" ").slice(0, 2).join(" ")}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </section>
  );
}
