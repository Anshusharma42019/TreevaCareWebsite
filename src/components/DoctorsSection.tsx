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

function TeamMemberCard({ doc }: { doc: Doctor }) {
  const displayName = `Drx. ${doc.name.replace(/^Drx?\.\s*/i, "")}`;
  return (
    <div className="group overflow-hidden rounded-3xl border border-slate-900/10 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-amber-700/35 hover:shadow-xl">
      <div
        className={`relative flex h-72 w-full items-center justify-center overflow-hidden sm:h-80 ${
          doc.image
            ? "bg-gradient-to-b from-[#fdf8ee] to-[#f4ead8]"
            : "bg-[#132238]"
        }`}
      >
        {doc.image ? (
          <Image
            src={doc.image}
            alt={displayName}
            fill
            className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="font-serif text-5xl font-bold text-amber-300">
            {doc.initials}
          </span>
        )}
      </div>

      <div className="border-t border-slate-900/10 bg-[#faf7f2]/60 px-6 py-5 text-center">
        <h3 className="font-serif text-xl font-semibold text-[#132238]">
          {displayName}
        </h3>
        <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-amber-700">
          Medical Team
        </p>
      </div>
    </div>
  );
}

function DoctorCard({
  doc,
  onOpenProfile,
  onBook,
}: {
  doc: Doctor;
  onOpenProfile: (doc: Doctor) => void;
  onBook: (doctorId: string) => void;
}) {
  return (
    <div className="group flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-900/10 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-amber-700/35 hover:shadow-xl">
      <div>
        {/* Doctor Portrait or Monogram Avatar for newly registered doctors */}
        <div
          className={`relative flex h-64 w-full items-center justify-center overflow-hidden sm:h-72 ${
            doc.image
              ? "bg-gradient-to-b from-[#fdf8ee] to-[#f4ead8]"
              : "bg-[#132238]"
          }`}
        >
          {doc.image ? (
            <Image
              src={doc.image}
              alt={doc.name}
              fill
              className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <span className="font-serif text-5xl font-bold text-amber-300">
              {doc.initials}
            </span>
          )}
          <span className="absolute left-3.5 top-3.5 rounded-full border border-white/25 bg-[#132238]/85 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-300 backdrop-blur-sm">
            Associate Specialist
          </span>
        </div>

        <div className="p-6 pb-0">
          <h3 className="font-serif text-xl font-semibold text-[#132238]">
            {doc.name}
          </h3>
          <p className="mt-0.5 text-xs font-bold uppercase tracking-wide text-amber-700">
            {doc.qualification}
          </p>
          <p className="mt-0.5 text-xs font-medium text-[#132238]/70">
            {doc.specialty}
          </p>

          <p className="mt-4 text-sm leading-relaxed text-[#132238]/75">
            {doc.bio}
          </p>

          <div className="mt-5 space-y-2.5 border-t border-slate-900/10 pt-4 text-xs text-[#132238]/80">
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-700">
                <Award className="h-3.5 w-3.5" />
              </span>
              <span>{doc.experience}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-700">
                <Languages className="h-3.5 w-3.5" />
              </span>
              <span>Speaks: {doc.languages}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-amber-50 text-amber-700">
                <Calendar className="h-3.5 w-3.5" />
              </span>
              <span>Next Slot: {doc.nextAvailable}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-900/10 bg-[#faf7f2]/70 px-6 py-4">
        <div>
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#132238]/60">
            Consultation Fee
          </span>
          <span className="text-lg font-bold text-[#132238]">₹{doc.fee}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenProfile(doc)}
            className="rounded-full border border-slate-900/15 bg-white px-4 py-2 text-xs font-semibold text-[#132238] transition-colors hover:bg-slate-100 cursor-pointer"
          >
            Profile
          </button>
          <button
            type="button"
            onClick={() => onBook(doc.id)}
            className="rounded-full bg-[#132238] px-4.5 py-2 text-xs font-bold text-amber-300 shadow-sm transition-colors hover:bg-slate-800 cursor-pointer"
          >
            Book
          </button>
        </div>
      </div>
    </div>
  );
}

