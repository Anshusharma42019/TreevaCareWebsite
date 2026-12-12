"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Phone,
  Stethoscope,
  User,
  Video,
  AlertCircle,
  RotateCcw,
} from "lucide-react";
import { Doctor, TIME_SLOTS, TREATMENTS } from "@/data/clinic";
import type { PublicPatientUser } from "@/lib/patientsStore";

interface AppointmentBookingProps {
  doctors: Doctor[];
  selectedDoctorId: string;
  selectedTreatmentId: string;
  onChangeDoctor: (id: string) => void;
  onChangeTreatment: (id: string) => void;
}

interface ConfirmedBooking {
  bookingId: string;
  patientId?: string;
  patientName: string;
  age?: string;
  gender?: string;
  phone: string;
  email: string;
  mode: "online" | "clinic";
  doctorName: string;
  treatmentTitle: string;
  date: string;
  timeSlot: string;
  symptoms: string;
}

function getUpcomingDays(count: number) {
  const days: Array<{ iso: string; dayLabel: string; dateLabel: string }> = [];
  const now = new Date();

  for (let i = 0; i < count; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() + i);
    const iso = d.toISOString().split("T")[0];
    const dayLabel =
      i === 0
        ? "Today"
        : i === 1
        ? "Tomorrow"
        : d.toLocaleDateString("en-US", { weekday: "short" });
    const dateLabel = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
    days.push({ iso, dayLabel, dateLabel });
  }
  return days;
}

