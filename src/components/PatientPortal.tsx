"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  CreditCard,
  Eye,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Pill,
  Printer,
  RefreshCw,
  User,
  Video,
  X,
} from "lucide-react";
import { DOCTORS, Doctor, TIME_SLOTS, TREATMENTS } from "@/data/clinic";
import type { AppointmentRecord, AppointmentStatus } from "@/lib/appointmentsStore";
import type { PublicPatientUser } from "@/lib/patientsStore";

export const PATIENT_SESSION_KEY = "treevacare_patient_user";

const STATUS_STYLES: Record<AppointmentStatus, string> = {
  Pending: "bg-amber-100 text-amber-800 border-amber-200",
  Confirmed: "bg-sky-100 text-sky-800 border-sky-200",
  "Checked-In": "bg-indigo-100 text-indigo-800 border-indigo-200",
  Completed: "bg-slate-200 text-slate-800 border-slate-300",
  Cancelled: "bg-red-100 text-red-700 border-red-200",
};

export default function PatientPortal() {
  const router = useRouter();
  const [patient, setPatient] = useState<PublicPatientUser | null>(null);
  const [authTab, setAuthTab] = useState<"login" | "register">("login");

  // Login state
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSuccess, setAuthSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Register state
  const [regName, setRegName] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regAge, setRegAge] = useState("");
  const [regGender, setRegGender] = useState<"Male" | "Female" | "Other">("Male");
  const [regPassword, setRegPassword] = useState("");

  // Appointments & Portal state
  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [portalTab, setPortalTab] = useState<"visits" | "prescriptions" | "book">(
    "visits"
  );
  const [visitFilter, setVisitFilter] = useState<"All" | "Active" | "Completed">(
    "All"
  );
  const [previewApt, setPreviewApt] = useState<AppointmentRecord | null>(null);
  const [rxValidityDays, setRxValidityDays] = useState<number>(6);

  // In-Portal Quick Book state
  const [liveDoctors, setLiveDoctors] = useState<Doctor[]>(DOCTORS);
  const [bookDoctorId, setBookDoctorId] = useState(DOCTORS[0].id);
  const [bookTreatmentId, setBookTreatmentId] = useState(TREATMENTS[0].id);
  const [bookMode, setBookMode] = useState<"clinic" | "online">("clinic");
  const [todayIso, setTodayIso] = useState("");
  const [bookDate, setBookDate] = useState("");
  const [bookSlot, setBookSlot] = useState("10:15 AM");
  const [bookBookedSlots, setBookBookedSlots] = useState<string[]>([]);
  const [bookSymptoms, setBookSymptoms] = useState("");
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingMsg, setBookingMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    Promise.resolve().then(() => {
      const today = new Date().toISOString().split("T")[0];
      setTodayIso(today);
      setBookDate(today);
      try {
        const saved = localStorage.getItem(PATIENT_SESSION_KEY);
        if (saved) {
          setPatient(JSON.parse(saved) as PublicPatientUser);
        }
      } catch {
        // Ignore invalid localStorage
      }
    });
  }, []);

  const fetchMyAppointments = useCallback(
    async (silent = false) => {
      if (!patient) return;
      if (!silent) setLoading(true);
      try {
        const res = await fetch(
          `/api/patients/appointments?email=${encodeURIComponent(patient.email)}&phone=${encodeURIComponent(patient.phone)}&patientId=${encodeURIComponent(patient.patientId || "")}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (Array.isArray(data.appointments)) {
          setAppointments(data.appointments);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [patient]
  );

  useEffect(() => {
    if (!patient) return;
    Promise.resolve().then(() => {
      void fetchMyAppointments();
    });

    const intervalId = setInterval(() => {
      void fetchMyAppointments(true);
    }, 2000);

    const handleFocus = () => {
      void fetchMyAppointments(true);
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [patient, fetchMyAppointments]);

  useEffect(() => {
    if (!patient) return;
    fetch("/api/doctors", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.doctors) && d.doctors.length > 0) {
          setLiveDoctors(d.doctors);
        }
      })
      .catch(() => { });
    fetch("/api/settings", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.settings && typeof d.settings.rxValidityDays === "number") {
          setRxValidityDays(d.settings.rxValidityDays || 6);
        }
      })
      .catch(() => { });
  }, [patient]);

  useEffect(() => {
    if (!patient || portalTab !== "book" || !bookDoctorId || !bookDate) return;
    let cancelled = false;
    fetch(
      `/api/appointments?doctorId=${encodeURIComponent(bookDoctorId)}&date=${encodeURIComponent(bookDate)}`,
      { cache: "no-store" }
    )
      .then((r) => r.json())
      .then((d) => {
        if (!cancelled && Array.isArray(d.bookedSlots)) {
          setBookBookedSlots(d.bookedSlots);
        }
      })
      .catch(() => { });
    return () => {
      cancelled = true;
    };
  }, [patient, portalTab, bookDoctorId, bookDate]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setAuthError(data.error || "Invalid credentials.");
        return;
      }

      if (data.accountType === "staff") {
        localStorage.setItem("treevacare_staff_user", JSON.stringify(data.user));
        router.push("/admin");
        return;
      }

      setPatient(data.user);
      localStorage.setItem(PATIENT_SESSION_KEY, JSON.stringify(data.user));
      router.push("/");
    } catch {
      setAuthError("Network error while signing in.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setAuthSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/patients/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName,
          phone: regPhone,
          email: regEmail,
          age: regAge,
          gender: regGender,
          password: regPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setAuthError(data.error || "Could not create account.");
        return;
      }

      // Redirect to Sign In tab after successful registration
      setIdentifier(data.user.email || regEmail);
      setPassword("");
      setRegName("");
      setRegPhone("");
      setRegEmail("");
      setRegAge("");
      setRegGender("Male");
      setRegPassword("");
      setAuthTab("login");
      setAuthSuccess(
        "Patient account created successfully! Please sign in to continue."
      );
    } catch {
      setAuthError("Network error while creating account.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleLogout() {
    setPatient(null);
    setAppointments([]);
    setPassword("");
    localStorage.removeItem(PATIENT_SESSION_KEY);
  }

  function formatRxValidity(dateStr: string): string {
    const days = rxValidityDays || 6;
    const base = new Date(dateStr);
    if (Number.isNaN(base.getTime())) {
      return `${days} Days`;
    }
    base.setDate(base.getDate() + days);
    const formatted = base.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    return `${days} Days (Until ${formatted})`;
  }

  function handlePrintRx(apt: AppointmentRecord) {
    setPreviewApt(apt);
  }

  function triggerIframePrint(apt: AppointmentRecord) {
    const iframe = document.createElement("iframe");
    iframe.style.position = "fixed";
    iframe.style.right = "0";
    iframe.style.bottom = "0";
    iframe.style.width = "0";
    iframe.style.height = "0";
    iframe.style.border = "0";
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      return;
    }

    const latestRx =
      apt.prescriptions && apt.prescriptions.length > 0
        ? apt.prescriptions[apt.prescriptions.length - 1]
        : null;
    const medPrice = latestRx?.medicineTotal ?? apt.medicineTotal ?? 0;

    const summaryHtml = `
      <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px 14px;background:#f8fafc;font-size:11px;line-height:1.6;">
        <div><strong>Prescription Validity:</strong> ${formatRxValidity(apt.date)}</div>
        <div><strong>Consultation Fee:</strong> ₹${apt.fee ?? 0} (${apt.paymentStatus || "Pending"}${apt.paymentMethod ? ` • ${apt.paymentMethod}` : ""})</div>
        ${latestRx ? `<div><strong>Pharmacy Status:</strong> ${latestRx.pharmacyStatus}</div>` : ""}
        ${medPrice > 0 ? `<div><strong>Medicine Price:</strong> ₹${medPrice.toLocaleString("en-IN")}</div>` : ""}
        ${apt.followUpDays ? `<div><strong>Next Follow-Up:</strong> After ${apt.followUpDays} Days</div>` : ""}
        <div style="margin-top:4px;color:#64748b;">Medicine formula is managed confidentially by TreevaCare Pharmacy.</div>
      </div>
    `;

    doc.open();
    doc.write(`
      <html>
        <head>
          <title>TreevaCare Homeopathy — Visit &amp; Pharmacy Slip</title>
          <style>
            @page { size: A4; margin: 0; }
            * { box-sizing: border-box; }
            body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 14mm 16mm; color: #132238; background: #fff; font-size: 11px; }
            .page { position: relative; min-height: calc(297mm - 28mm); display: flex; flex-direction: column; justify-content: space-between; }
            .page > div { position: relative; z-index: 1; }
            .watermark { position: fixed; top: 52%; left: 50%; transform: translate(-50%, -50%); width: 520px; opacity: 0.22; pointer-events: none; z-index: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .header { border-bottom: 1.5px solid #132238; padding-bottom: 10px; margin-bottom: 10px; display: flex; justify-content: space-between; align-items: flex-start; }
            .brand { font-family: Georgia, serif; font-size: 19px; font-weight: 200; }
            .meta { font-size: 10px; color: #475569; margin-top: 2px; line-height: 1.45; }
            .grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 6px 14px; padding: 8px 0 10px 0; border-bottom: 1px solid #cbd5e1; margin-bottom: 12px; font-size: 11px; }
            .lbl { font-size: 9px; text-transform: uppercase; color: #64748b; display: block; }
            .footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid #132238; display: flex; justify-content: space-between; font-size: 10px; color: #64748b; }
          </style>
        </head>
        <body>
          <img class="watermark" src="${window.location.origin}/images/logo-trimmed.png" alt="" />
          <div class="page">
            <div>
              <div class="header">
                <div style="display:flex;align-items:flex-start;gap:10px;">
                  <img src="${window.location.origin}/images/logo-trimmed.png" alt="TreevaCare Logo" style="height:40px;width:auto;object-fit:contain;flex-shrink:0;" />
                  <div>
                    <div class="brand">TreevaCare Homeopathy Clinic</div>
                    <div class="meta">Krishna Complex, Keshavpuram, Kalyanpur, near Cylinder Chauraha, Kanpur 208019 • +91 92353 84525 • care@treevacare.com</div>
                  </div>
                </div>
                <div class="meta" style="text-align:right">
                  ${apt.tokenNumber ? `<div style="font-weight:200;color:#b45309">Token #${apt.tokenNumber}</div>` : ""}
                  <div>Booking ID: ${apt.bookingId}</div>
                  ${apt.patientId ? `<div>Patient ID: ${apt.patientId}</div>` : ""}
                </div>
              </div>
              <div class="grid">
                <div><span class="lbl">Patient</span>${apt.patientName}${apt.age || apt.gender ? ` (${apt.age ? `${apt.age} yrs` : ""}${apt.age && apt.gender ? " / " : ""}${apt.gender || ""})` : ""}</div>
                <div><span class="lbl">Doctor</span>${apt.doctorName}</div>
                <div><span class="lbl">Specialty</span>${apt.treatmentTitle}</div>
                <div><span class="lbl">Schedule</span>${apt.date} • ${apt.timeSlot}</div>
                <div><span class="lbl">Mode</span>${apt.mode.toUpperCase()}</div>
                <div><span class="lbl">Status</span>${apt.status}</div>
              </div>
              <div style="font-size:13px;font-weight:200;margin-bottom:6px;">Consultation &amp; Pharmacy Summary</div>
              ${summaryHtml}
            </div>
            <div class="footer">
              <div>TreevaCare Homeopathy Clinic • Visit &amp; Pharmacy Slip</div>
              <div>${apt.doctorName}</div>
            </div>
          </div>
        </body>
      </html>
    `);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1000);
    }, 150);
  }

  async function handleInPortalBook(e: React.FormEvent) {
    e.preventDefault();
    if (!patient || bookingSubmitting) return;
    setBookingMsg(null);
    const doc = liveDoctors.find((d) => d.id === bookDoctorId) ?? liveDoctors[0];
    const treat =
      TREATMENTS.find((t) => t.id === bookTreatmentId) ?? TREATMENTS[0];
    setBookingSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: patient.name,
          age: patient.age || "",
          gender: patient.gender || "Male",
          phone: patient.phone,
          email: patient.email,
          mode: bookMode,
          doctorId: doc.id,
          doctorName: doc.name,
          treatmentId: treat.id,
          treatmentTitle: treat.title,
          date: bookDate,
          timeSlot: bookSlot,
          symptoms: bookSymptoms,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBookingMsg({
          type: "error",
          text: data.error || "Could not book appointment.",
        });
        return;
      }
      setBookSymptoms("");
      setBookingMsg({
        type: "success",
        text: `Appointment ${data.bookingId} booked! Frontdesk will confirm shortly.`,
      });
      await fetchMyAppointments();
      setPortalTab("visits");
    } catch {
      setBookingMsg({
        type: "error",
        text: "Network error while booking appointment.",
      });
    } finally {
      setBookingSubmitting(false);
    }
  }

  async function handleCancelAppointment(bookingId: string) {
    const res = await fetch(`/api/appointments/${bookingId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Cancelled" }),
    });
    if (res.ok) {
      await fetchMyAppointments();
    }
  }

  /* Login / Register Screen */
  if (!patient) {
    return (
      <div className="min-h-screen bg-[#132238] text-white flex flex-col justify-center px-4 py-10">
        <div className="mx-auto w-full max-w-md">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-amber-300 hover:text-amber-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to TreevaCare Website
          </Link>

          <div className="mt-5 rounded-3xl border border-white/15 bg-white p-6 text-[#132238] shadow-2xl sm:p-8">
            <div className="text-center">
              <img
                src="/images/logo-trimmed.png"
                alt="TreevaCare Homeopathy Logo"
                className="mx-auto h-24 w-auto object-contain"
              />
              <h1 className="mt-4 font-serif text-2xl font-bold text-[#132238]">
                TreevaCare Login
              </h1>
              <p className="mt-1 text-xs text-[#132238]/70">
                Sign in as Patient, Admin, Doctor, or Frontdesk
              </p>
            </div>

            {/* Auth Mode Toggle */}
            <div className="mt-6 grid grid-cols-2 gap-2 rounded-2xl bg-[#faf7f2] p-1.5 border border-slate-900/10">
              <button
                type="button"
                onClick={() => {
                  setAuthTab("login");
                  setAuthError(null);
                }}
                className={`rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${authTab === "login"
                  ? "bg-[#132238] text-amber-300 shadow-sm"
                  : "text-[#132238]/70 hover:text-[#132238]"
                  }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab("register");
                  setAuthError(null);
                  setAuthSuccess(null);
                }}
                className={`rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${authTab === "register"
                  ? "bg-[#132238] text-amber-300 shadow-sm"
                  : "text-[#132238]/70 hover:text-[#132238]"
                  }`}
              >
                New Patient Register
              </button>
            </div>

            {authSuccess && (
              <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-[#132238]">
                {authSuccess}
              </div>
            )}

            {authError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {authTab === "login" ? (
              <form onSubmit={handleLogin} className="mt-5 space-y-4">
                <div>
                  <label
                    htmlFor="patient-identifier"
                    className="block text-xs font-bold text-[#132238]/80"
                  >
                    Email or Phone Number
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-amber-700" />
                    <input
                      id="patient-identifier"
                      type="text"
                      required
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="you@example.com or +91..."
                      className="w-full rounded-xl border border-slate-900/15 py-2.5 pl-9 pr-3 text-base focus:border-amber-700 focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="patient-password"
                    className="block text-xs font-bold text-[#132238]/80"
                  >
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-amber-700" />
                    <input
                      id="patient-password"
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-xl border border-slate-900/15 py-2.5 pl-9 pr-3 text-base focus:border-amber-700 focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#132238] py-3 text-sm font-bold text-white shadow-md hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? "Signing In..." : "Sign In"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="mt-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#132238]/80">
                    Full Name *
                  </label>
                  <div className="relative mt-1">
                    <User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-amber-700" />
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="e.g. Amit Kumar"
                      className="w-full rounded-xl border border-slate-900/15 py-2.5 pl-9 pr-3 text-base focus:border-amber-700 focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#132238]/80">
                    Phone / WhatsApp *
                  </label>
                  <div className="relative mt-1">
                    <Phone className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-amber-700" />
                    <input
                      type="tel"
                      required
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="+91 92353 84525"
                      className="w-full rounded-xl border border-slate-900/15 py-2.5 pl-9 pr-3 text-base focus:border-amber-700 focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#132238]/80">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2.5 text-base focus:border-amber-700 focus:outline-none sm:text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#132238]/80">
                      Age (Years)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={regAge}
                      onChange={(e) => setRegAge(e.target.value)}
                      placeholder="e.g. 32"
                      className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2.5 text-base focus:border-amber-700 focus:outline-none sm:text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#132238]/80">
                      Gender
                    </label>
                    <select
                      value={regGender}
                      onChange={(e) =>
                        setRegGender(e.target.value as "Male" | "Female" | "Other")
                      }
                      className="mt-1 w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2.5 text-base focus:border-amber-700 focus:outline-none sm:text-sm"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#132238]/80">
                    Password (min 6 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Create password"
                    className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2.5 text-base focus:border-amber-700 focus:outline-none sm:text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#132238] py-3 text-sm font-bold text-white shadow-md hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? "Creating Account..." : "Create Patient Account"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* Logged-In Patient Dashboard */
  return (
    <div className="min-h-screen bg-[#faf7f2] text-[#132238]">
      <header className="sticky top-0 z-40 border-b border-slate-900/10 bg-[#132238] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-11 w-13 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-sm">
              <img
                src="/images/logo-trimmed.png"
                alt="TreevaCare Logo"
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <span className="block font-serif text-lg font-bold leading-tight">
                TreevaCare
              </span>
              <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-amber-300">
                Patient Portal
              </span>
            </div>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/15"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-amber-300" />
              Back to Home
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-2 text-xs font-semibold text-amber-200 hover:bg-white/20 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 space-y-5">
        {/* Compact Patient Profile Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-900/10 bg-white px-4 py-3.5 shadow-sm sm:px-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-serif text-lg font-bold text-[#132238] sm:text-xl">
                {patient.name}
              </h1>
              {patient.patientId && (
                <span className="rounded-md bg-[#132238] px-2 py-0.5 font-mono text-[11px] font-bold text-amber-300">
                  {patient.patientId}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#132238]/70 truncate">
              {patient.age ? `${patient.age} yrs • ` : ""}
              {patient.gender ? `${patient.gender} • ` : ""}
              {patient.phone}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void fetchMyAppointments()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-slate-900/15 px-3.5 py-1.5 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>

        {/* Patient KPI Summary Row (2x2 on Mobile, 4-col on Desktop) */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 sm:gap-4">
          <div className="rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#132238]/60">
              Total Visits
            </p>
            <p className="mt-1.5 font-serif text-2xl font-bold text-[#132238] sm:text-3xl">
              {appointments.length}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#132238]/60">
              Active / Upcoming
            </p>
            <p className="mt-1.5 font-serif text-2xl font-bold text-[#132238] sm:text-3xl">
              {
                appointments.filter(
                  (a) =>
                    a.status === "Pending" ||
                    a.status === "Confirmed" ||
                    a.status === "Checked-In"
                ).length
              }
            </p>
          </div>
          <div className="rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#132238]/60">
              Prescriptions (Rx)
            </p>
            <p className="mt-1.5 font-serif text-2xl font-bold text-[#132238] sm:text-3xl">
              {appointments.reduce(
                (sum, a) =>
                  sum +
                  (a.prescriptions?.length ?? (a.doctorNotes?.trim() ? 1 : 0)),
                0
              )}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#132238]/60">
              Total Billing
            </p>
            <p className="mt-1.5 font-serif text-2xl font-bold text-[#132238] sm:text-3xl">
              ₹
              {appointments
                .filter((a) => a.status !== "Cancelled")
                .reduce(
                  (sum, a) =>
                    sum +
                    (a.paymentStatus === "Paid" ? a.fee : 0) +
                    (a.medicineTotal ?? 0),
                  0
                )
                .toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* Mobile-Friendly Portal Navigation Tabs */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-900/10 bg-white p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setPortalTab("visits")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${portalTab === "visits"
              ? "bg-[#132238] text-amber-300 shadow-sm"
              : "text-[#132238]/75 hover:bg-[#faf7f2]"
              }`}
          >
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">My Visits</span>
          </button>
          <button
            type="button"
            onClick={() => setPortalTab("prescriptions")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${portalTab === "prescriptions"
              ? "bg-[#132238] text-amber-300 shadow-sm"
              : "text-[#132238]/75 hover:bg-[#faf7f2]"
              }`}
          >
            <Pill className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Prescriptions</span>
          </button>
          <button
            type="button"
            onClick={() => setPortalTab("book")}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold transition cursor-pointer ${portalTab === "book"
              ? "bg-[#132238] text-amber-300 shadow-sm"
              : "text-[#132238]/75 hover:bg-[#faf7f2]"
              }`}
          >
            <CalendarPlus className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Book New</span>
          </button>
        </div>

        {bookingMsg && (
          <div
            className={`rounded-2xl border p-3.5 text-xs font-semibold flex items-center gap-2 ${bookingMsg.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
              }`}
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {bookingMsg.text}
          </div>
        )}

        {/* TAB 1: MY VISITS */}
        {portalTab === "visits" && (
          <div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-serif text-xl font-semibold text-[#132238]">
                My Appointments ({appointments.length})
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(["All", "Active", "Completed"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setVisitFilter(f)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold cursor-pointer ${visitFilter === f
                      ? "bg-[#132238] text-white"
                      : "bg-white border border-slate-900/10 text-[#132238]"
                      }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {appointments.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-slate-900/10 bg-white p-8 text-center shadow-sm">
                <Calendar className="mx-auto h-10 w-10 text-amber-700/60" />
                <p className="mt-3 font-serif text-lg font-semibold text-[#132238]">
                  No appointments found yet
                </p>
                <p className="mt-1 text-xs text-[#132238]/70">
                  Book your first Ortho, Male Health, or Skin consultation to track it here.
                </p>
                <button
                  type="button"
                  onClick={() => setPortalTab("book")}
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#132238] px-6 py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                >
                  Book Appointment Now
                </button>
              </div>
            ) : (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {appointments
                  .filter((apt) => {
                    if (visitFilter === "Active") {
                      return (
                        apt.status === "Pending" ||
                        apt.status === "Confirmed" ||
                        apt.status === "Checked-In"
                      );
                    }
                    if (visitFilter === "Completed") {
                      return apt.status === "Completed";
                    }
                    return true;
                  })
                  .map((apt) => (
                    <div
                      key={apt.bookingId}
                      className="flex flex-col justify-between rounded-2xl border border-slate-900/10 bg-white p-4 sm:p-5 shadow-sm space-y-4"
                    >
                      <div>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-mono text-xs font-bold text-amber-700">
                                {apt.bookingId}
                              </span>
                              {apt.tokenNumber && (
                                <span className="rounded bg-[#132238] px-2 py-0.5 text-[11px] font-bold text-amber-300">
                                  Token #{apt.tokenNumber}
                                </span>
                              )}
                            </div>
                            <h3 className="mt-1 font-serif text-lg font-bold text-[#132238]">
                              {apt.treatmentTitle}
                            </h3>
                            <p className="text-xs font-medium text-[#132238]/75">
                              {apt.doctorName} • ₹{apt.fee} ({apt.paymentStatus})
                            </p>
                          </div>

                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[apt.status]
                              }`}
                          >
                            {apt.status}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#132238]/80">
                          <span className="inline-flex items-center gap-1 font-medium">
                            <Calendar className="h-3.5 w-3.5 text-amber-700" />
                            {apt.date} at {apt.timeSlot}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            {apt.mode === "online" ? (
                              <>
                                <Video className="h-3.5 w-3.5 text-amber-700" /> Video Call
                              </>
                            ) : (
                              <>
                                <MapPin className="h-3.5 w-3.5 text-amber-700" /> In-Clinic
                              </>
                            )}
                          </span>
                        </div>

                        {apt.prescriptions && apt.prescriptions.length > 0 && (
                          <div className="mt-3 space-y-2">
                            {apt.prescriptions.map((rx, idx) => (
                              <div
                                key={rx.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/70 bg-amber-50/70 px-3 py-2 text-xs"
                              >
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-[#132238]">
                                    Rx #{idx + 1}
                                  </span>
                                  {rx.followUpDays && (
                                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                                      {rx.followUpDays}d Follow-Up
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {typeof rx.medicineTotal === "number" &&
                                    rx.medicineTotal > 0 && (
                                      <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                                        ₹{rx.medicineTotal}
                                      </span>
                                    )}
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900">
                                    Pharmacy: {rx.pharmacyStatus}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-900/10 pt-3">
                        {(apt.status === "Pending" || apt.status === "Confirmed") && (
                          <button
                            type="button"
                            onClick={() => void handleCancelAppointment(apt.bookingId)}
                            className="rounded-full border border-red-200 px-3.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePrintRx(apt)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/15 px-4 py-1.5 text-xs font-bold text-[#132238] hover:bg-slate-100 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View / Print Slip
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: MY PRESCRIPTIONS */}
        {portalTab === "prescriptions" && (
          <div className="space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#132238]">
              My Prescriptions &amp; Medicines
            </h2>
            {appointments.every(
              (a) =>
                (!a.prescriptions || a.prescriptions.length === 0) &&
                !a.doctorNotes?.trim()
            ) ? (
              <div className="rounded-2xl border border-slate-900/10 bg-white p-8 text-center shadow-sm">
                <Pill className="mx-auto h-10 w-10 text-amber-700/60" />
                <p className="mt-3 font-serif text-lg font-semibold text-[#132238]">
                  No prescriptions yet
                </p>
                <p className="mt-1 text-xs text-[#132238]/70">
                  Your pharmacy preparation status and follow-up schedule will appear here after consultation.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {appointments
                  .filter(
                    (a) =>
                      (a.prescriptions && a.prescriptions.length > 0) ||
                      Boolean(a.doctorNotes?.trim())
                  )
                  .map((apt) => (
                    <div
                      key={`rx-card-${apt.bookingId}`}
                      className="rounded-2xl border border-slate-900/10 bg-white p-4 sm:p-5 shadow-sm space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-900/10 pb-3">
                        <div>
                          <p className="font-mono text-xs font-bold text-amber-700">
                            {apt.bookingId} • {apt.date}
                          </p>
                          <p className="font-serif text-base font-bold text-[#132238]">
                            {apt.doctorName}
                          </p>
                          <p className="text-xs text-[#132238]/70">
                            {apt.treatmentTitle}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePrintRx(apt)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#132238] px-3.5 py-1.5 text-xs font-bold text-amber-300 cursor-pointer"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          Print Slip
                        </button>
                      </div>

                      {apt.prescriptions && apt.prescriptions.length > 0 ? (
                        <div className="space-y-2.5">
                          {apt.prescriptions.map((rx, idx) => (
                            <div
                              key={rx.id}
                              className="rounded-xl border border-amber-200 bg-[#faf7f2] p-3 text-xs space-y-1.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 font-bold text-[#132238]">
                                <div className="flex items-center gap-1.5">
                                  <span>Rx #{idx + 1}</span>
                                  {rx.followUpDays && (
                                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 border border-amber-200">
                                      Follow-Up: {rx.followUpDays} Days
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  {typeof rx.medicineTotal === "number" &&
                                    rx.medicineTotal > 0 && (
                                      <span className="inline-flex items-center gap-0.5 rounded bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-800 border border-emerald-200">
                                        <CreditCard className="h-3 w-3" /> ₹
                                        {rx.medicineTotal}
                                      </span>
                                    )}
                                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-900">
                                    Pharmacy: {rx.pharmacyStatus}
                                  </span>
                                </div>
                              </div>
                              <p className="text-[11px] text-[#132238]/70">
                                Remedy preparation is handled by TreevaCare Pharmacy.
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-[#132238]/70">
                          Consultation recorded • Follow-up &amp; pharmacy details available on your visit slip.
                        </p>
                      )}
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: IN-PORTAL QUICK BOOKING */}
        {portalTab === "book" && (
          <form
            onSubmit={handleInPortalBook}
            className="mx-auto max-w-2xl rounded-2xl border border-slate-900/10 bg-white p-5 sm:p-6 shadow-sm space-y-4"
          >
            <div>
              <h2 className="font-serif text-xl font-bold text-[#132238]">
                Book a Consultation
              </h2>
              <p className="text-xs text-[#132238]/70">
                Booking as <strong>{patient.name}</strong> ({patient.phone})
              </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Doctor
                </label>
                <select
                  value={bookDoctorId}
                  onChange={(e) => setBookDoctorId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-sm"
                >
                  {liveDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} (₹{d.fee})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Specialty
                </label>
                <select
                  value={bookTreatmentId}
                  onChange={(e) => setBookTreatmentId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-sm"
                >
                  {TREATMENTS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Mode
                </label>
                <select
                  value={bookMode}
                  onChange={(e) =>
                    setBookMode(e.target.value as "clinic" | "online")
                  }
                  className="mt-1 w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-sm"
                >
                  <option value="clinic">In-Clinic Visit</option>
                  <option value="online">Online Video Call</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Date
                </label>
                <input
                  type="date"
                  required
                  min={todayIso || undefined}
                  value={bookDate}
                  onChange={(e) => setBookDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Time Slot
                </label>
                <select
                  value={bookSlot}
                  onChange={(e) => setBookSlot(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-sm"
                >
                  {Object.values(TIME_SLOTS)
                    .flat()
                    .map((slot) => {
                      const isTaken = bookBookedSlots.includes(slot);
                      return (
                        <option key={slot} value={slot} disabled={isTaken}>
                          {slot}
                          {isTaken ? " (Booked)" : ""}
                        </option>
                      );
                    })}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#132238]/80">
                Symptoms / Health Concern
              </label>
              <textarea
                rows={3}
                value={bookSymptoms}
                onChange={(e) => setBookSymptoms(e.target.value)}
                placeholder="Describe your symptoms or concern..."
                className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={bookingSubmitting}
              className="w-full rounded-full bg-[#132238] py-3 text-sm font-bold text-amber-300 hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {bookingSubmitting ? "Booking Appointment..." : "Confirm Booking"}
            </button>
          </form>
        )}
      </main>

      {/* In-Page Prescription Preview Modal */}
      {previewApt && (
        <div
          onClick={() => setPreviewApt(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#132238]/65 p-2.5 sm:p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4 text-[11px]"
          >
            <img
              src="/images/logo-trimmed.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute left-1/2 top-1/2 z-0 w-72 sm:w-[400px] -translate-x-1/2 -translate-y-1/2 opacity-[0.22]"
            />
            <div className="relative z-10 flex items-start justify-between gap-3 border-b border-[#132238] pb-2.5">
              <div className="flex items-start gap-2.5">
                <img
                  src="/images/logo-trimmed.png"
                  alt="TreevaCare Logo"
                  className="h-10 w-auto shrink-0 object-contain"
                />
                <div>
                  <h3 className="font-serif text-lg font-semibold text-[#132238]">
                    TreevaCare Homeopathy Clinic
                  </h3>
                  <p className="text-[10px] text-[#132238]/70">
                    Krishna Complex, Keshavpuram, Kalyanpur, Kanpur • +91 92353 84525
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <div className="text-right text-[10px] text-[#132238]/80">
                  {previewApt.tokenNumber && (
                    <p className="font-semibold text-amber-700">
                      Token #{previewApt.tokenNumber}
                    </p>
                  )}
                  <p>Booking: {previewApt.bookingId}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewApt(null)}
                  className="rounded-lg p-1 text-[#132238]/60 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 border-b border-slate-200 pb-2.5">
              <div>
                <span className="block text-[9px] uppercase text-[#132238]/55">
                  Patient
                </span>
                <span>{previewApt.patientName}</span>
              </div>
              <div>
                <span className="block text-[9px] uppercase text-[#132238]/55">
                  Doctor
                </span>
                <span>{previewApt.doctorName}</span>
              </div>
              <div>
                <span className="block text-[9px] uppercase text-[#132238]/55">
                  Schedule
                </span>
                <span>
                  {previewApt.date} • {previewApt.timeSlot}
                </span>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-slate-200 bg-[#faf7f2] p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-[#132238]">
                  Consultation &amp; Pharmacy Summary
                </p>
                <span className="rounded-md bg-amber-100/80 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                  Validity: {formatRxValidity(previewApt.date)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="block text-[9px] uppercase text-[#132238]/55">
                    Status
                  </span>
                  <span className="font-semibold text-[#132238]">
                    {previewApt.status}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase text-[#132238]/55">
                    Consultation Fee
                  </span>
                  <span className="font-semibold text-[#132238]">
                    ₹{previewApt.fee ?? 0} ({previewApt.paymentStatus || "Pending"})
                  </span>
                </div>
                {previewApt.prescriptions &&
                  previewApt.prescriptions.length > 0 && (() => {
                    const latestRx =
                      previewApt.prescriptions[
                      previewApt.prescriptions.length - 1
                      ];
                    const medPrice =
                      latestRx.medicineTotal ?? previewApt.medicineTotal ?? 0;
                    const isCompleted =
                      latestRx.pharmacyStatus === "Dispensed" ||
                      latestRx.pharmacyStatus === "Prepared";
                    return (
                      <>
                        <div>
                          <span className="block text-[9px] uppercase text-[#132238]/55">
                            Pharmacy Status
                          </span>
                          <span
                            className={`font-semibold ${latestRx.pharmacyStatus === "Dispensed"
                              ? "text-emerald-700"
                              : "text-amber-800"
                              }`}
                          >
                            {latestRx.pharmacyStatus}
                          </span>
                          {(medPrice > 0 || isCompleted) && (
                            <span className="mt-0.5 block font-semibold text-emerald-700">
                              Medicine Price: ₹
                              {medPrice.toLocaleString("en-IN")}
                            </span>
                          )}
                        </div>
                      </>
                    );
                  })()}
                {previewApt.followUpDays && (
                  <div>
                    <span className="block text-[9px] uppercase text-[#132238]/55">
                      Next Follow-Up
                    </span>
                    <span className="font-semibold text-[#132238]">
                      After {previewApt.followUpDays} Days
                    </span>
                  </div>
                )}
              </div>
              <p className="pt-1 text-[11px] text-[#132238]/65">
                Medicine formula is managed confidentially by TreevaCare Pharmacy.
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setPreviewApt(null)}
                className="rounded-full border border-slate-900/15 px-4 py-1.5 text-xs font-semibold text-[#132238] cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => triggerIframePrint(previewApt)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#132238] px-4 py-1.5 text-xs font-bold text-amber-300 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / Save PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