function FeaturedDoctorCard({
  doc,
  onOpenProfile,
  onBook,
}: {
  doc: Doctor;
  onOpenProfile: (doc: Doctor) => void;
  onBook: (doctorId: string) => void;
}) {
  const seedDoc = DOCTORS.find((d) => d.id === doc.id);
  const fullDoc: Doctor = { ...seedDoc, ...doc };

  return (
    <div className="group mx-auto mt-10 grid max-w-5xl overflow-hidden rounded-3xl border border-amber-700/20 bg-white shadow-lg shadow-slate-900/5 transition-all duration-300 hover:shadow-xl md:grid-cols-12">
      {/* Left: Portrait */}
      <div
        className={`relative min-h-[320px] overflow-hidden sm:min-h-[400px] md:col-span-5 ${
          fullDoc.image
            ? "bg-gradient-to-br from-[#fdf8ee] via-[#faf5eb] to-[#f2e5cf]"
            : "bg-[#132238]"
        }`}
      >
        {fullDoc.image ? (
          <Image
            src={fullDoc.image}
            alt={fullDoc.name}
            fill
            className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <span className="font-serif text-6xl font-bold text-amber-300">
              {fullDoc.initials}
            </span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#132238]/65 via-[#132238]/20 to-transparent" />

        <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-amber-300/30 bg-[#132238]/90 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 shadow-md backdrop-blur-sm">
          <ShieldCheck className="h-3.5 w-3.5" />
          Lead Physician
        </span>

        <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-white">
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur-md">
            <MapPin className="h-3 w-3 text-amber-300" /> In-Clinic
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 backdrop-blur-md">
            <Video className="h-3 w-3 text-amber-300" /> Video Consult
          </span>
          {fullDoc.registrationNo && (
            <span className="ml-auto rounded-full bg-[#132238]/80 px-2.5 py-1 text-[10px] text-amber-200 backdrop-blur-md">
              Reg: {fullDoc.registrationNo}
            </span>
          )}
        </div>
      </div>

      {/* Right: Details & CTA */}
      <div className="flex flex-col justify-between md:col-span-7">
        <div className="p-6 sm:p-8 sm:pb-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-serif text-2xl font-bold text-[#132238] sm:text-3xl">
                {fullDoc.name}
              </h3>
              <p className="mt-1 text-xs font-bold uppercase tracking-wider text-amber-700">
                {fullDoc.qualification}
              </p>
              <p className="mt-0.5 text-sm font-medium text-[#132238]/75">
                {fullDoc.specialty}
              </p>
            </div>
            {fullDoc.patientsTreated && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
                <Users className="h-3.5 w-3.5" />
                {fullDoc.patientsTreated}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#132238]/80">
            {fullDoc.bio}
          </p>

          {fullDoc.treatmentApproach && (
            <div className="mt-4 rounded-2xl border border-amber-200/80 bg-[#faf7f2] p-3.5 text-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                Clinical Approach
              </p>
              <p className="mt-1 leading-relaxed text-[#132238]/85">
                {fullDoc.treatmentApproach}
              </p>
            </div>
          )}

          {fullDoc.conditionsTreated && fullDoc.conditionsTreated.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {fullDoc.conditionsTreated.slice(0, 5).map((cond) => (
                <span
                  key={cond}
                  className="rounded-full border border-amber-200/80 bg-amber-50/80 px-2.5 py-0.5 text-[11px] font-medium text-amber-950"
                >
                  {cond}
                </span>
              ))}
            </div>
          )}

          <div className="mt-5 grid gap-2.5 border-t border-slate-900/10 pt-4 text-xs text-[#132238]/85 sm:grid-cols-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Award className="h-4 w-4" />
              </span>
              <span className="font-medium">{fullDoc.experience}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Languages className="h-4 w-4" />
              </span>
              <span>Speaks: {fullDoc.languages}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Clock className="h-4 w-4" />
              </span>
              <span>{fullDoc.clinicTimings || "Mon–Sat • 10:00 AM – 7:00 PM"}</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                <Calendar className="h-4 w-4" />
              </span>
              <span>Next Slot: {fullDoc.nextAvailable}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-900/10 bg-[#faf7f2]/85 px-6 py-4 sm:px-8">
          <div>
            <span className="block text-[10px] font-bold uppercase tracking-wider text-[#132238]/60">
              Consultation Fee
            </span>
            <span className="text-2xl font-bold text-[#132238]">₹{fullDoc.fee}</span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenProfile(fullDoc)}
              className="rounded-full border border-slate-900/15 bg-white px-5 py-2.5 text-xs font-semibold text-[#132238] transition-colors hover:bg-slate-100 cursor-pointer"
            >
              View Profile
            </button>
            <button
              type="button"
              onClick={() => onBook(fullDoc.id)}
              className="rounded-full bg-[#132238] px-6 py-2.5 text-xs font-bold text-amber-300 shadow-sm transition-colors hover:bg-slate-800 cursor-pointer"
            >
              Book Consultation
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DoctorsSection({
  doctors,
  onSelectDoctor,
}: DoctorsSectionProps) {
  const [activeDoc, setActiveDoc] = useState<Doctor | null>(null);

  const extendedTeamIds = new Set(["dr-ananya-sharma", "dr-meera-nair"]);
  const primaryDoctors = doctors.filter((doc) => !extendedTeamIds.has(doc.id));
  const extendedTeam = DOCTORS.filter((doc) => extendedTeamIds.has(doc.id)).map(
    (seedDoc) => doctors.find((d) => d.id === seedDoc.id) ?? seedDoc
  );

  const primaryGridClass =
    primaryDoctors.length === 2
      ? "mx-auto mt-12 grid max-w-4xl gap-6 sm:grid-cols-2 lg:gap-7"
      : "mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7";

  return (
    <section id="doctors" className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:flex lg:min-h-[calc(100vh-80px)] lg:flex-col lg:justify-center lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
          Meet Our Lead Specialist
        </span>
        <h2 className="mt-2 font-serif text-3xl font-semibold text-[#132238] sm:text-4xl">
          Experienced Homeopathic Physicians
        </h2>
        <p className="mt-3 text-base text-[#132238]/75">
          Every consultation is led by a qualified BHMS / MD specialist dedicated to unhurried,
          compassionate care.
        </p>
      </div>

      {primaryDoctors.length === 1 ? (
        <FeaturedDoctorCard
          doc={primaryDoctors[0]}
          onOpenProfile={setActiveDoc}
          onBook={onSelectDoctor}
        />
      ) : (
        <div className={primaryGridClass}>
          {primaryDoctors.map((doc) => (
            <DoctorCard
              key={doc.id}
              doc={doc}
              onOpenProfile={setActiveDoc}
              onBook={onSelectDoctor}
            />
          ))}
        </div>
      )}

      {/* Our Extended Medical Team Section */}
      {extendedTeam.length > 0 && (
        <div
          id="extended-medical-team"
          className="mt-16 border-t border-slate-900/10 pt-14"
        >
          <div className="mx-auto max-w-2xl text-center">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
              Extended Care Specialists
            </span>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#132238] sm:text-4xl">
              Our Extended Medical Team
            </h2>
            <p className="mt-3 text-base text-[#132238]/75">
              Dedicated homeopathic physicians supporting specialized consultations and follow-up care.
            </p>
          </div>

          <div className="mx-auto mt-10 grid max-w-4xl gap-6 sm:grid-cols-2 lg:gap-7">
            {extendedTeam.map((doc) => (
              <TeamMemberCard key={`extended-${doc.id}`} doc={doc} />
            ))}
          </div>
        </div>
      )}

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