export default function AppointmentBooking({
  doctors,
  selectedDoctorId,
  selectedTreatmentId,
  onChangeDoctor,
  onChangeTreatment,
}: AppointmentBookingProps) {
  const [upcomingDays, setUpcomingDays] = useState<
    Array<{ iso: string; dayLabel: string; dateLabel: string }>
  >([]);
  const [mode, setMode] = useState<"online" | "clinic">("online");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedSlot, setSelectedSlot] = useState<string>("05:30 PM");
  const [bookedSlots, setBookedSlots] = useState<string[]>([]);
  const [patientName, setPatientName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState<"Male" | "Female" | "Other">("Male");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);

  useEffect(() => {
    Promise.resolve().then(() => {
      const days = getUpcomingDays(6);
      setUpcomingDays(days);
      if (days[0]) {
        setSelectedDate(days[0].iso);
      }

      try {
        const saved = localStorage.getItem("treevacare_patient_user");
        if (saved) {
          const p = JSON.parse(saved) as PublicPatientUser;
          if (p.name) setPatientName(p.name);
          if (p.age) setAge(p.age);
          if (p.gender) setGender(p.gender);
          if (p.phone) setPhone(p.phone);
          if (p.email) setEmail(p.email);
        }
      } catch {
        // Ignore invalid localStorage
      }
    });
  }, []);

  const activeDoctor =
    doctors.find((d) => d.id === selectedDoctorId) ?? doctors[0];
  const activeTreatment =
    TREATMENTS.find((t) => t.id === selectedTreatmentId) ?? TREATMENTS[0];

  useEffect(() => {
    if (!selectedDate || !activeDoctor.id) return;
    let cancelled = false;

    async function loadBookedSlots() {
      try {
        const res = await fetch(
          `/api/appointments?doctorId=${encodeURIComponent(activeDoctor.id)}&date=${encodeURIComponent(selectedDate)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!cancelled && Array.isArray(data.bookedSlots)) {
          const taken = data.bookedSlots as string[];
          setBookedSlots(taken);
          if (taken.includes(selectedSlot)) {
            const allSlots = Object.values(TIME_SLOTS).flat();
            const firstFree = allSlots.find((s) => !taken.includes(s));
            if (firstFree) setSelectedSlot(firstFree);
          }
        }
      } catch {
        // Ignore transient fetch errors
      }
    }

    loadBookedSlots();
    return () => {
      cancelled = true;
    };
  }, [activeDoctor.id, selectedDate, selectedSlot]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!patientName.trim() || !phone.trim()) {
      setError("Please enter your full name and phone/WhatsApp number.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName,
          age,
          gender,
          phone,
          email,
          mode,
          doctorId: activeDoctor.id,
          doctorName: activeDoctor.name,
          treatmentId: activeTreatment.id,
          treatmentTitle: activeTreatment.title,
          date: selectedDate,
          timeSlot: selectedSlot,
          symptoms,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not book appointment. Please try again.");
        return;
      }

      setConfirmed(data.appointment);
      setBookedSlots((prev) => [...prev, selectedSlot]);
    } catch {
      setError("Network error while booking. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setConfirmed(null);
    setPatientName("");
    setAge("");
    setGender("Male");
    setPhone("");
    setEmail("");
    setSymptoms("");
    setError(null);
  }

  return (
    <section
      id="book-appointment"
      className="bg-[#132238] py-6 sm:py-8 lg:flex lg:min-h-[calc(100vh-76px)] lg:flex-col lg:justify-center lg:py-4 text-white"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">
            Instant Appointment Booking
          </span>
        </div>

        <div className="mt-3 rounded-3xl border border-white/15 bg-white text-[#132238] shadow-2xl overflow-hidden">
          {confirmed ? (
            /* Confirmation View */
            <div className="p-8 sm:p-12 text-center max-w-2xl mx-auto">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                <CheckCircle2 className="h-9 w-9" />
              </div>
              <p className="mt-4 text-xs font-bold uppercase tracking-[0.16em] text-amber-700">
                Appointment Confirmed
              </p>
              <h3 className="mt-2 font-serif text-3xl font-semibold text-[#132238]">
                Thank you, {confirmed.patientName}!
              </h3>
              <p className="mt-2 text-sm text-[#132238]/75">
                Your consultation request has been registered. Our care coordinator will
                send your {confirmed.mode === "online" ? "video link" : "clinic directions"}{" "}
                on WhatsApp ({confirmed.phone}).
              </p>

              <div className="mt-8 rounded-2xl border border-slate-900/10 bg-[#faf7f2] p-5 text-left text-sm space-y-3 sm:p-6">
                <div className="flex flex-col gap-0.5 border-b border-slate-900/10 pb-2.5 sm:flex-row sm:justify-between">
                  <span className="text-[#132238]/65">Booking ID</span>
                  <span className="font-mono font-bold text-slate-800">
                    {confirmed.bookingId}
                  </span>
                </div>
                {confirmed.patientId && (
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                    <span className="text-[#132238]/65">Patient ID</span>
                    <span className="font-mono font-bold text-amber-700">
                      {confirmed.patientId}
                    </span>
                  </div>
                )}
                <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                  <span className="text-[#132238]/65">Doctor</span>
                  <span className="font-semibold">{confirmed.doctorName}</span>
                </div>
                {(confirmed.age || confirmed.gender) && (
                  <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                    <span className="text-[#132238]/65">Age / Gender</span>
                    <span className="font-semibold">
                      {confirmed.age ? `${confirmed.age} yrs` : "—"} • {confirmed.gender || "—"}
                    </span>
                  </div>
                )}
                <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                  <span className="text-[#132238]/65">Treatment Focus</span>
                  <span className="font-semibold">{confirmed.treatmentTitle}</span>
                </div>
                <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                  <span className="text-[#132238]/65">Consultation Mode</span>
                  <span className="font-semibold capitalize">
                    {confirmed.mode === "online" ? "Online Video Call" : "In-Clinic Visit"}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
                  <span className="text-[#132238]/65">Date &amp; Time</span>
                  <span className="font-semibold">
                    {confirmed.date} at {confirmed.timeSlot}
                  </span>
                </div>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-2 rounded-full bg-[#132238] px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Book Another Appointment
                </button>
                <Link
                  href="/patient"
                  className="inline-flex items-center gap-2 rounded-full border border-slate-900/15 bg-[#faf7f2] px-6 py-3 text-sm font-semibold text-[#132238] hover:bg-amber-50"
                >
                  View in Patient Portal
                </Link>
              </div>
            </div>
          ) : (
            /* Booking Form Grid */
            <form onSubmit={handleSubmit} className="grid lg:grid-cols-12">
              {/* Left Column: Doctor, Mode, Date & Slot */}
              <div className="space-y-3 bg-[#faf7f2] p-4 sm:p-5 lg:col-span-7 lg:border-r lg:border-slate-900/10">
                {/* Mode Toggle */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#132238]/70">
                    1. Consultation Mode
                  </label>
                  <div className="mt-1.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setMode("online")}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                        mode === "online"
                          ? "border-[#132238] bg-[#132238] text-white shadow-sm"
                          : "border-slate-900/15 bg-white text-[#132238] hover:border-amber-700/40"
                      }`}
                    >
                      <Video className="h-4 w-4" />
                      Online Video Call
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("clinic")}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                        mode === "clinic"
                          ? "border-[#132238] bg-[#132238] text-white shadow-sm"
                          : "border-slate-900/15 bg-white text-[#132238] hover:border-amber-700/40"
                      }`}
                    >
                      <MapPin className="h-4 w-4" />
                      In-Clinic Visit
                    </button>
                  </div>
                </div>

                {/* Doctor & Treatment Selectors */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="doctor-select"
                      className="block text-xs font-bold uppercase tracking-wider text-[#132238]/70"
                    >
                      2. Select Specialist
                    </label>
                    <div className="relative mt-2">
                      <Stethoscope className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-amber-700" />
                      <select
                        id="doctor-select"
                        value={activeDoctor.id}
                        onChange={(e) => onChangeDoctor(e.target.value)}
                        className="w-full rounded-xl border border-slate-900/15 bg-white py-2 pl-9 pr-3 text-sm font-medium text-[#132238] focus:border-amber-700 focus:outline-none"
                      >
                        {doctors.map((doc) => (
                          <option key={doc.id} value={doc.id}>
                            {doc.name} (₹{doc.fee})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="treatment-select"
                      className="block text-xs font-bold uppercase tracking-wider text-[#132238]/70"
                    >
                      3. Health Concern
                    </label>
                    <select
                      id="treatment-select"
                      value={activeTreatment.id}
                      onChange={(e) => onChangeTreatment(e.target.value)}
                      className="mt-2 w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-sm font-medium text-[#132238] focus:border-amber-700 focus:outline-none"
                    >
                      {TREATMENTS.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Date Picker Pills */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#132238]/70">
                    <Calendar className="h-3.5 w-3.5 text-amber-700" />
                    4. Choose Date
                  </label>
                  <div className="mt-1.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {upcomingDays.map((day) => (
                      <button
                        key={day.iso}
                        type="button"
                        onClick={() => setSelectedDate(day.iso)}
                        className={`rounded-xl border px-2 py-1.5 text-center transition-all cursor-pointer ${
                          selectedDate === day.iso
                            ? "border-[#132238] bg-[#132238] text-white shadow-sm"
                            : "border-slate-900/15 bg-white text-[#132238] hover:border-amber-700/40"
                        }`}
                      >
                        <span className="block text-[11px] font-semibold opacity-80">
                          {day.dayLabel}
                        </span>
                        <span className="mt-0.5 block text-xs font-bold">
                          {day.dateLabel}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Time Slots */}
                <div>
                  <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#132238]/70">
                    <Clock className="h-3.5 w-3.5 text-amber-700" />
                    5. Available Time Slots
                  </label>
                  <div className="mt-2 space-y-2">
                    {Object.entries(TIME_SLOTS).map(([period, slots]) => (
                      <div key={period}>
                        <span className="text-[11px] font-semibold text-[#132238]/60">
                          {period}
                        </span>
                        <div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                          {slots.map((slot) => {
                            const isTaken = bookedSlots.includes(slot);
                            return (
                              <button
                                key={slot}
                                type="button"
                                disabled={isTaken}
                                onClick={() => setSelectedSlot(slot)}
                                className={`rounded-lg border py-1.5 text-xs font-semibold transition-all ${
                                  isTaken
                                    ? "border-slate-200 bg-slate-100 text-slate-400 line-through cursor-not-allowed"
                                    : selectedSlot === slot
                                    ? "border-amber-700 bg-amber-700 text-white cursor-pointer"
                                    : "border-slate-900/15 bg-white text-[#132238] hover:border-amber-700/40 cursor-pointer"
                                }`}
                              >
                                {slot}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Patient Details & Summary */}
              <div className="flex flex-col justify-between p-4 sm:p-5 lg:col-span-5">
                <div className="space-y-2.5">
                  <h3 className="font-serif text-lg font-semibold text-[#132238]">
                    Patient Details
                  </h3>

                  {error && (
                    <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="patient-name"
                      className="block text-xs font-semibold text-[#132238]/80"
                    >
                      Full Name *
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-amber-700" />
                      <input
                        id="patient-name"
                        type="text"
                        required
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="e.g. Priya Sharma"
                        className="w-full rounded-xl border border-slate-900/15 py-2 pl-9 pr-3 text-sm focus:border-amber-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="patient-age"
                        className="block text-xs font-semibold text-[#132238]/80"
                      >
                        Age (Years)
                      </label>
                      <input
                        id="patient-age"
                        type="number"
                        min={1}
                        max={120}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="e.g. 32"
                        className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm focus:border-amber-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="patient-gender"
                        className="block text-xs font-semibold text-[#132238]/80"
                      >
                        Gender
                      </label>
                      <select
                        id="patient-gender"
                        value={gender}
                        onChange={(e) =>
                          setGender(e.target.value as "Male" | "Female" | "Other")
                        }
                        className="mt-1 w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-sm focus:border-amber-700 focus:outline-none"
                      >
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="patient-phone"
                      className="block text-xs font-semibold text-[#132238]/80"
                    >
                      Phone / WhatsApp Number *
                    </label>
                    <div className="relative mt-1.5">
                      <Phone className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-amber-700" />
                      <input
                        id="patient-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 92353 84525"
                        className="w-full rounded-xl border border-slate-900/15 py-2 pl-9 pr-3 text-sm focus:border-amber-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="patient-email"
                      className="block text-xs font-semibold text-[#132238]/80"
                    >
                      Email (Optional)
                    </label>
                    <input
                      id="patient-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm focus:border-amber-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="patient-symptoms"
                      className="block text-xs font-semibold text-[#132238]/80"
                    >
                      Brief Health Concern / Symptoms
                    </label>
                    <textarea
                      id="patient-symptoms"
                      rows={2}
                      value={symptoms}
                      onChange={(e) => setSymptoms(e.target.value)}
                      placeholder="Describe your main symptoms or how long you've had this condition..."
                      className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm focus:border-amber-700 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Summary Box & Submit */}
                <div className="mt-3 border-t border-slate-900/10 pt-3">
                  <div className="rounded-xl bg-amber-50/70 p-3 text-xs text-[#132238]">
                    <div className="flex justify-between font-semibold">
                      <span>{activeDoctor.name}</span>
                      <span>₹{activeDoctor.fee}</span>
                    </div>
                    <p className="mt-0.5 text-[#132238]/75">
                      {mode === "online" ? "Online Video" : "In-Clinic"} • {selectedDate} at{" "}
                      {selectedSlot}
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="mt-2.5 w-full rounded-full bg-[#132238] py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                  >
                    {submitting ? "Confirming Appointment..." : "Confirm Appointment"}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
