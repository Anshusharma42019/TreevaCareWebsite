"use client";

import { useEffect, useState } from "react";
import { ArrowUp, CalendarCheck, MessageCircle, Phone } from "lucide-react";
import { DOCTORS, Doctor, TREATMENTS } from "@/data/clinic";
import Navbar from "./Navbar";
import HeroSection from "./HeroSection";
import SymptomFinderSection from "./SymptomFinderSection";
import TreatmentsSection from "./TreatmentsSection";
import CareProcessSection from "./CareProcessSection";
import DoctorsSection from "./DoctorsSection";
import AppointmentBooking from "./AppointmentBooking";
import TestimonialsAndFaq from "./TestimonialsAndFaq";
import ClinicExtrasSection from "./ClinicExtrasSection";
import Footer from "./Footer";

export default function TreevaCareLanding() {
  const [doctors, setDoctors] = useState<Doctor[]>(DOCTORS);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(DOCTORS[0].id);
  const [selectedTreatmentId, setSelectedTreatmentId] = useState<string>(
    TREATMENTS[0].id
  );
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    function onScroll() {
      setShowScrollTop(window.scrollY > 400);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadDoctors() {
      try {
        const res = await fetch("/api/doctors", { cache: "no-store" });
        const data = await res.json();
        if (!cancelled && Array.isArray(data.doctors) && data.doctors.length > 0) {
          setDoctors(data.doctors);
        }
      } catch {
        // Fallback to initial DOCTORS
      }
    }
    void loadDoctors();
    return () => {
      cancelled = true;
    };
  }, []);

  function scrollToBooking() {
    const el = document.getElementById("book-appointment");
    if (el) {
      const headerHeight =
        document.querySelector("header")?.getBoundingClientRect().height ?? 76;
      const top =
        el.getBoundingClientRect().top + window.scrollY - headerHeight;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }

  function handleSelectDoctor(doctorId: string) {
    setSelectedDoctorId(doctorId);
    scrollToBooking();
  }

  function handleSelectTreatment(treatmentId: string) {
    setSelectedTreatmentId(treatmentId);
    scrollToBooking();
  }

  function handleBookMatchedPlan(treatmentId: string, doctorId: string) {
    setSelectedTreatmentId(treatmentId);
    setSelectedDoctorId(doctorId);
    scrollToBooking();
  }

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-[#faf7f2]">
      <Navbar />
      <main className="flex-1">
        <HeroSection onQuickBook={scrollToBooking} />
        <SymptomFinderSection onBookMatchedPlan={handleBookMatchedPlan} />
        <TreatmentsSection onSelectTreatment={handleSelectTreatment} />
        <CareProcessSection />
        <DoctorsSection doctors={doctors} onSelectDoctor={handleSelectDoctor} />
        <AppointmentBooking
          doctors={doctors}
          selectedDoctorId={selectedDoctorId}
          selectedTreatmentId={selectedTreatmentId}
          onChangeDoctor={setSelectedDoctorId}
          onChangeTreatment={setSelectedTreatmentId}
        />
        <TestimonialsAndFaq />
        <ClinicExtrasSection onBookClick={scrollToBooking} />
      </main>
      <Footer />

      {/* Floating Back-to-Top, Call & WhatsApp Quick Buttons */}
      <div className="fixed bottom-20 right-4 z-40 flex flex-col gap-2.5 sm:bottom-6 sm:right-6">
        {showScrollTop && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Scroll back to top"
            title="Back to Top"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-900/15 bg-[#132238] text-amber-300 shadow-lg transition-transform hover:scale-105 cursor-pointer sm:h-12 sm:w-12"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        )}
        <a
          href="tel:+919235384525"
          aria-label="Call TreevaCare Clinic"
          title="Call +91 92353 84525"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-900/10 bg-white text-[#132238] shadow-lg transition-transform hover:scale-105 sm:h-12 sm:w-12"
        >
          <Phone className="h-5 w-5 text-amber-700" />
        </a>
        <a
          href="https://wa.me/919235384525?text=Hello%20TreevaCare%20Homeopathy%2C%20I%20would%20like%20to%20book%20a%20consultation."
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp"
          title="Chat on WhatsApp"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-200 text-white shadow-lg transition-transform hover:scale-105 hover:bg-emerald-700 sm:h-12 sm:w-12"
        >
          <MessageCircle className="h-5 w-5" />
        </a>
      </div>

      {/* Mobile Sticky Quick-Book Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-900/10 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-md sm:hidden">
        <button
          type="button"
          onClick={scrollToBooking}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#132238] py-3 text-sm font-bold text-amber-300 shadow-sm cursor-pointer"
        >
          <CalendarCheck className="h-4 w-4" />
          Book Consultation
        </button>
      </div>
    </div>
  );
}
