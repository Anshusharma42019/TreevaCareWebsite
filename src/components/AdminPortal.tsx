"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Bell,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  Eye,
  FileText,
  History,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Menu,
  Pill,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Settings,
  Shield,
  Stethoscope,
  UserCheck,
  UserPlus,
  Users,
  Video,
  X,
} from "lucide-react";
import { DOCTORS, Doctor, TIME_SLOTS, TREATMENTS } from "@/data/clinic";
import type {
  AppointmentRecord,
  AppointmentStatus,
  MedicineItem,
  PrescriptionEntry,
} from "@/lib/appointmentsStore";
import type { PublicPatientUser } from "@/lib/patientsStore";
import type { PrescriptionRecord } from "@/lib/prescriptionsStore";
import type { ClinicSettings } from "@/lib/settingsStore";
import type { PublicStaffUser, StaffRole } from "@/lib/staffStore";

const SESSION_KEY = "treevacare_staff_user";

const DEFAULT_CLINIC_SETTINGS: ClinicSettings = {
  id: "clinic-default",
  clinicName: "TreevaCare Homeopathy Clinic",
  tagline: "Holistic Constitutional & Classical Homeopathic Care",
  address:
    "Krishna Complex, Keshavpuram, Kalyanpur, near Cylinder Chauraha, Kanpur, Uttar Pradesh 208019",
  phone: "+91 92353 84525",
  email: "care@treevacare.com",
  regNo: "TC-DEL-2026/0481",
  timings: "Mon–Sat, 9:30 AM – 8:00 PM",
  rxValidityDays: 6,
};

const STATUS_STYLES: Record<AppointmentStatus, string> = {
  Pending: "bg-amber-100 text-amber-800 border-amber-200",
  Confirmed: "bg-sky-100 text-sky-800 border-sky-200",
  "Checked-In": "bg-indigo-100 text-indigo-800 border-indigo-200",
  Completed: "bg-slate-200 text-slate-800 border-slate-300",
  Cancelled: "bg-red-100 text-red-700 border-red-200",
};

const ROLE_META: Record<
  StaffRole,
  { title: string; subtitle: string; badge: string }
> = {
  admin: {
    title: "Admin Dashboard",
    subtitle: "Clinic analytics, appointments & staff registration",
    badge: "Administrator",
  },
  manager: {
    title: "Manager Dashboard",
    subtitle: "Clinic operations, appointments, billing & staff oversight",
    badge: "Manager",
  },
  doctor: {
    title: "Doctor Dashboard",
    subtitle: "Your patient queue, symptoms & homeopathic Rx",
    badge: "Physician",
  },
  frontdesk: {
    title: "Frontdesk Dashboard",
    subtitle: "Reception check-ins, confirmations & walk-in bookings",
    badge: "Frontdesk",
  },
  pharmacy: {
    title: "Pharmacy Dashboard",
    subtitle: "Dispense doctor-prescribed homeopathic remedies",
    badge: "Pharmacy",
  },
};

type AdminSection =
  | "overview"
  | "appointments"
  | "patients"
  | "prescriptions"
  | "billing"
  | "doctors"
  | "staff"
  | "settings";
type DoctorSection = "queue" | "completed";
type FrontdeskSection = "reception" | "doctors";
type PharmacySection = "queue" | "dispensed";

function DownwardSelect({
  value,
  onChange,
  options,
}: {
  value: string;
  onChange: (val: string) => void;
  options: { value: string; label: string }[];
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleOutside);
    }
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const selectedLabel =
    options.find((o) => o.value === value)?.label ?? value;

  return (
    <div ref={containerRef} className="relative mt-1">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-left text-sm text-[#132238] focus:border-amber-700 focus:outline-none cursor-pointer"
      >
        <span className="truncate">{selectedLabel}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-[#132238]/60 transition-transform ${open ? "rotate-180" : ""
            }`}
        />
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-900/15 bg-white py-1 shadow-xl">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                onChange(opt.value);
                setOpen(false);
              }}
              className={`block w-full px-3 py-2 text-left text-sm transition cursor-pointer ${opt.value === value
                ? "bg-[#132238] font-semibold text-amber-300"
                : "text-[#132238] hover:bg-amber-50"
                }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function matchesDoctorUser(
  item: AppointmentRecord,
  user: PublicStaffUser | null
): boolean {
  if (!user || user.role !== "doctor") return true;
  if (user.doctorId && item.doctorId === user.doctorId) return true;
  if (item.doctorId === user.id) return true;
  return item.doctorName.toLowerCase() === user.name.toLowerCase();
}

export default function AdminPortal() {
  const router = useRouter();
  const [currentUser, setCurrentUser] = useState<PublicStaffUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginRole, setLoginRole] = useState<StaffRole>("admin");
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Role-specific active sidebar section
  const [adminSection, setAdminSection] = useState<AdminSection>("overview");
  const [doctorSection, setDoctorSection] = useState<DoctorSection>("queue");
  const [frontdeskSection, setFrontdeskSection] =
    useState<FrontdeskSection>("reception");
  const [pharmacySection, setPharmacySection] =
    useState<PharmacySection>("queue");
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);

  const [appointments, setAppointments] = useState<AppointmentRecord[]>([]);
  const [staffList, setStaffList] = useState<PublicStaffUser[]>([]);
  const [liveDoctors, setLiveDoctors] = useState<Doctor[]>(DOCTORS);
  const [patientsList, setPatientsList] = useState<PublicPatientUser[]>([]);
  const [patientDirectorySearch, setPatientDirectorySearch] = useState("");
  const [prescriptionsList, setPrescriptionsList] = useState<
    PrescriptionRecord[]
  >([]);
  const [rxFilter, setRxFilter] = useState<
    "All" | "Pending" | "Prepared" | "Dispensed"
  >("All");
  const [rxSearch, setRxSearch] = useState("");
  const [clinicSettings, setClinicSettings] = useState<ClinicSettings>(
    DEFAULT_CLINIC_SETTINGS
  );
  const [settingsDraft, setSettingsDraft] = useState<ClinicSettings>(
    DEFAULT_CLINIC_SETTINGS
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMsg, setSettingsMsg] = useState<string | null>(null);
  const [editingDoctorFeeId, setEditingDoctorFeeId] = useState<string | null>(
    null
  );
  const [doctorFeeDraft, setDoctorFeeDraft] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"All" | AppointmentStatus>("All");

  // Doctor notes / structured medicine builder modal state
  const [editingAppointment, setEditingAppointment] =
    useState<AppointmentRecord | null>(null);
  const [notesDraft, setNotesDraft] = useState<string>("");
  const [symptomsDraft, setSymptomsDraft] = useState<string>("");
  const [followUpDraft, setFollowUpDraft] = useState<number>(15);
  const [pendingMedicines, setPendingMedicines] = useState<MedicineItem[]>([]);
  const [medName, setMedName] = useState<string>("");
  const [medDoseForm, setMedDoseForm] = useState<string>(
    "Drops (Dilution / Tincture)"
  );
  const [medQty, setMedQty] = useState<string>("10");
  const [medFrequency, setMedFrequency] = useState<string>("BD (Twice Daily)");
  const [medTiming, setMedTiming] = useState<string>("After Food");
  const [medDuration, setMedDuration] = useState<string>("1 Month");
  const [medCustomDoseForm, setMedCustomDoseForm] = useState<string>("");
  const [medCustomFrequency, setMedCustomFrequency] = useState<string>("");
  const [medCustomDuration, setMedCustomDuration] = useState<string>("");
  const [medCustomTiming, setMedCustomTiming] = useState<string>("");
  const [savingId, setSavingId] = useState<string | null>(null);

  // Reschedule modal state
  const [rescheduleTarget, setRescheduleTarget] =
    useState<AppointmentRecord | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState<string>("");
  const [rescheduleSlot, setRescheduleSlot] = useState<string>("10:15 AM");
  const [rescheduleError, setRescheduleError] = useState<string | null>(null);

  // Payment collection modal state
  const [paymentTarget, setPaymentTarget] =
    useState<AppointmentRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "Cash" | "Card">("UPI");

  // Patient ID / Phone History Lookup modal state
  const [historyQuery, setHistoryQuery] = useState<string>("");
  const [historyModalOpen, setHistoryModalOpen] = useState<boolean>(false);
  const [historyLoading, setHistoryLoading] = useState<boolean>(false);
  const [historyResult, setHistoryResult] = useState<{
    patient: PublicPatientUser | null;
    patientId: string | null;
    appointments: AppointmentRecord[];
  } | null>(null);
  const [expandedRxId, setExpandedRxId] = useState<string | null>(null);
  const [expandedSymptomsId, setExpandedSymptomsId] = useState<string | null>(
    null
  );
  const [expandedConsultRxId, setExpandedConsultRxId] = useState<string | null>(
    null
  );
  const [printPreview, setPrintPreview] = useState<{
    apt: AppointmentRecord;
    type: "slip" | "rx";
  } | null>(null);
  const [pricingTarget, setPricingTarget] = useState<{
    apt: AppointmentRecord;
    rx: PrescriptionEntry;
    dispenseAfter?: boolean;
  } | null>(null);
  const [pricingItems, setPricingItems] = useState<MedicineItem[]>([]);
  const [pricingManualTotal, setPricingManualTotal] = useState<string>("");
  const [pricingError, setPricingError] = useState<string | null>(null);

  // Frontdesk walk-in booking modal state
  const [showWalkIn, setShowWalkIn] = useState<boolean>(false);
  const [walkInName, setWalkInName] = useState("");
  const [walkInAge, setWalkInAge] = useState("");
  const [walkInGender, setWalkInGender] = useState<"Male" | "Female" | "Other">("Male");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [walkInMode, setWalkInMode] = useState<"clinic" | "online">("clinic");
  const [walkInDoctorId, setWalkInDoctorId] = useState(DOCTORS[0].id);
  const [walkInTreatmentId, setWalkInTreatmentId] = useState(TREATMENTS[0].id);
  const [walkInSlot, setWalkInSlot] = useState("10:15 AM");
  const [walkInSymptoms, setWalkInSymptoms] = useState("");
  const [walkInBookedSlots, setWalkInBookedSlots] = useState<string[]>([]);
  const [walkInError, setWalkInError] = useState<string | null>(null);
  const [walkInLookup, setWalkInLookup] = useState("");
  const [walkInLookupMsg, setWalkInLookupMsg] = useState<string | null>(null);
  const [walkInSubmitting, setWalkInSubmitting] = useState(false);

  // Admin register staff form state
  const [regRole, setRegRole] = useState<StaffRole>("doctor");
  const [bulkStaffPayload, setBulkStaffPayload] = useState("");
  const [bulkImporting, setBulkImporting] = useState(false);
  const [bulkResultMsg, setBulkResultMsg] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [regName, setRegName] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [regQualification, setRegQualification] = useState("BHMS, MD (Hom.)");
  const [regSpecialty, setRegSpecialty] = useState("Ortho & Joint Care");
  const [regFee, setRegFee] = useState("200");
  const [regMessage, setRegMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [registering, setRegistering] = useState(false);

  // Restore session from localStorage; redirect unauthenticated visitors to unified login
  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const saved = localStorage.getItem(SESSION_KEY);
        if (saved) {
          setCurrentUser(JSON.parse(saved) as PublicStaffUser);
        } else {
          router.replace("/patient");
        }
      } catch {
        router.replace("/patient");
      } finally {
        setAuthChecked(true);
      }
    });
  }, [router]);

  const fetchAppointments = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/appointments", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data.appointments)) {
        setAppointments(data.appointments);
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const fetchStaff = useCallback(async () => {
    try {
      const res = await fetch("/api/staff", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data.staff)) {
        setStaffList(data.staff);
      }
    } catch {
      // Ignore transient error
    }
  }, []);

  const fetchDoctors = useCallback(async () => {
    try {
      const res = await fetch("/api/doctors", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data.doctors) && data.doctors.length > 0) {
        setLiveDoctors(data.doctors);
      }
    } catch {
      // Fallback to DOCTORS
    }
  }, []);

  const fetchPatients = useCallback(async () => {
    try {
      const res = await fetch("/api/patients", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data.patients)) {
        setPatientsList(data.patients);
      }
    } catch {
      // Ignore transient error
    }
  }, []);

  const fetchPrescriptions = useCallback(async () => {
    try {
      const res = await fetch("/api/prescriptions", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data.prescriptions)) {
        setPrescriptionsList(data.prescriptions);
      }
    } catch {
      // Ignore transient error
    }
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch("/api/settings", { cache: "no-store" });
      const data = await res.json();
      if (data.settings) {
        setClinicSettings(data.settings);
        setSettingsDraft(data.settings);
      }
    } catch {
      // Fallback to defaults
    }
  }, []);

  useEffect(() => {
    if (!currentUser) return;
    Promise.resolve().then(() => {
      void fetchAppointments();
      void fetchDoctors();
      void fetchSettings();
      if (currentUser.role === "admin" || currentUser.role === "manager") {
        void fetchStaff();
        void fetchPatients();
        void fetchPrescriptions();
      }
    });

    // Auto-sync appointments across Frontdesk, Doctor, and Admin every 5s and on window focus
    const intervalId = setInterval(() => {
      void fetchAppointments(true);
    }, 2000);

    const handleFocus = () => {
      void fetchAppointments(true);
    };
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [currentUser, fetchAppointments, fetchDoctors, fetchStaff]);

  function selectLoginRole(targetRole: StaffRole) {
    setLoginRole(targetRole);
    setLoginError(null);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);

    try {
      const res = await fetch("/api/staff/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          role: loginRole,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setLoginError(data.error || "Invalid credentials.");
        return;
      }

      setCurrentUser(data.user);
      setAdminSection("overview");
      setDoctorSection("queue");
      setFrontdeskSection("reception");
      setStatusFilter("All");
      setSearch("");
      localStorage.setItem(SESSION_KEY, JSON.stringify(data.user));
    } catch {
      setLoginError("Network error while signing in.");
    } finally {
      setLoggingIn(false);
    }
  }

  function handleLogout() {
    setCurrentUser(null);
    setLoginPassword("");
    localStorage.removeItem(SESSION_KEY);
    router.push("/");
  }

  async function handleRegisterStaff(e: React.FormEvent) {
    e.preventDefault();
    setRegMessage(null);
    setRegistering(true);

    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: regName,
          email: regEmail,
          password: regPassword,
          role: regRole,
          ...(regRole === "doctor"
            ? {
              qualification: regQualification,
              specialty: regSpecialty,
              fee: Number(regFee) || 200,
            }
            : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setRegMessage({
          type: "error",
          text: data.error || "Could not register staff account.",
        });
        return;
      }

      setStaffList((prev) => [...prev, data.user]);
      void fetchDoctors();
      const roleLabel =
        regRole === "doctor"
          ? "Doctor"
          : regRole === "pharmacy"
            ? "Pharmacy"
            : regRole === "manager"
              ? "Manager"
              : regRole === "admin"
                ? "Admin"
                : "Frontdesk";
      setRegMessage({
        type: "success",
        text: `${roleLabel} account created for ${data.user.name} (${data.user.email}). They can now log in.`,
      });
      setRegName("");
      setRegEmail("");
      setRegPassword("");
    } catch {
      setRegMessage({
        type: "error",
        text: "Network error while creating account.",
      });
    } finally {
      setRegistering(false);
    }
  }

  async function handleBulkStaffImport() {
    setBulkResultMsg(null);
    if (!bulkStaffPayload.trim()) {
      setBulkResultMsg({
        type: "error",
        text: "Please paste a valid JSON staff payload first.",
      });
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(bulkStaffPayload);
    } catch {
      setBulkResultMsg({
        type: "error",
        text: "Invalid JSON format. Please check syntax.",
      });
      return;
    }

    setBulkImporting(true);
    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (!res.ok) {
        setBulkResultMsg({
          type: "error",
          text: data.error || "Could not import staff payload.",
        });
        return;
      }

      const insertedCount = Array.isArray(data.inserted) ? data.inserted.length : 0;
      const skippedCount = Array.isArray(data.skipped) ? data.skipped.length : 0;
      await fetchStaff();
      await fetchDoctors();
      setBulkResultMsg({
        type: "success",
        text: `Imported ${insertedCount} staff account(s) into DB${skippedCount > 0 ? ` (${skippedCount} skipped/already exists)` : ""
          }.`,
      });
      if (insertedCount > 0) {
        setBulkStaffPayload("");
      }
    } catch {
      setBulkResultMsg({
        type: "error",
        text: "Network error while importing staff payload.",
      });
    } finally {
      setBulkImporting(false);
    }
  }

  async function handleToggleStaffActive(staff: PublicStaffUser) {
    const res = await fetch(`/api/staff/${staff.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !staff.active }),
    });
    const data = await res.json();
    if (res.ok && data.user) {
      setStaffList((prev) =>
        prev.map((s) => (s.id === staff.id ? data.user : s))
      );
      void fetchDoctors();
    }
  }

  async function handleUpdateDoctorFee(staffId: string) {
    const numericFee = Number(doctorFeeDraft);
    if (!Number.isFinite(numericFee) || numericFee < 0) return;
    setSavingId(staffId);
    try {
      const res = await fetch(`/api/staff/${staffId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fee: numericFee }),
      });
      const data = await res.json();
      if (res.ok && data.user) {
        setStaffList((prev) =>
          prev.map((s) => (s.id === staffId ? data.user : s))
        );
        void fetchDoctors();
        setEditingDoctorFeeId(null);
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMsg(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clinicName: settingsDraft.clinicName,
          tagline: settingsDraft.tagline,
          address: settingsDraft.address,
          phone: settingsDraft.phone,
          email: settingsDraft.email,
          regNo: settingsDraft.regNo,
          timings: settingsDraft.timings,
          rxValidityDays: Number(settingsDraft.rxValidityDays) || 6,
        }),
      });
      const data = await res.json();
      if (res.ok && data.settings) {
        setClinicSettings(data.settings);
        setSettingsDraft(data.settings);
        setSettingsMsg("Clinic settings saved and applied to prescriptions.");
      }
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleStatusUpdate(bookingId: string, status: AppointmentStatus) {
    setSavingId(bookingId);
    try {
      const res = await fetch(`/api/appointments/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (res.ok && data.appointment) {
        setAppointments((prev) =>
          prev.map((a) => (a.bookingId === bookingId ? data.appointment : a))
        );
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handlePharmacyStatusUpdate(
    bookingId: string,
    pharmacyStatus: "Pending" | "Prepared" | "Dispensed"
  ) {
    if (pharmacyStatus === "Dispensed") {
      const apt = appointments.find((a) => a.bookingId === bookingId);
      const latestRx =
        apt?.prescriptions && apt.prescriptions.length > 0
          ? apt.prescriptions[apt.prescriptions.length - 1]
          : null;
      if (apt && latestRx && !(latestRx.medicineTotal && latestRx.medicineTotal > 0)) {
        openPricingModal(apt, latestRx, true);
        return;
      }
    }

    setSavingId(bookingId);
    try {
      const res = await fetch(`/api/appointments/${bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pharmacyStatus }),
      });
      const data = await res.json();
      if (res.ok && data.appointment) {
        setAppointments((prev) =>
          prev.map((a) => (a.bookingId === bookingId ? data.appointment : a))
        );
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handleWalkInLookup() {
    const q = walkInLookup.trim();
    if (!q) return;
    setWalkInLookupMsg(null);
    try {
      const res = await fetch(
        `/api/patients/history?q=${encodeURIComponent(q)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      const foundPatient = data.patient;
      const latestApt = Array.isArray(data.appointments) ? data.appointments[0] : null;
      if (foundPatient || latestApt) {
        setWalkInName(foundPatient?.name || latestApt?.patientName || "");
        setWalkInPhone(foundPatient?.phone || latestApt?.phone || "");
        setWalkInAge(foundPatient?.age || latestApt?.age || "");
        const g = foundPatient?.gender || latestApt?.gender;
        if (g === "Male" || g === "Female" || g === "Other") {
          setWalkInGender(g);
        }
        const pid = data.patientId ? ` (${data.patientId})` : "";
        const visitCount = Array.isArray(data.appointments) ? data.appointments.length : 0;
        setWalkInLookupMsg(
          `Found: ${foundPatient?.name || latestApt?.patientName}${pid} • ${visitCount} previous visit(s)`
        );
      } else {
        setWalkInLookupMsg("No existing patient found. Enter details below.");
      }
    } catch {
      setWalkInLookupMsg("Could not search patient history.");
    }
  }

  async function handleOpenHistory(query: string) {
    const q = query.trim();
    if (!q) return;
    setHistoryQuery(q);
    setExpandedRxId(null);
    setExpandedSymptomsId(null);
    setHistoryModalOpen(true);
    setHistoryLoading(true);
    try {
      const res = await fetch(
        `/api/patients/history?q=${encodeURIComponent(q)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (res.ok) {
        setHistoryResult({
          patient: data.patient ?? null,
          patientId: data.patientId ?? null,
          appointments: Array.isArray(data.appointments) ? data.appointments : [],
        });
      }
    } finally {
      setHistoryLoading(false);
    }
  }

  function buildCurrentMedicineItem(): MedicineItem | null {
    if (!medName.trim()) return null;
    return {
      name: medName.trim(),
      doseForm:
        medDoseForm === "Custom"
          ? medCustomDoseForm.trim() || "Custom"
          : medDoseForm,
      quantity: medQty.trim() || "10",
      frequency:
        medFrequency === "Custom"
          ? medCustomFrequency.trim() || "Custom"
          : medFrequency,
      timing:
        medTiming === "Custom" ? medCustomTiming.trim() || "Custom" : medTiming,
      duration:
        medDuration === "Custom"
          ? medCustomDuration.trim() || "Custom"
          : medDuration,
    };
  }

  function handleAddMedicineItem() {
    const item = buildCurrentMedicineItem();
    if (!item) return;
    setPendingMedicines((prev) => [...prev, item]);
    setMedName("");
  }

  function formatMedicineSummary(items: MedicineItem[]): string {
    return items
      .map(
        (m, i) =>
          `${i + 1}. ${m.name} — ${m.quantity} ${m.doseForm.split(" ")[0]} | ${m.frequency} | ${m.timing} | ${m.duration}`
      )
      .join("\n");
  }

  async function handleSaveDoctorNotes(markCompleted: boolean, addPrescription = true) {
    if (!editingAppointment) return;
    const finalItems = [...pendingMedicines];
    const currentItem = buildCurrentMedicineItem();
    if (currentItem) {
      finalItems.push(currentItem);
    }

    const formattedSummary =
      finalItems.length > 0 ? formatMedicineSummary(finalItems) : notesDraft.trim();
    const cleanedSymptoms = symptomsDraft.trim();
    if (!formattedSummary && (!cleanedSymptoms || markCompleted)) return;

    setSavingId(editingAppointment.bookingId);
    try {
      const res = await fetch(`/api/appointments/${editingAppointment.bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symptoms: cleanedSymptoms,
          ...(formattedSummary ? { doctorNotes: formattedSummary } : {}),
          medicineItems: finalItems,
          followUpDays: followUpDraft,
          addPrescription: Boolean(addPrescription && formattedSummary),
          ...(markCompleted ? { status: "Completed" } : {}),
        }),
      });
      const data = await res.json();
      if (res.ok && data.appointment) {
        setAppointments((prev) =>
          prev.map((a) =>
            a.bookingId === editingAppointment.bookingId ? data.appointment : a
          )
        );
        setEditingAppointment(null);
        setPendingMedicines([]);
        setMedName("");
        setNotesDraft("");
        setSymptomsDraft("");
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handleCollectPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!paymentTarget) return;
    setSavingId(paymentTarget.bookingId);
    try {
      const res = await fetch(`/api/appointments/${paymentTarget.bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentStatus: "Paid",
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (res.ok && data.appointment) {
        setAppointments((prev) =>
          prev.map((a) =>
            a.bookingId === paymentTarget.bookingId ? data.appointment : a
          )
        );
        setPaymentTarget(null);
      }
    } finally {
      setSavingId(null);
    }
  }

  async function handleRescheduleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!rescheduleTarget || !rescheduleDate) return;
    setRescheduleError(null);
    setSavingId(rescheduleTarget.bookingId);
    try {
      const res = await fetch(`/api/appointments/${rescheduleTarget.bookingId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: rescheduleDate,
          timeSlot: rescheduleSlot,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRescheduleError(data.error || "Unable to reschedule.");
        return;
      }
      if (data.appointment) {
        setAppointments((prev) =>
          prev.map((a) =>
            a.bookingId === rescheduleTarget.bookingId ? data.appointment : a
          )
        );
        setRescheduleTarget(null);
      }
    } finally {
      setSavingId(null);
    }
  }

  function openPricingModal(
    apt: AppointmentRecord,
    rx: PrescriptionEntry,
    dispenseAfter = false
  ) {
    setPricingTarget({ apt, rx, dispenseAfter });
    setPricingError(null);
    const items = (rx.items ?? []).map((item) => ({ ...item }));
    setPricingItems(items);
    const initialTotal =
      typeof rx.medicineTotal === "number"
        ? String(rx.medicineTotal)
        : items.reduce((sum, i) => sum + (Number(i.price) || 0), 0) > 0
          ? String(items.reduce((sum, i) => sum + (Number(i.price) || 0), 0))
          : "";
    setPricingManualTotal(initialTotal);
  }

  async function handleSaveMedicinePrice(e: React.FormEvent) {
    e.preventDefault();
    if (!pricingTarget) return;
    setPricingError(null);
    const itemsSum = pricingItems.reduce(
      (sum, item) => sum + (Number(item.price) || 0),
      0
    );
    const totalAmount =
      pricingItems.length > 0 && itemsSum > 0
        ? itemsSum
        : Number(pricingManualTotal) || 0;

    if (pricingTarget.dispenseAfter && totalAmount <= 0) {
      setPricingError(
        "Medicine price is mandatory before marking as Dispensed."
      );
      return;
    }

    setSavingId(pricingTarget.apt.bookingId);
    try {
      const res = await fetch("/api/prescriptions", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rxId: pricingTarget.rx.id,
          items: pricingItems,
          medicineTotal: totalAmount,
        }),
      });
      if (res.ok) {
        if (pricingTarget.dispenseAfter) {
          await fetch(`/api/appointments/${pricingTarget.apt.bookingId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ pharmacyStatus: "Dispensed" }),
          });
        }
        await fetchAppointments();
        if (historyModalOpen && historyQuery.trim()) {
          void handleOpenHistory(historyQuery);
        }
        setPricingTarget(null);
      }
    } finally {
      setSavingId(null);
    }
  }

  function formatRxValidity(dateStr: string): string {
    const days = clinicSettings.rxValidityDays || 6;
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

  function formatDoseText(quantity: string, doseForm: string): string {
    if (doseForm === "Mother Tincture (Q)") {
      return `${quantity} Drops (Q)`;
    }
    const cleanForm = doseForm.replace(/\s*\([^)]*\)/g, "").trim();
    return `${quantity} ${cleanForm || doseForm}`;
  }

  function handlePrintDocument(apt: AppointmentRecord, type: "slip" | "rx") {
    setPrintPreview({ apt, type });
  }

  function triggerIframePrint(apt: AppointmentRecord, type: "slip" | "rx") {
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

    const title =
      type === "rx"
        ? "TreevaCare Homeopathy — Prescription (Rx)"
        : "TreevaCare Homeopathy — In-Clinic Token & Receipt";

    const latestRx =
      apt.prescriptions && apt.prescriptions.length > 0
        ? apt.prescriptions[apt.prescriptions.length - 1]
        : null;
    const medTotal = latestRx?.medicineTotal ?? apt.medicineTotal ?? 0;
    const showItemPrices = Boolean(
      latestRx?.items?.some((m) => typeof m.price === "number" && m.price > 0) ||
        medTotal > 0
    );

    const rxBodyHtml =
      latestRx?.items && latestRx.items.length > 0
        ? `<table style="width:100%;border-collapse:collapse;margin-top:8px;font-size:11px;">
             <thead>
               <tr style="background:#f8fafc;border-top:1px solid #cbd5e1;border-bottom:1px solid #132238;text-align:left;color:#475569;font-size:9.5px;text-transform:uppercase;letter-spacing:0.04em;">
                 <th style="padding:6px;font-weight:200;">#</th>
                 <th style="padding:6px 8px;font-weight:200;">Medicine Name</th>
                 <th style="padding:6px 8px;font-weight:200;">Dose &amp; Form</th>
                 <th style="padding:6px 8px;font-weight:200;">Frequency</th>
                 <th style="padding:6px 8px;font-weight:200;">Timing</th>
                 <th style="padding:6px;font-weight:200;">Duration</th>
                 ${showItemPrices ? `<th style="padding:6px 8px;font-weight:200;text-align:right;">Price (₹)</th>` : ""}
               </tr>
             </thead>
             <tbody>
               ${latestRx.items
          .map(
            (m, idx) => `
                 <tr style="border-bottom:1px solid #e2e8f0;">
                   <td style="padding:7px 6px;font-weight:200;color:#b45309;">${idx + 1}</td>
                   <td style="padding:7px 8px;font-weight:200;color:#132238;">${m.name}</td>
                   <td style="padding:7px 8px;">${formatDoseText(m.quantity, m.doseForm)}</td>
                   <td style="padding:7px 8px;">${m.frequency}</td>
                   <td style="padding:7px 8px;">${m.timing}</td>
                   <td style="padding:7px 6px;font-weight:400;">${m.duration}</td>
                   ${showItemPrices ? `<td style="padding:7px 8px;text-align:right;font-weight:600;">${typeof m.price === "number" && m.price > 0 ? `₹${m.price.toLocaleString("en-IN")}` : "—"}</td>` : ""}
                 </tr>`
          )
          .join("")}
             </tbody>
           </table>`
        : `<div style="white-space:pre-line;margin-top:8px;line-height:1.5;font-size:11px;">${apt.doctorNotes || "To be updated by physician."}</div>`;

    const medicineBillHtml =
      medTotal > 0
        ? `<div style="margin-top:10px;display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-top:1px solid #cbd5e1;font-size:11.5px;color:#132238;">
             <div><strong>Pharmacy Status:</strong> ${latestRx?.pharmacyStatus ?? apt.pharmacyStatus ?? "Pending"}</div>
             <div style="font-size:12.5px;"><strong>Total Medicine Bill: ₹${medTotal.toLocaleString("en-IN")}</strong></div>
           </div>`
        : "";

    doc.open();
    doc.write(`
      <html>
        <head>
          <title>${title}</title>
          <style>
            @page { size: A4; margin: 0; }
            * { box-sizing: border-box; }
            body { font-family: 'Segoe UI', Arial, sans-serif; margin: 0; padding: 14mm 16mm; color: #132238; background: #fff; font-size: 11px; }
            .page { position: relative; min-height: calc(297mm - 28mm); display: flex; flex-direction: column; justify-content: space-between; }
            .page > div { position: relative; z-index: 1; }
            .watermark { position: fixed; top: 52%; left: 50%; transform: translate(-50%, -50%); width: 520px; opacity: 0.22; pointer-events: none; z-index: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .top-accent { height: 3px; background: linear-gradient(90deg, #132238 0%, #b45309 100%); margin-bottom: 12px; }
            .letterhead { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid #132238; padding-bottom: 10px; margin-bottom: 10px; gap: 16px; }
            .brand { font-family: Georgia, serif; font-size: 19px; font-weight: 200; color: #132238; }
            .tagline { font-size: 9.5px; font-weight: 200; color: #b45309; margin-top: 2px; text-transform: uppercase; letter-spacing: 0.06em; }
            .clinic-meta { font-size: 10px; color: #475569; margin-top: 3px; line-height: 1.4; }
            .ref-box { text-align: right; font-size: 10px; color: #334155; line-height: 1.55; white-space: nowrap; flex-shrink: 0; }
            .token-badge { font-size: 11px; font-weight: 200; color: #b45309; }
            .patient-strip { display: grid; grid-template-columns: 1.3fr 1fr 1fr; gap: 6px 16px; padding: 8px 0 10px 0; border-bottom: 1px solid #cbd5e1; margin-bottom: 14px; font-size: 11px; }
            .lbl { font-size: 9px; font-weight: 200; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; display: block; margin-bottom: 1px; }
            .val { font-weight: 400; color: #132238; }
            .symptoms { margin-bottom: 10px; font-size: 11px; color: #132238; }
            .rx-title { font-size: 13.5px; font-weight: 200; color: #132238; margin-bottom: 6px; display: flex; align-items: center; gap: 6px; }
            .rx-sym { font-size: 20px; font-family: Georgia, serif; color: #b45309; line-height: 1; }
            .followup-row { margin-top: 14px; display: flex; justify-content: space-between; align-items: center; padding-top: 8px; border-top: 1px solid #e2e8f0; font-size: 11px; }
            .note { margin-top: 6px; font-size: 10px; color: #475569; line-height: 1.45; }
            .footer { margin-top: 24px; padding-top: 10px; border-top: 1px solid #132238; display: flex; justify-content: space-between; align-items: flex-end; font-size: 10px; color: #64748b; }
            .sig { border-top: 1px solid #132238; width: 175px; padding-top: 4px; text-align: center; font-weight: 200; color: #132238; font-size: 11px; }
            .sig-sub { font-size: 9.5px; font-weight: 400; color: #64748b; margin-top: 1px; }
          </style>
        </head>
        <body>
          <img class="watermark" src="${window.location.origin}/images/logo-trimmed.png" alt="" />
          <div class="page">
            <div>
              <div class="top-accent"></div>
              <div class="letterhead">
                <div style="display:flex;align-items:flex-start;gap:10px;">
                  <img src="${window.location.origin}/images/logo-trimmed.png" alt="TreevaCare Logo" style="height:44px;width:auto;object-fit:contain;flex-shrink:0;" />
                  <div>
                    <div class="brand">${clinicSettings.clinicName}</div>
                    <div class="tagline">${clinicSettings.tagline}</div>
                    <div class="clinic-meta">
                      ${clinicSettings.address} • Ph: ${clinicSettings.phone} • ${clinicSettings.email}<br/>
                      Clinic Reg. No: ${clinicSettings.regNo} • Timings: ${clinicSettings.timings}
                    </div>
                  </div>
                </div>
                <div class="ref-box">
                  ${apt.tokenNumber ? `<div class="token-badge">Token #${apt.tokenNumber}</div>` : ""}
                  <div>Ref / Booking ID: ${apt.bookingId}</div>
                  ${apt.patientId ? `<div>Patient ID: ${apt.patientId}</div>` : ""}
                  <div>Date: ${apt.date} • ${apt.timeSlot}</div>
                </div>
              </div>

              <div class="patient-strip">
                <div>
                  <span class="lbl">Patient Name &amp; Age</span>
                  <span class="val">${apt.patientName}${apt.age || apt.gender ? ` (${apt.age ? `${apt.age} yrs` : ""}${apt.age && apt.gender ? " / " : ""}${apt.gender || ""})` : ""}</span>
                </div>
                <div>
                  <span class="lbl">Contact Number</span>
                  <span class="val">${apt.phone}</span>
                </div>
                <div>
                  <span class="lbl">Consulting Physician</span>
                  <span class="val">${apt.doctorName}</span>
                </div>
                <div>
                  <span class="lbl">Department / Specialty</span>
                  <span class="val">${apt.treatmentTitle}</span>
                </div>
                <div>
                  <span class="lbl">Consultation Mode</span>
                  <span class="val">${apt.mode === "online" ? "Online Video Consultation" : "In-Clinic Visit"}</span>
                </div>
                ${type === "slip"
        ? `<div>
                  <span class="lbl">Fee Status</span>
                  <span class="val">₹${apt.fee} (${apt.paymentStatus}${apt.paymentMethod ? ` • ${apt.paymentMethod}` : ""})</span>
                </div>`
        : `<div>
                  <span class="lbl">Prescription Validity</span>
                  <span class="val">${formatRxValidity(apt.date)}</span>
                </div>`
      }
              </div>

              ${type === "rx"
        ? `<div>
                       ${role !== "pharmacy" && role !== "frontdesk"
          ? `<div class="symptoms">Chief Complaints / Symptoms: ${apt.symptoms || "N/A"}</div>`
          : ""
        }
                       <div class="rx-title">
                         <span class="rx-sym">&#8478;</span>
                         <span>Prescribed Homeopathic Medicines</span>
                       </div>
                       ${rxBodyHtml}
                       ${medicineBillHtml}
                       <div class="followup-row">
                         <div>Next Follow-Up: ${apt.followUpDays ? `After ${apt.followUpDays} Days` : "As advised"}</div>
                         <div>Refill Reference: ${apt.patientId || apt.bookingId}</div>
                       </div>
                       <div class="note">
                         Dietary &amp; Dosage Precautions: Maintain a 15–30 minute gap before and after taking homeopathic remedies. Avoid coffee, mint, camphor, or raw onion/garlic near dosage time.
                       </div>
                     </div>`
        : `<div style="padding:10px 0;font-size:11.5px;color:#132238;">
                       In-Clinic Token &amp; Consultation Receipt<br/>
                       Please present this slip at the TreevaCare reception desk. Your consultation token is #${apt.tokenNumber ?? "—"}.
                     </div>`
      }
            </div>

            <div class="footer">
              <div>
                <div>Not valid for medico-legal purposes • Please bring Patient ID on next visit</div>
                <div>TreevaCare Homeopathy Clinic • Kanpur</div>
              </div>
              <div class="sig">
                ${apt.doctorName}
                <div class="sig-sub">${apt.treatmentTitle}</div>
              </div>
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

  function handleExportCsv() {
    const headers = [
      "BookingID",
      "Token",
      "PatientName",
      "Age",
      "Gender",
      "Phone",
      "Doctor",
      "Specialty",
      "Mode",
      "Date",
      "TimeSlot",
      "Status",
      "Fee",
      "PaymentStatus",
      "PaymentMethod",
      "DoctorNotes",
    ];
    const rows = visibleAppointments.map((a) =>
      [
        a.bookingId,
        a.tokenNumber ?? "",
        a.patientName,
        a.age ?? "",
        a.gender ?? "",
        a.phone,
        a.doctorName,
        a.treatmentTitle,
        a.mode,
        a.date,
        a.timeSlot,
        a.status,
        a.fee,
        a.paymentStatus,
        a.paymentMethod ?? "",
        (a.doctorNotes || "").replace(/"/g, '""'),
      ]
        .map((v) => `"${v}"`)
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "treevacare-appointments.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  useEffect(() => {
    if (!showWalkIn || !walkInDoctorId) return;
    let cancelled = false;
    const todayIso = new Date().toISOString().split("T")[0];

    async function loadWalkInSlots() {
      try {
        const res = await fetch(
          `/api/appointments?doctorId=${encodeURIComponent(walkInDoctorId)}&date=${encodeURIComponent(todayIso)}`,
          { cache: "no-store" }
        );
        const data = await res.json();
        if (!cancelled && Array.isArray(data.bookedSlots)) {
          const taken = data.bookedSlots as string[];
          setWalkInBookedSlots(taken);
          if (taken.includes(walkInSlot)) {
            const allSlots = Object.values(TIME_SLOTS).flat();
            const firstFree = allSlots.find((s) => !taken.includes(s));
            if (firstFree) setWalkInSlot(firstFree);
          }
        }
      } catch {
        // Ignore transient fetch error
      }
    }

    void loadWalkInSlots();
    return () => {
      cancelled = true;
    };
  }, [showWalkIn, walkInDoctorId, walkInSlot]);

  async function handleCreateWalkIn(e: React.FormEvent) {
    e.preventDefault();
    if (walkInSubmitting) return;
    setWalkInError(null);
    if (!walkInName.trim() || !walkInPhone.trim()) return;
    const doc = liveDoctors.find((d) => d.id === walkInDoctorId) ?? liveDoctors[0];
    const treat =
      TREATMENTS.find((t) => t.id === walkInTreatmentId) ?? TREATMENTS[0];
    const todayIso = new Date().toISOString().split("T")[0];

    setWalkInSubmitting(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientName: walkInName,
          age: walkInAge,
          gender: walkInGender,
          phone: walkInPhone,
          mode: walkInMode,
          doctorId: doc.id,
          doctorName: doc.name,
          treatmentId: treat.id,
          treatmentTitle: treat.title,
          date: todayIso,
          timeSlot: walkInSlot,
          symptoms: walkInSymptoms,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setWalkInError(data.error || "Could not create walk-in booking.");
        return;
      }

      setShowWalkIn(false);
      setWalkInName("");
      setWalkInAge("");
      setWalkInGender("Male");
      setWalkInPhone("");
      setWalkInSymptoms("");
      setWalkInError(null);
      fetchAppointments();
    } finally {
      setWalkInSubmitting(false);
    }
  }

  const role = currentUser?.role ?? null;

  const visibleAppointments = !currentUser
    ? []
    : appointments.filter((item) => {
      if (!matchesDoctorUser(item, currentUser)) return false;
      if (currentUser.role === "doctor") {
        if (item.status === "Pending" || item.status === "Cancelled") {
          return false;
        }
        if (doctorSection === "queue" && item.status === "Completed") {
          return false;
        }
        if (doctorSection === "completed" && item.status !== "Completed") {
          return false;
        }
      }
      if (currentUser.role === "pharmacy") {
        const hasRx =
          (item.prescriptions && item.prescriptions.length > 0) ||
          Boolean(item.doctorNotes?.trim());
        if (!hasRx) return false;
        const pStatus = item.pharmacyStatus ?? "Pending";
        if (pharmacySection === "queue" && pStatus === "Dispensed") return false;
        if (pharmacySection === "dispensed" && pStatus !== "Dispensed") return false;
      }
      if (statusFilter !== "All" && item.status !== statusFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          item.patientName.toLowerCase().includes(q) ||
          (item.patientId && item.patientId.toLowerCase().includes(q)) ||
          item.bookingId.toLowerCase().includes(q) ||
          item.phone.toLowerCase().includes(q) ||
          item.treatmentTitle.toLowerCase().includes(q)
        );
      }
      return true;
    });

  const stats = (() => {
    const base =
      currentUser?.role === "doctor"
        ? appointments.filter(
          (a) =>
            matchesDoctorUser(a, currentUser) &&
            a.status !== "Pending" &&
            a.status !== "Cancelled"
        )
        : appointments;
    const revenue = base
      .filter((a) => a.status !== "Cancelled")
      .reduce((sum, a) => sum + a.fee, 0);
    const bySpecialty = TREATMENTS.map((t) => {
      const items = base.filter(
        (a) => a.treatmentId === t.id && a.status !== "Cancelled"
      );
      return {
        id: t.id,
        title: t.title,
        count: items.length,
        revenue: items.reduce((s, a) => s + a.fee, 0),
      };
    });
    const byDoctor = liveDoctors.map((doc) => {
      const items = base.filter(
        (a) =>
          (a.doctorId === doc.id ||
            a.doctorName.toLowerCase() === doc.name.toLowerCase()) &&
          a.status !== "Cancelled"
      );
      return {
        id: doc.id,
        name: doc.name,
        specialty: doc.specialty,
        total: items.length,
        completed: items.filter((a) => a.status === "Completed").length,
        revenue: items.reduce((s, a) => s + a.fee, 0),
      };
    });
    return {
      total: base.length,
      pending: base.filter((a) => a.status === "Pending").length,
      confirmed: base.filter((a) => a.status === "Confirmed").length,
      checkedIn: base.filter((a) => a.status === "Checked-In").length,
      completed: base.filter((a) => a.status === "Completed").length,
      revenue,
      bySpecialty,
      byDoctor,
    };
  })();

  /* While checking session or redirecting unauthenticated users */
  if (!authChecked || !currentUser || !role) {
    return (
      <div className="min-h-screen bg-[#132238] text-white flex items-center justify-center px-4">
        <p className="text-sm text-slate-200">Redirecting...</p>
      </div>
    );
  }

  /* Reusable Appointments Table Component */
  function renderAppointmentsWorkspace() {
    return (
      <>
        {/* Patient ID / Phone Lookup Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleOpenHistory(historyQuery);
          }}
          className="flex flex-col gap-3 rounded-2xl border border-amber-300/60 bg-amber-50/60 p-4 shadow-sm sm:flex-row sm:items-center"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-900 shrink-0">
            <History className="h-4 w-4 text-amber-700" />
            Patient ID / Phone History:
          </div>
          <div className="flex flex-1 gap-2">
            <input
              type="text"
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              placeholder="Enter Patient ID (e.g. PT-2026-1001) or Phone..."
              className="flex-1 rounded-xl border border-slate-900/15 bg-white px-3.5 py-2 text-sm focus:border-amber-700 focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 rounded-xl bg-[#132238] px-4 py-2 text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
            >
              View Medicine History
            </button>
          </div>
        </form>

        {/* Toolbar: Search, Filter & Walk-in / Refresh */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm md:flex-row md:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#132238]/50" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Patient ID, name, Booking ID, or phone..."
              className="w-full rounded-xl border border-slate-900/15 bg-[#faf7f2] py-2 pl-9 pr-3 text-sm focus:border-amber-700 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                "All",
                "Pending",
                "Confirmed",
                "Checked-In",
                "Completed",
                "Cancelled",
              ] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${statusFilter === st
                  ? "bg-[#132238] text-white"
                  : "bg-[#faf7f2] text-[#132238]/75 hover:bg-slate-200/70"
                  }`}
              >
                {st}
              </button>
            ))}

            {(role === "frontdesk" || role === "admin" || role === "manager") && (
              <button
                type="button"
                onClick={() => setShowWalkIn(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-1.5 text-xs font-bold text-[#132238] hover:bg-amber-300 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Walk-In Booking
              </button>
            )}

            {(role === "admin" || role === "manager") && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 px-3 py-1.5 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>
            )}

            <button
              type="button"
              onClick={() => void fetchAppointments()}
              className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 px-3 py-1.5 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>

        {/* Mobile Appointment Cards (no horizontal scroll) */}
        <div className="mt-5 space-y-3 md:hidden">
          {visibleAppointments.length === 0 ? (
            <div className="rounded-2xl border border-slate-900/10 bg-white p-6 text-center text-sm text-[#132238]/60">
              No appointments match your current filter.
            </div>
          ) : (
            visibleAppointments.map((apt) => (
              <div
                key={apt.bookingId}
                className="rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-xs font-bold text-amber-700">
                        {apt.bookingId}
                      </span>
                      {apt.patientId && (
                        <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                          {apt.patientId}
                        </span>
                      )}
                      {apt.tokenNumber && (
                        <span className="rounded bg-[#132238] px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                          Token #{apt.tokenNumber}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-semibold text-[#132238]">
                      {apt.patientName}
                    </p>
                    <p className="text-xs text-[#132238]/70">
                      {apt.age ? `${apt.age} yrs • ` : ""}
                      {apt.gender ? `${apt.gender} • ` : ""}
                      {apt.phone}
                    </p>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_STYLES[apt.status]
                        }`}
                    >
                      {apt.status}
                    </span>
                    <p className="mt-1 text-[11px] font-semibold">
                      <span
                        className={
                          apt.paymentStatus === "Paid"
                            ? "text-amber-700"
                            : "text-red-200"
                        }
                      >
                        {apt.paymentStatus}
                        {apt.paymentMethod ? ` (${apt.paymentMethod})` : ""}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-[#faf7f2] p-3 text-xs space-y-1">
                  <div className="flex flex-wrap justify-between gap-1 font-semibold text-[#132238]">
                    <span>{apt.treatmentTitle}</span>
                    <span>
                      {apt.date} • {apt.timeSlot}
                    </span>
                  </div>
                  {role !== "doctor" && (
                    <p className="text-[#132238]/75">
                      {apt.doctorName} (₹{apt.fee}) •{" "}
                      {apt.mode === "online" ? "Video Call" : "In-Clinic"}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(role === "frontdesk" || role === "admin" || role === "manager") &&
                    apt.status === "Pending" && (
                      <button
                        type="button"
                        disabled={savingId === apt.bookingId}
                        onClick={() => handleStatusUpdate(apt.bookingId, "Confirmed")}
                        className="rounded-lg bg-sky-200 px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        Confirm
                      </button>
                    )}
                  {(role === "frontdesk" || role === "admin" || role === "manager") &&
                    apt.status === "Confirmed" && (
                      <button
                        type="button"
                        disabled={savingId === apt.bookingId}
                        onClick={() => handleStatusUpdate(apt.bookingId, "Checked-In")}
                        className="rounded-lg bg-[#132238] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        Check-In
                      </button>
                    )}
                  {(role === "doctor" || role === "admin" || role === "manager") && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingAppointment(apt);
                        setNotesDraft(apt.doctorNotes || "");
                        setSymptomsDraft(apt.symptoms || "");
                        setFollowUpDraft(apt.followUpDays ?? 15);
                      }}
                      className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#132238] cursor-pointer"
                    >
                      {apt.doctorNotes ? "Edit Rx" : "Consult / Rx"}
                    </button>
                  )}
                  {(role === "frontdesk" || role === "admin" || role === "manager") &&
                    apt.paymentStatus === "Unpaid" &&
                    apt.status !== "Cancelled" && (
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentTarget(apt);
                          setPaymentMethod("UPI");
                        }}
                        className="rounded-lg border border-amber-200/40 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 cursor-pointer"
                      >
                        Collect Fee
                      </button>
                    )}
                  {(role === "frontdesk" || role === "admin" || role === "manager") &&
                    apt.status !== "Cancelled" &&
                    apt.status !== "Completed" && (
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget(apt);
                          setRescheduleDate(apt.date);
                          setRescheduleSlot(apt.timeSlot);
                          setRescheduleError(null);
                        }}
                        className="rounded-lg border border-slate-900/15 px-3 py-1.5 text-xs font-semibold text-[#132238] cursor-pointer"
                      >
                        Reschedule
                      </button>
                    )}
                  <button
                    type="button"
                    onClick={() => void handleOpenHistory(apt.patientId || apt.phone)}
                    className="rounded-lg border border-amber-200/30 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 cursor-pointer"
                  >
                    History ({apt.prescriptions?.length ?? (apt.doctorNotes ? 1 : 0)})
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handlePrintDocument(apt, role === "doctor" ? "rx" : "slip")
                    }
                    className="rounded-lg border border-slate-900/15 px-3 py-1.5 text-xs font-semibold text-[#132238] cursor-pointer"
                  >
                    {role === "doctor" ? "Print Rx" : "Slip"}
                  </button>
                  {(role === "frontdesk" || role === "admin" || role === "manager") &&
                    apt.status !== "Cancelled" &&
                    apt.status !== "Completed" && (
                      <button
                        type="button"
                        disabled={savingId === apt.bookingId}
                        onClick={() => handleStatusUpdate(apt.bookingId, "Cancelled")}
                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Appointments Table */}
        <div className="mt-4 lg:mt-0 hidden overflow-hidden rounded-2xl border border-slate-900/10 bg-white shadow-sm md:block lg:flex lg:flex-col lg:flex-1 lg:min-h-0">
          <div className="max-h-[540px] lg:max-h-none lg:flex-1 lg:min-h-0 overflow-x-auto overflow-y-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 z-10 border-b border-slate-900/10 bg-[#faf7f2] text-xs font-bold uppercase tracking-wider text-[#132238]/70">
                <tr>
                  <th className="px-5 py-3.5">Booking &amp; Patient</th>
                  <th className="px-5 py-3.5">Specialty</th>
                  {role !== "doctor" && <th className="px-5 py-3.5">Doctor</th>}
                  <th className="px-5 py-3.5">Schedule &amp; Mode</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/10">
                {visibleAppointments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={role === "doctor" ? 5 : 6}
                      className="px-5 py-10 text-center text-sm text-[#132238]/60"
                    >
                      No appointments match your current filter.
                    </td>
                  </tr>
                ) : (
                  visibleAppointments.map((apt) => (
                    <tr key={apt.bookingId} className="hover:bg-[#faf7f2]/60">
                      <td className="px-5 py-4 align-top">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-xs font-bold text-amber-700">
                            {apt.bookingId}
                          </span>
                          {apt.patientId && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                              {apt.patientId}
                            </span>
                          )}
                          {apt.tokenNumber && (
                            <span className="rounded bg-[#132238] px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                              Token #{apt.tokenNumber}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 font-semibold text-[#132238]">
                          {apt.patientName}
                        </p>
                        {(apt.age || apt.gender) && (
                          <p className="text-[11px] font-medium text-[#132238]/75">
                            {apt.age ? `${apt.age} yrs` : ""}
                            {apt.age && apt.gender ? " • " : ""}
                            {apt.gender || ""}
                          </p>
                        )}
                        <p className="text-xs text-[#132238]/70">{apt.phone}</p>
                      </td>

                      <td className="px-5 py-4 align-top max-w-xs">
                        <span className="inline-block rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900">
                          {apt.treatmentTitle}
                        </span>
                      </td>

                      {role !== "doctor" && (
                        <td className="px-5 py-4 align-top">
                          <p className="font-medium text-[#132238]">{apt.doctorName}</p>
                          <p className="text-xs text-[#132238]/65">₹{apt.fee}</p>
                        </td>
                      )}

                      <td className="px-5 py-4 align-top">
                        <p className="font-medium text-[#132238]">
                          {apt.date} • {apt.timeSlot}
                        </p>
                        <span className="mt-1 inline-flex items-center gap-1 text-xs text-[#132238]/70">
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
                      </td>

                      <td className="px-5 py-4 align-top">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLES[apt.status]
                            }`}
                        >
                          {apt.status}
                        </span>
                        <p className="mt-1.5 text-[11px] font-semibold">
                          <span
                            className={
                              apt.paymentStatus === "Paid"
                                ? "text-amber-700"
                                : "text-red-200"
                            }
                          >
                            {apt.paymentStatus}
                            {apt.paymentMethod ? ` (${apt.paymentMethod})` : ""}
                          </span>
                        </p>
                        {(role === "admin" || role === "manager") &&
                          typeof apt.medicineTotal === "number" &&
                          apt.medicineTotal > 0 && (
                            <p className="mt-1 inline-block rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                              Med: ₹{apt.medicineTotal.toLocaleString("en-IN")}
                            </p>
                          )}
                      </td>

                      <td className="px-5 py-4 align-top text-right">
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {(role === "frontdesk" || role === "admin" || role === "manager") &&
                            apt.status === "Pending" && (
                              <button
                                type="button"
                                disabled={savingId === apt.bookingId}
                                onClick={() =>
                                  handleStatusUpdate(apt.bookingId, "Confirmed")
                                }
                                className="rounded-lg bg-sky-200 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700 cursor-pointer"
                              >
                                Confirm
                              </button>
                            )}

                          {(role === "frontdesk" || role === "admin" || role === "manager") &&
                            apt.status === "Confirmed" && (
                              <button
                                type="button"
                                disabled={savingId === apt.bookingId}
                                onClick={() =>
                                  handleStatusUpdate(apt.bookingId, "Checked-In")
                                }
                                className="rounded-lg bg-[#132238] px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                              >
                                Check-In
                              </button>
                            )}

                          {(role === "doctor" || role === "admin" || role === "manager") && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAppointment(apt);
                                setNotesDraft("");
                                setSymptomsDraft(apt.symptoms || "");
                                setFollowUpDraft(apt.followUpDays ?? 15);
                              }}
                              className="rounded-lg bg-amber-400 px-2.5 py-1 text-xs font-bold text-[#132238] hover:bg-amber-300 cursor-pointer"
                            >
                              {apt.doctorNotes ? "Add Rx" : "Consult / Rx"}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              void handleOpenHistory(apt.patientId || apt.phone)
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-200/30 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                          >
                            <History className="h-3 w-3" />
                            History ({apt.prescriptions?.length ?? (apt.doctorNotes ? 1 : 0)})
                          </button>

                          {(role === "frontdesk" || role === "admin" || role === "manager") &&
                            apt.paymentStatus === "Unpaid" &&
                            apt.status !== "Cancelled" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPaymentTarget(apt);
                                  setPaymentMethod("UPI");
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-amber-200/40 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                              >
                                <CreditCard className="h-3 w-3" />
                                Collect Fee
                              </button>
                            )}

                          {(role === "frontdesk" || role === "admin" || role === "manager") &&
                            apt.status !== "Cancelled" &&
                            apt.status !== "Completed" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setRescheduleTarget(apt);
                                  setRescheduleDate(apt.date);
                                  setRescheduleSlot(apt.timeSlot);
                                  setRescheduleError(null);
                                }}
                                className="rounded-lg border border-slate-900/15 px-2.5 py-1 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
                              >
                                Reschedule
                              </button>
                            )}

                          <button
                            type="button"
                            onClick={() =>
                              handlePrintDocument(
                                apt,
                                role === "doctor" ? "rx" : "slip"
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-900/15 px-2.5 py-1 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
                          >
                            <Printer className="h-3 w-3" />
                            {role === "doctor" ? "Print Rx" : "Slip"}
                          </button>

                          {(role === "frontdesk" || role === "admin" || role === "manager") &&
                            apt.status !== "Cancelled" &&
                            apt.status !== "Completed" && (
                              <button
                                type="button"
                                disabled={savingId === apt.bookingId}
                                onClick={() =>
                                  handleStatusUpdate(apt.bookingId, "Cancelled")
                                }
                                className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                Cancel
                              </button>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[#faf7f2] text-[#132238] flex flex-col lg:flex-row">
      {/* Left Role-Based Sidebar */}
      <aside className="w-full shrink-0 bg-[#132238] text-white lg:w-64 lg:h-screen flex flex-col justify-between">
        <div>
          {/* Brand + Mobile Hamburger */}
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5 sm:px-5 lg:py-5">
            <div className="flex items-center gap-2.5">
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
                  {ROLE_META[role].badge}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 text-white lg:hidden cursor-pointer"
              aria-label="Toggle dashboard menu"
            >
              {mobileNavOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* Role-Specific Sidebar Navigation */}
          <nav className={`p-4 space-y-1.5 ${mobileNavOpen ? "block" : "hidden lg:block"}`}>
            {(role === "admin" || role === "manager") && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAdminSection("overview");
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${adminSection === "overview"
                    ? "bg-amber-400 text-[#132238]"
                    : "text-slate-200 hover:bg-white/10"
                    }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  Overview &amp; Analytics
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminSection("appointments");
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${adminSection === "appointments"
                    ? "bg-amber-400 text-[#132238]"
                    : "text-slate-200 hover:bg-white/10"
                    }`}
                >
                  <Calendar className="h-4 w-4" />
                  All Appointments
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminSection("patients");
                    void fetchPatients();
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${adminSection === "patients"
                    ? "bg-amber-400 text-[#132238]"
                    : "text-slate-200 hover:bg-white/10"
                    }`}
                >
                  <Users className="h-4 w-4" />
                  Patients Directory
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminSection("prescriptions");
                    void fetchPrescriptions();
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${adminSection === "prescriptions"
                    ? "bg-amber-400 text-[#132238]"
                    : "text-slate-200 hover:bg-white/10"
                    }`}
                >
                  <Pill className="h-4 w-4" />
                  Prescriptions
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminSection("billing");
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${adminSection === "billing"
                    ? "bg-amber-400 text-[#132238]"
                    : "text-slate-200 hover:bg-white/10"
                    }`}
                >
                  <CreditCard className="h-4 w-4" />
                  Billing &amp; Reports
                </button>
                {role === "admin" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminSection("doctors");
                        void fetchStaff();
                        setMobileNavOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${adminSection === "doctors"
                        ? "bg-amber-400 text-[#132238]"
                        : "text-slate-200 hover:bg-white/10"
                        }`}
                    >
                      <Stethoscope className="h-4 w-4" />
                      Doctors &amp; Fees
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminSection("staff");
                        setMobileNavOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${adminSection === "staff"
                        ? "bg-amber-400 text-[#132238]"
                        : "text-slate-200 hover:bg-white/10"
                        }`}
                    >
                      <UserPlus className="h-4 w-4" />
                      Register Staff
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setAdminSection("settings");
                        void fetchSettings();
                        setMobileNavOpen(false);
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${adminSection === "settings"
                        ? "bg-amber-400 text-[#132238]"
                        : "text-slate-200 hover:bg-white/10"
                        }`}
                    >
                      <Settings className="h-4 w-4" />
                      Clinic Settings
                    </button>
                  </>
                )}
              </>
            )}

            {role === "doctor" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setDoctorSection("queue");
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${doctorSection === "queue"
                    ? "bg-amber-400 text-[#132238]"
                    : "text-slate-200 hover:bg-white/10"
                    }`}
                >
                  <Stethoscope className="h-4 w-4" />
                  My Patient Queue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDoctorSection("completed");
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${doctorSection === "completed"
                    ? "bg-amber-400 text-[#132238]"
                    : "text-slate-200 hover:bg-white/10"
                    }`}
                >
                  <FileText className="h-4 w-4" />
                  Completed Cases
                </button>
              </>
            )}

            {role === "frontdesk" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setFrontdeskSection("reception");
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${frontdeskSection === "reception"
                    ? "bg-amber-400 text-[#132238]"
                    : "text-slate-200 hover:bg-white/10"
                    }`}
                >
                  <ClipboardList className="h-4 w-4" />
                  Reception Queue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFrontdeskSection("doctors");
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${frontdeskSection === "doctors"
                    ? "bg-amber-400 text-[#132238]"
                    : "text-slate-200 hover:bg-white/10"
                    }`}
                >
                  <Users className="h-4 w-4" />
                  Clinic Doctors
                </button>
              </>
            )}

            {role === "pharmacy" && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setPharmacySection("queue");
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${pharmacySection === "queue"
                    ? "bg-amber-400 text-[#132238]"
                    : "text-slate-200 hover:bg-white/10"
                    }`}
                >
                  <Pill className="h-4 w-4" />
                  Dispense Queue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPharmacySection("dispensed");
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${pharmacySection === "dispensed"
                    ? "bg-amber-400 text-[#132238]"
                    : "text-slate-200 hover:bg-white/10"
                    }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Dispensed History
                </button>
              </>
            )}
          </nav>
        </div>

        {/* User Profile & Logout */}
        <div className={`border-t border-white/10 p-4 space-y-3 ${mobileNavOpen ? "block" : "hidden lg:block"}`}>
          <div className="rounded-xl bg-white/5 p-3">
            <p className="text-xs font-bold text-white truncate">{currentUser.name}</p>
            <p className="text-[11px] text-slate-300 truncate">{currentUser.email}</p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/"
              className="flex-1 rounded-lg border border-white/20 py-2 text-center text-xs font-semibold text-white hover:bg-white/10"
            >
              Website
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-white/10 py-2 text-xs font-semibold text-amber-300 hover:bg-white/20 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>
      </aside>

      {/* Main Role Dashboard Content */}
      <div className="flex-1 min-w-0 lg:flex lg:flex-col lg:h-screen lg:overflow-hidden">
        {/* Top Context Bar */}
        <header className="shrink-0 border-b border-slate-900/10 bg-white px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-serif text-2xl font-bold text-[#132238]">
                {ROLE_META[role].title}
              </h1>
              <p className="text-xs text-[#132238]/70">{ROLE_META[role].subtitle}</p>
            </div>
            {role === "frontdesk" && (
              <button
                type="button"
                onClick={() => setShowWalkIn(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#132238] px-5 py-2.5 text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                New Walk-In Booking
              </button>
            )}
          </div>
        </header>

        <main
          className={`flex-1 min-h-0 p-4 sm:p-6 ${role === "doctor" ||
            role === "pharmacy" ||
            (role === "frontdesk" && frontdeskSection === "reception") ||
            ((role === "admin" || role === "manager") && adminSection === "appointments")
            ? "space-y-4 overflow-y-auto lg:overflow-hidden lg:flex lg:flex-col lg:space-y-0 lg:gap-4"
            : "space-y-4 overflow-y-auto"
            }`}
        >
          {/* Role-Tailored KPI Row */}
          {role === "pharmacy" ? (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                  <span>Pending Remedies</span>
                  <Pill className="h-4 w-4 text-amber-700" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-[#132238]">
                  {
                    appointments.filter(
                      (a) =>
                        ((a.prescriptions && a.prescriptions.length > 0) ||
                          Boolean(a.doctorNotes?.trim())) &&
                        (a.pharmacyStatus ?? "Pending") === "Pending"
                    ).length
                  }
                </p>
              </div>
              <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                  <span>Prepared</span>
                  <Clock className="h-4 w-4 text-amber-700" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-[#132238]">
                  {
                    appointments.filter(
                      (a) =>
                        ((a.prescriptions && a.prescriptions.length > 0) ||
                          Boolean(a.doctorNotes?.trim())) &&
                        a.pharmacyStatus === "Prepared"
                    ).length
                  }
                </p>
              </div>
              <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                  <span>Dispensed</span>
                  <CheckCircle2 className="h-4 w-4 text-amber-700" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-[#132238]">
                  {
                    appointments.filter(
                      (a) =>
                        ((a.prescriptions && a.prescriptions.length > 0) ||
                          Boolean(a.doctorNotes?.trim())) &&
                        a.pharmacyStatus === "Dispensed"
                    ).length
                  }
                </p>
              </div>
              <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                  <span>Medicine Billing</span>
                  <CreditCard className="h-4 w-4 text-amber-700" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-[#132238]">
                  ₹
                  {appointments
                    .reduce((sum, a) => sum + (a.medicineTotal ?? 0), 0)
                    .toLocaleString("en-IN")}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                  <span>
                    {role === "doctor" ? "My Total Patients" : "Total Appointments"}
                  </span>
                  <Calendar className="h-4 w-4 text-amber-700" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-[#132238]">
                  {stats.total}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                  <span>
                    {role === "frontdesk" ? "Pending Confirmation" : "Waiting / Active"}
                  </span>
                  <Clock className="h-4 w-4 text-amber-700" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-[#132238]">
                  {role === "frontdesk"
                    ? stats.pending
                    : stats.pending + stats.confirmed + stats.checkedIn}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                  <span>
                    {role === "frontdesk" ? "Checked-In Today" : "Completed Cases"}
                  </span>
                  <UserCheck className="h-4 w-4 text-amber-700" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-[#132238]">
                  {role === "frontdesk" ? stats.checkedIn : stats.completed}
                </p>
              </div>

              <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                  <span>
                    {role === "admin" || role === "manager"
                      ? "Clinic Revenue"
                      : role === "doctor"
                        ? "My Consultation Fees"
                        : "Confirmed Queue"}
                  </span>
                  <Users className="h-4 w-4 text-amber-700" />
                </div>
                <p className="mt-2 font-serif text-3xl font-bold text-[#132238]">
                  {role === "frontdesk"
                    ? stats.confirmed
                    : `₹${stats.revenue.toLocaleString("en-IN")}`}
                </p>
              </div>
            </div>
          )}

          {/* ADMIN -> OVERVIEW */}
          {(role === "admin" || role === "manager") && adminSection === "overview" && (
            <div className="space-y-6">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#132238]">
                  Specialty Performance (Ortho • Male Health • Skin)
                </h2>
                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  {stats.bySpecialty.map((spec) => (
                    <div
                      key={spec.id}
                      className="flex items-center justify-between rounded-2xl border border-slate-900/10 bg-white px-5 py-4 shadow-sm"
                    >
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                          {spec.title}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[#132238]">
                          {spec.count} Active {spec.count === 1 ? "Case" : "Cases"}
                        </p>
                      </div>
                      <span className="font-serif text-xl font-bold text-[#132238]">
                        ₹{spec.revenue.toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="font-serif text-xl font-semibold text-[#132238]">
                  Doctor Workload &amp; Revenue
                </h2>
                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  {stats.byDoctor.map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm"
                    >
                      <p className="font-serif text-lg font-bold text-[#132238]">
                        {doc.name}
                      </p>
                      <p className="text-xs font-medium text-amber-700">
                        {doc.specialty}
                      </p>
                      <div className="mt-4 flex items-center justify-between border-t border-slate-900/10 pt-3 text-xs">
                        <span>
                          {doc.total} Patients ({doc.completed} Done)
                        </span>
                        <span className="font-bold text-[#132238]">
                          ₹{doc.revenue.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ADMIN / MANAGER -> ALL APPOINTMENTS */}
          {(role === "admin" || role === "manager") && adminSection === "appointments" && renderAppointmentsWorkspace()}

          {/* ADMIN / MANAGER -> PATIENTS DIRECTORY */}
          {(role === "admin" || role === "manager") && adminSection === "patients" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                <div className="relative w-full sm:max-w-md sm:flex-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#132238]/50" />
                  <input
                    type="text"
                    value={patientDirectorySearch}
                    onChange={(e) => setPatientDirectorySearch(e.target.value)}
                    placeholder="Search Patient ID (PT-...), name, phone, or email..."
                    className="w-full rounded-xl border border-slate-900/15 bg-[#faf7f2] py-2 pl-9 pr-3 text-sm focus:border-amber-700 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void fetchPatients()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-slate-900/15 px-4 py-2 text-xs font-semibold text-[#132238] hover:bg-slate-100 sm:w-auto cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh Patients ({patientsList.length})
                </button>
              </div>

              {/* Mobile Patients Cards */}
              <div className="space-y-3 md:hidden">
                {patientsList
                  .filter((p) => {
                    if (!patientDirectorySearch.trim()) return true;
                    const q = patientDirectorySearch.toLowerCase();
                    return (
                      p.patientId.toLowerCase().includes(q) ||
                      p.name.toLowerCase().includes(q) ||
                      p.phone.toLowerCase().includes(q) ||
                      (p.email && p.email.toLowerCase().includes(q))
                    );
                  })
                  .map((p) => {
                    const visitCount = appointments.filter(
                      (a) =>
                        a.patientId === p.patientId ||
                        a.phone.replace(/\D/g, "").slice(-10) ===
                        p.phone.replace(/\D/g, "").slice(-10)
                    ).length;
                    return (
                      <div
                        key={p.id}
                        className="rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono text-xs font-bold text-amber-800">
                              {p.patientId}
                            </span>
                            <p className="font-semibold text-[#132238]">{p.name}</p>
                            <p className="text-xs text-[#132238]/70">
                              {p.age ? `${p.age} yrs • ` : ""}
                              {p.gender ? `${p.gender} • ` : ""}
                              {p.phone}
                            </p>
                          </div>
                          <span className="rounded-full bg-[#faf7f2] px-2.5 py-0.5 text-xs font-bold text-[#132238] border border-slate-900/10">
                            {visitCount} Visit{visitCount === 1 ? "" : "s"}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() =>
                              void handleOpenHistory(p.patientId || p.phone)
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-[#132238] px-3 py-1.5 text-xs font-bold text-amber-300 cursor-pointer"
                          >
                            <History className="h-3.5 w-3.5" />
                            History
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setWalkInName(p.name);
                              setWalkInPhone(p.phone);
                              setWalkInAge(p.age || "");
                              setWalkInGender(p.gender || "Male");
                              setShowWalkIn(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-900/15 bg-white px-3 py-1.5 text-xs font-bold text-[#132238] cursor-pointer"
                          >
                            <Plus className="h-3.5 w-3.5" />
                            Book Visit
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>

              <div className="hidden overflow-hidden rounded-2xl border border-slate-900/10 bg-white shadow-sm md:block">
                <div className="max-h-[540px] overflow-x-auto overflow-y-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 border-b border-slate-900/10 bg-[#faf7f2] text-xs font-bold uppercase tracking-wider text-[#132238]/70">
                      <tr>
                        <th className="px-5 py-3.5">Patient ID</th>
                        <th className="px-5 py-3.5">Name &amp; Details</th>
                        <th className="px-5 py-3.5">Contact</th>
                        <th className="px-5 py-3.5">Visits</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/10">
                      {patientsList
                        .filter((p) => {
                          if (!patientDirectorySearch.trim()) return true;
                          const q = patientDirectorySearch.toLowerCase();
                          return (
                            p.patientId.toLowerCase().includes(q) ||
                            p.name.toLowerCase().includes(q) ||
                            p.phone.toLowerCase().includes(q) ||
                            (p.email && p.email.toLowerCase().includes(q))
                          );
                        })
                        .map((p) => {
                          const visitCount = appointments.filter(
                            (a) =>
                              a.patientId === p.patientId ||
                              a.phone.replace(/\D/g, "").slice(-10) ===
                              p.phone.replace(/\D/g, "").slice(-10)
                          ).length;
                          return (
                            <tr key={p.id} className="hover:bg-[#faf7f2]/60">
                              <td className="px-5 py-3.5 font-mono text-xs font-bold text-amber-800">
                                {p.patientId}
                              </td>
                              <td className="px-5 py-3.5">
                                <p className="font-semibold text-[#132238]">
                                  {p.name}
                                </p>
                                {(p.age || p.gender) && (
                                  <p className="text-xs text-[#132238]/65">
                                    {p.age ? `${p.age} yrs` : ""}
                                    {p.age && p.gender ? " • " : ""}
                                    {p.gender || ""}
                                  </p>
                                )}
                              </td>
                              <td className="px-5 py-3.5 text-xs text-[#132238]/80">
                                <p>{p.phone}</p>
                                {p.email && <p>{p.email}</p>}
                              </td>
                              <td className="px-5 py-3.5 text-xs font-bold text-[#132238]">
                                {visitCount} Visit{visitCount === 1 ? "" : "s"}
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <div className="flex justify-end gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleOpenHistory(p.patientId || p.phone)
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-[#132238] px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
                                  >
                                    <History className="h-3.5 w-3.5" />
                                    History
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setWalkInName(p.name);
                                      setWalkInPhone(p.phone);
                                      setWalkInAge(p.age || "");
                                      setWalkInGender(p.gender || "Male");
                                      setShowWalkIn(true);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-900/15 bg-white px-3 py-1.5 text-xs font-bold text-[#132238] hover:bg-slate-100 cursor-pointer"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                    Book Visit
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ADMIN / MANAGER -> PRESCRIPTIONS */}
          {(role === "admin" || role === "manager") && adminSection === "prescriptions" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
                <div className="relative w-full lg:max-w-md lg:flex-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#132238]/50" />
                  <input
                    type="text"
                    value={rxSearch}
                    onChange={(e) => setRxSearch(e.target.value)}
                    placeholder="Search Rx ID, Patient ID, name, or medicine..."
                    className="w-full rounded-xl border border-slate-900/15 bg-[#faf7f2] py-2 pl-9 pr-3 text-sm focus:border-amber-700 focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["All", "Pending", "Prepared", "Dispensed"] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setRxFilter(st)}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold cursor-pointer ${rxFilter === st
                          ? "bg-[#132238] text-white"
                          : "bg-[#faf7f2] text-[#132238] hover:bg-amber-100"
                          }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => void fetchPrescriptions()}
                    className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 px-3 py-1.5 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Refresh
                  </button>
                </div>
              </div>

              {/* Mobile Prescriptions Cards */}
              <div className="space-y-3 md:hidden">
                {prescriptionsList
                  .slice()
                  .reverse()
                  .filter((rx) => {
                    if (rxFilter !== "All" && rx.pharmacyStatus !== rxFilter) {
                      return false;
                    }
                    if (!rxSearch.trim()) return true;
                    const q = rxSearch.toLowerCase();
                    return (
                      rx.rxId.toLowerCase().includes(q) ||
                      rx.bookingId.toLowerCase().includes(q) ||
                      rx.patientId.toLowerCase().includes(q) ||
                      rx.patientName.toLowerCase().includes(q) ||
                      rx.medicines.toLowerCase().includes(q)
                    );
                  })
                  .map((rx) => {
                    const linkedApt = appointments.find(
                      (a) => a.bookingId === rx.bookingId
                    );
                    return (
                      <div
                        key={rx.rxId}
                        className="rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-mono text-xs font-bold text-amber-800">
                              {rx.rxId} • {rx.bookingId}
                            </p>
                            <p className="font-semibold text-[#132238]">
                              {rx.patientName}
                            </p>
                            <p className="text-xs text-[#132238]/70">
                              {rx.doctorName} •{" "}
                              {rx.items?.length
                                ? `${rx.items.length} Medicine(s)`
                                : "Text Rx"}
                            </p>
                          </div>
                          <div className="text-right">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${rx.pharmacyStatus === "Dispensed"
                                ? "bg-slate-200 text-slate-800"
                                : rx.pharmacyStatus === "Prepared"
                                  ? "bg-sky-100 text-sky-800"
                                  : "bg-amber-100 text-amber-800"
                                }`}
                            >
                              {rx.pharmacyStatus}
                            </span>
                            {typeof rx.medicineTotal === "number" &&
                              rx.medicineTotal > 0 && (
                                <p className="mt-1 text-xs font-bold text-emerald-800">
                                  ₹{rx.medicineTotal.toLocaleString("en-IN")}
                                </p>
                              )}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void handleOpenHistory(
                                rx.patientId || rx.phone || rx.bookingId
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#132238] cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </button>
                          {linkedApt && (
                            <button
                              type="button"
                              onClick={() => handlePrintDocument(linkedApt, "rx")}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-900/15 px-3 py-1.5 text-xs font-semibold text-[#132238] cursor-pointer"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              Print Rx
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>

              <div className="hidden overflow-hidden rounded-2xl border border-slate-900/10 bg-white shadow-sm md:block">
                <div className="max-h-[540px] overflow-x-auto overflow-y-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="sticky top-0 z-10 border-b border-slate-900/10 bg-[#faf7f2] text-xs font-bold uppercase tracking-wider text-[#132238]/70">
                      <tr>
                        <th className="px-5 py-3.5">Rx &amp; Patient</th>
                        <th className="px-5 py-3.5">Doctor</th>
                        <th className="px-5 py-3.5">Medicines</th>
                        <th className="px-5 py-3.5">Status &amp; Bill</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/10">
                      {prescriptionsList
                        .slice()
                        .reverse()
                        .filter((rx) => {
                          if (rxFilter !== "All" && rx.pharmacyStatus !== rxFilter) {
                            return false;
                          }
                          if (!rxSearch.trim()) return true;
                          const q = rxSearch.toLowerCase();
                          return (
                            rx.rxId.toLowerCase().includes(q) ||
                            rx.bookingId.toLowerCase().includes(q) ||
                            rx.patientId.toLowerCase().includes(q) ||
                            rx.patientName.toLowerCase().includes(q) ||
                            rx.medicines.toLowerCase().includes(q)
                          );
                        })
                        .map((rx) => {
                          const linkedApt = appointments.find(
                            (a) => a.bookingId === rx.bookingId
                          );
                          return (
                            <tr key={rx.rxId} className="hover:bg-[#faf7f2]/60">
                              <td className="px-5 py-3.5">
                                <p className="font-mono text-xs font-bold text-amber-800">
                                  {rx.rxId} • {rx.bookingId}
                                </p>
                                <p className="font-semibold text-[#132238]">
                                  {rx.patientName}{" "}
                                  {rx.patientId && (
                                    <span className="ml-1 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] text-amber-900">
                                      {rx.patientId}
                                    </span>
                                  )}
                                </p>
                                <p className="text-[11px] text-[#132238]/65">
                                  {new Date(rx.prescribedAt).toLocaleString()}
                                </p>
                              </td>
                              <td className="px-5 py-3.5 text-xs">
                                <p className="font-semibold text-[#132238]">
                                  {rx.doctorName}
                                </p>
                                <p className="text-[#132238]/70">
                                  {rx.treatmentTitle}
                                </p>
                              </td>
                              <td className="px-5 py-3.5 text-xs">
                                <p className="font-semibold text-[#132238]">
                                  {rx.items?.length
                                    ? `${rx.items.length} Medicine(s)`
                                    : "Text Rx"}
                                </p>
                                {rx.followUpDays && (
                                  <p className="text-[11px] text-amber-800">
                                    Follow-Up: {rx.followUpDays} Days
                                  </p>
                                )}
                              </td>
                              <td className="px-5 py-3.5">
                                <span
                                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${rx.pharmacyStatus === "Dispensed"
                                    ? "bg-slate-200 text-slate-800"
                                    : rx.pharmacyStatus === "Prepared"
                                      ? "bg-sky-100 text-sky-800"
                                      : "bg-amber-100 text-amber-800"
                                    }`}
                                >
                                  {rx.pharmacyStatus}
                                </span>
                                {typeof rx.medicineTotal === "number" &&
                                  rx.medicineTotal > 0 && (
                                    <p className="mt-1 text-xs font-bold text-emerald-800">
                                      ₹{rx.medicineTotal.toLocaleString("en-IN")}
                                    </p>
                                  )}
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <div className="flex justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      void handleOpenHistory(
                                        rx.patientId || rx.phone || rx.bookingId
                                      )
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#132238] hover:bg-amber-300 cursor-pointer"
                                  >
                                    <Eye className="h-3.5 w-3.5" />
                                    View
                                  </button>
                                  {linkedApt && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handlePrintDocument(linkedApt, "rx")
                                      }
                                      className="inline-flex items-center gap-1 rounded-lg border border-slate-900/15 px-3 py-1.5 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
                                    >
                                      <Printer className="h-3.5 w-3.5" />
                                      Print Rx
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ADMIN / MANAGER -> BILLING & REPORTS */}
          {(role === "admin" || role === "manager") && adminSection === "billing" && (() => {
            const paidAppointments = appointments.filter(
              (a) => a.paymentStatus === "Paid" && a.status !== "Cancelled"
            );
            const unpaidAppointments = appointments.filter(
              (a) => a.paymentStatus === "Unpaid" && a.status !== "Cancelled"
            );
            const consultPaidTotal = paidAppointments.reduce(
              (sum, a) => sum + a.fee,
              0
            );
            const medicineBillTotal = appointments.reduce(
              (sum, a) => sum + (a.medicineTotal ?? 0),
              0
            );
            const unpaidTotal = unpaidAppointments.reduce(
              (sum, a) => sum + a.fee,
              0
            );
            const cashTotal = paidAppointments
              .filter((a) => a.paymentMethod === "Cash")
              .reduce((s, a) => s + a.fee, 0);
            const upiTotal = paidAppointments
              .filter((a) => a.paymentMethod === "UPI")
              .reduce((s, a) => s + a.fee, 0);
            const cardTotal = paidAppointments
              .filter((a) => a.paymentMethod === "Card")
              .reduce((s, a) => s + a.fee, 0);

            return (
              <div className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                      Consultation Collected
                    </p>
                    <p className="mt-2 font-serif text-3xl font-bold text-[#132238]">
                      ₹{consultPaidTotal.toLocaleString("en-IN")}
                    </p>
                    <p className="mt-1 text-xs text-[#132238]/65">
                      Cash: ₹{cashTotal} • UPI: ₹{upiTotal} • Card: ₹{cardTotal}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                      Pharmacy Medicine Billing
                    </p>
                    <p className="mt-2 font-serif text-3xl font-bold text-emerald-800">
                      ₹{medicineBillTotal.toLocaleString("en-IN")}
                    </p>
                    <p className="mt-1 text-xs text-[#132238]/65">
                      Across all priced prescriptions
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                      Combined Clinic Revenue
                    </p>
                    <p className="mt-2 font-serif text-3xl font-bold text-[#132238]">
                      ₹{(consultPaidTotal + medicineBillTotal).toLocaleString("en-IN")}
                    </p>
                    <p className="mt-1 text-xs text-[#132238]/65">
                      Consultation + Pharmacy
                    </p>
                  </div>
                  <div className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#132238]/60">
                      Pending / Unpaid Fees
                    </p>
                    <p className="mt-2 font-serif text-3xl font-bold text-red-200">
                      ₹{unpaidTotal.toLocaleString("en-IN")}
                    </p>
                    <p className="mt-1 text-xs text-[#132238]/65">
                      {unpaidAppointments.length} unpaid appointment(s)
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-900/10 bg-white shadow-sm overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-900/10 bg-[#faf7f2] px-5 py-4">
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-[#132238]">
                        Unpaid Consultation Fees ({unpaidAppointments.length})
                      </h3>
                      <p className="text-xs text-[#132238]/70">
                        Collect pending patient fees directly
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/15 bg-white px-4 py-2 text-xs font-bold text-[#132238] hover:bg-slate-100 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export CSV
                    </button>
                  </div>
                  {unpaidAppointments.length === 0 ? (
                    <p className="p-8 text-center text-sm text-[#132238]/65">
                      All active appointments have been paid.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-900/10">
                      {unpaidAppointments.map((apt) => (
                        <div
                          key={apt.bookingId}
                          className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-sm"
                        >
                          <div>
                            <p className="font-semibold text-[#132238]">
                              {apt.patientName}{" "}
                              <span className="ml-1 font-mono text-xs text-amber-700">
                                ({apt.bookingId})
                              </span>
                            </p>
                            <p className="text-xs text-[#132238]/70">
                              {apt.doctorName} • {apt.date} {apt.timeSlot}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-bold text-red-200">
                              ₹{apt.fee}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setPaymentTarget(apt);
                                setPaymentMethod("UPI");
                              }}
                              className="rounded-lg bg-[#132238] px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
                            >
                              Collect Fee
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })()}

          {/* ADMIN -> DOCTORS & FEES */}
          {role === "admin" && adminSection === "doctors" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-[#132238]">
                    Clinic Doctors &amp; Consultation Fees
                  </h2>
                  <p className="text-xs text-[#132238]/70">
                    Update doctor consultation fees or enable/disable doctor availability
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchStaff()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/15 px-4 py-2 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Refresh
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {staffList
                  .filter((s) => s.role === "doctor")
                  .map((doc) => (
                    <div
                      key={doc.id}
                      className="rounded-2xl border border-slate-900/10 bg-white p-5 shadow-sm space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-serif text-lg font-bold text-[#132238]">
                            {doc.name}
                          </h3>
                          <p className="text-xs font-semibold text-amber-700">
                            {doc.specialty || "Homeopathy Consultant"}
                          </p>
                          <p className="text-xs text-[#132238]/70">
                            {doc.qualification || "BHMS"} • {doc.email}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${doc.active
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-700"
                            }`}
                        >
                          {doc.active ? "Active" : "Disabled"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-900/10 pt-3">
                        {editingDoctorFeeId === doc.id ? (
                          <div className="flex items-center gap-2 w-full">
                            <span className="text-xs font-bold">₹</span>
                            <input
                              type="number"
                              min={0}
                              step={50}
                              value={doctorFeeDraft}
                              onChange={(e) => setDoctorFeeDraft(e.target.value)}
                              className="w-24 rounded-lg border border-slate-900/20 px-2.5 py-1 text-xs font-bold"
                            />
                            <button
                              type="button"
                              disabled={savingId === doc.id}
                              onClick={() => void handleUpdateDoctorFee(doc.id)}
                              className="rounded-lg bg-[#132238] px-3 py-1 text-xs font-bold text-amber-300 cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingDoctorFeeId(null)}
                              className="rounded-lg border border-slate-900/15 px-2.5 py-1 text-xs font-semibold cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="text-sm font-bold text-[#132238]">
                              Fee: ₹{doc.fee ?? 200}
                            </span>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingDoctorFeeId(doc.id);
                                  setDoctorFeeDraft(String(doc.fee ?? 200));
                                }}
                                className="rounded-lg border border-slate-900/15 px-2.5 py-1 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
                              >
                                Edit Fee
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleStaffActive(doc)}
                                className="rounded-lg border border-slate-900/15 px-2.5 py-1 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
                              >
                                {doc.active ? "Disable" : "Enable"}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* ADMIN -> CLINIC SETTINGS */}
          {role === "admin" && adminSection === "settings" && (
            <form
              onSubmit={handleSaveSettings}
              className="max-w-3xl rounded-2xl border border-slate-900/10 bg-white p-6 shadow-sm space-y-4"
            >
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#132238]">
                  Clinic Letterhead &amp; Prescription Settings
                </h2>
                <p className="text-xs text-[#132238]/70">
                  These details appear on all printed Prescriptions (Rx) and Token Slips.
                </p>
              </div>

              {settingsMsg && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                  {settingsMsg}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#132238]/80">
                    Clinic Name
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.clinicName}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        clinicName: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238]/80">
                    Tagline
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.tagline}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        tagline: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#132238]/80">
                    Clinic Address
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.address}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        address: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238]/80">
                    Phone Number
                  </label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.phone}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        phone: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238]/80">
                    Clinic Email
                  </label>
                  <input
                    type="email"
                    required
                    value={settingsDraft.email}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        email: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238]/80">
                    Registration Number
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.regNo}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        regNo: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238]/80">
                    Clinic Timings
                  </label>
                  <input
                    type="text"
                    value={settingsDraft.timings}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        timings: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#132238]/80">
                    Prescription Validity (Days)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={365}
                    value={settingsDraft.rxValidityDays}
                    onChange={(e) =>
                      setSettingsDraft((prev) => ({
                        ...prev,
                        rxValidityDays: Number(e.target.value) || 6,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="rounded-full bg-[#132238] px-6 py-2.5 text-xs font-bold text-amber-300 hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                >
                  {savingSettings ? "Saving Settings..." : "Save Clinic Settings"}
                </button>
              </div>
            </form>
          )}

          {/* ADMIN -> REGISTER STAFF */}
          {role === "admin" && adminSection === "staff" && (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-900/10 bg-white p-6 shadow-sm lg:col-span-5">
                <div className="flex items-center gap-2 text-amber-700">
                  <UserPlus className="h-5 w-5" />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Admin Staff Registration
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-[#132238]">
                  Register Doctor, Frontdesk or Pharmacy
                </h2>
                <p className="mt-1 text-xs text-[#132238]/70">
                  Create login credentials for a clinic doctor, frontdesk, or pharmacy staff.
                </p>

                <form onSubmit={handleRegisterStaff} className="mt-5 space-y-4">
                  {regMessage && (
                    <div
                      className={`rounded-xl border p-3 text-xs ${regMessage.type === "success"
                        ? "border-amber-200 bg-amber-50 text-[#132238]"
                        : "border-red-200 bg-red-50 text-red-800"
                        }`}
                    >
                      {regMessage.text}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="staff-role-select"
                      className="block text-xs font-bold text-[#132238]/80"
                    >
                      Staff Role *
                    </label>
                    <select
                      id="staff-role-select"
                      value={regRole}
                      onChange={(e) => setRegRole(e.target.value as StaffRole)}
                      className="mt-1.5 w-full rounded-xl border border-slate-900/15 bg-white px-3.5 py-2.5 text-sm font-semibold text-[#132238] focus:border-amber-700 focus:outline-none"
                    >
                      <option value="doctor">Doctor</option>
                      <option value="frontdesk">Frontdesk</option>
                      <option value="pharmacy">Pharmacy</option>
                      <option value="manager">Manager</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#132238]/80">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder={
                        regRole === "doctor"
                          ? "e.g. Dr. Kavita Joshi"
                          : regRole === "pharmacy"
                            ? "e.g. Rahul Pharma"
                            : regRole === "manager"
                              ? "e.g. Amit Kumar (Manager)"
                              : "e.g. Neha Patel"
                      }
                      className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#132238]/80">
                      Login Email *
                    </label>
                    <input
                      type="email"
                      required
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="staff@treevacare.com"
                      className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#132238]/80">
                      Password (min 6 chars) *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Create password"
                      className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2.5 text-sm"
                    />
                  </div>

                  {regRole === "doctor" && (
                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-xs font-semibold text-[#132238]/80">
                          Qualification
                        </label>
                        <input
                          type="text"
                          value={regQualification}
                          onChange={(e) => setRegQualification(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#132238]/80">
                          Specialty
                        </label>
                        <select
                          value={regSpecialty}
                          onChange={(e) => setRegSpecialty(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                        >
                          <option value="Ortho & Joint Care">Ortho &amp; Joint Care</option>
                          <option value="Male Health & Wellness">
                            Male Health &amp; Wellness
                          </option>
                          <option value="Skin & Hair Restoration">
                            Skin &amp; Hair Restoration
                          </option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-[#132238]/80">
                          Fee (₹)
                        </label>
                        <input
                          type="number"
                          min={100}
                          step={50}
                          value={regFee}
                          onChange={(e) => setRegFee(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={registering}
                    className="w-full rounded-full bg-[#132238] py-3 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                  >
                    {registering
                      ? "Creating Account..."
                      : `Register ${regRole === "doctor"
                        ? "Doctor"
                        : regRole === "pharmacy"
                          ? "Pharmacy"
                          : regRole === "manager"
                            ? "Manager"
                            : regRole === "admin"
                              ? "Admin"
                              : "Frontdesk"
                      } Account`}
                  </button>
                </form>

                {/* Bulk DB Payload Import */}
                <div className="border-t border-slate-900/10 bg-[#faf7f2]/70 p-5 sm:p-6 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#132238]">
                        Bulk Add via DB Payload (JSON)
                      </p>
                      <p className="text-[11px] text-[#132238]/70">
                        Paste a JSON array of staff accounts to insert into MongoDB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setBulkStaffPayload(
                          JSON.stringify(
                            [
                              {
                                name: "Dr. Kavita Joshi",
                                email: "kavita@treevacare.com",
                                password: "Password123",
                                role: "doctor",
                                qualification: "BHMS, MD (Hom.)",
                                specialty: "Skin & Hair Restoration",
                                fee: 200,
                              },
                              {
                                name: "Neha Frontdesk",
                                email: "neha.front@treevacare.com",
                                password: "Password123",
                                role: "frontdesk",
                              },
                              {
                                name: "Rahul Pharmacy",
                                email: "rahul.pharma@treevacare.com",
                                password: "Password123",
                                role: "pharmacy",
                              },
                            ],
                            null,
                            2
                          )
                        )
                      }
                      className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                    >
                      Load Sample JSON
                    </button>
                  </div>

                  {bulkResultMsg && (
                    <div
                      className={`rounded-xl border p-2.5 text-xs ${bulkResultMsg.type === "success"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border-red-200 bg-red-50 text-red-800"
                        }`}
                    >
                      {bulkResultMsg.text}
                    </div>
                  )}

                  <textarea
                    rows={5}
                    value={bulkStaffPayload}
                    onChange={(e) => setBulkStaffPayload(e.target.value)}
                    placeholder='[{"name":"Dr. Kavita","email":"kavita@treevacare.com","password":"Password123","role":"doctor"}]'
                    className="w-full rounded-xl border border-slate-900/15 bg-white p-3 font-mono text-[11px] text-[#132238] focus:border-amber-700 focus:outline-none"
                  />

                  <button
                    type="button"
                    disabled={bulkImporting}
                    onClick={() => void handleBulkStaffImport()}
                    className="w-full rounded-full border border-[#132238] bg-white py-2.5 text-xs font-bold text-[#132238] hover:bg-slate-100 disabled:opacity-60 cursor-pointer"
                  >
                    {bulkImporting
                      ? "Importing Staff to DB..."
                      : "Import Staff Payload to DB"}
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-900/10 bg-white shadow-sm overflow-hidden lg:col-span-7">
                <div className="border-b border-slate-900/10 bg-[#faf7f2] px-5 py-4 sm:px-6">
                  <h3 className="font-serif text-xl font-semibold text-[#132238]">
                    Registered Clinic Staff ({staffList.length})
                  </h3>
                  <p className="text-xs text-[#132238]/70">
                    Manage active Admin, Doctor, Frontdesk, and Pharmacy login accounts
                  </p>
                </div>

                {/* Mobile Staff Cards */}
                <div className="divide-y divide-slate-900/10 md:hidden">
                  {staffList.map((s) => (
                    <div key={s.id} className="p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#132238]">{s.name}</p>
                          <p className="text-xs text-[#132238]/70">{s.email}</p>
                          {s.specialty && (
                            <p className="text-[11px] text-amber-700 font-medium">
                              {s.qualification} • {s.specialty}
                            </p>
                          )}
                        </div>
                        <span className="rounded-full bg-[#132238] px-2.5 py-0.5 text-[11px] font-semibold capitalize text-amber-300">
                          {s.role}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.active
                            ? "bg-amber-100 text-amber-800"
                            : "bg-red-100 text-red-700"
                            }`}
                        >
                          {s.active ? "Active" : "Disabled"}
                        </span>
                        {s.id !== currentUser.id && (
                          <button
                            type="button"
                            onClick={() => handleToggleStaffActive(s)}
                            className="rounded-lg border border-slate-900/15 px-3 py-1 text-xs font-semibold text-[#132238] cursor-pointer"
                          >
                            {s.active ? "Disable" : "Enable"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Staff Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-900/10 text-xs font-bold uppercase tracking-wider text-[#132238]/65">
                      <tr>
                        <th className="px-5 py-3">Name &amp; Email</th>
                        <th className="px-5 py-3">Role</th>
                        <th className="px-5 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/10">
                      {staffList.map((s) => (
                        <tr key={s.id} className="hover:bg-[#faf7f2]/60">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-[#132238]">{s.name}</p>
                            <p className="text-xs text-[#132238]/70">{s.email}</p>
                            {s.specialty && (
                              <p className="text-[11px] text-amber-700 font-medium">
                                {s.qualification} • {s.specialty}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-3.5">
                            <span className="rounded-full bg-[#132238] px-2.5 py-0.5 text-xs font-semibold capitalize text-amber-300">
                              {s.role}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.active
                                ? "bg-amber-100 text-amber-800"
                                : "bg-red-100 text-red-700"
                                }`}
                            >
                              {s.active ? "Active" : "Disabled"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            {s.id !== currentUser.id && (
                              <button
                                type="button"
                                onClick={() => handleToggleStaffActive(s)}
                                className="rounded-lg border border-slate-900/15 px-3 py-1 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
                              >
                                {s.active ? "Disable" : "Enable"}
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* DOCTOR -> QUEUE OR COMPLETED CASES */}
          {role === "doctor" && renderAppointmentsWorkspace()}

          {/* FRONTDESK -> RECEPTION QUEUE */}
          {role === "frontdesk" &&
            frontdeskSection === "reception" &&
            renderAppointmentsWorkspace()}

          {/* FRONTDESK -> CLINIC DOCTORS DIRECTORY */}
          {role === "frontdesk" && frontdeskSection === "doctors" && (
            <div className="grid gap-5 md:grid-cols-3">
              {liveDoctors.map((doc) => (
                <div
                  key={doc.id}
                  className="rounded-2xl border border-slate-900/10 bg-white p-6 shadow-sm flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#132238] font-serif text-base font-bold text-amber-300">
                        {doc.initials}
                      </span>
                      <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                        ₹{doc.fee}
                      </span>
                    </div>
                    <h3 className="mt-4 font-serif text-xl font-bold text-[#132238]">
                      {doc.name}
                    </h3>
                    <p className="text-xs font-bold uppercase text-amber-700">
                      {doc.qualification}
                    </p>
                    <p className="mt-1 text-xs text-[#132238]/75">{doc.specialty}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setWalkInDoctorId(doc.id);
                      setShowWalkIn(true);
                    }}
                    className="mt-5 w-full rounded-full bg-[#132238] py-2.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                  >
                    Book Walk-In with {doc.name}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* PHARMACY -> PRESCRIPTION DISPENSE QUEUE */}
          {role === "pharmacy" && (
            <div className="space-y-4 lg:flex lg:flex-col lg:flex-1 lg:min-h-0 lg:space-y-0 lg:gap-4">
              {/* Live Pharmacy Notification Banner */}
              {appointments.filter(
                (a) =>
                  ((a.prescriptions && a.prescriptions.length > 0) ||
                    Boolean(a.doctorNotes?.trim())) &&
                  (a.pharmacyStatus ?? "Pending") === "Pending"
              ).length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400 bg-amber-50 px-5 py-3.5 shadow-sm">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#132238] text-amber-300">
                        <Bell className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-[#132238]">
                          {
                            appointments.filter(
                              (a) =>
                                ((a.prescriptions && a.prescriptions.length > 0) ||
                                  Boolean(a.doctorNotes?.trim())) &&
                                (a.pharmacyStatus ?? "Pending") === "Pending"
                            ).length
                          }{" "}
                          New Prescription(s) from Doctor
                        </p>
                        <p className="text-xs text-[#132238]/75">
                          Fresh or follow-up medicines added by physicians are ready to prepare &amp; dispense.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#132238]/50" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search Patient ID (PT-...), name, Booking ID, or medicine..."
                    className="w-full rounded-xl border border-slate-900/15 bg-[#faf7f2] py-2 pl-9 pr-3 text-sm focus:border-amber-700 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void fetchAppointments()}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 px-3.5 py-2 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
                  Refresh Prescriptions
                </button>
              </div>

              {visibleAppointments.length === 0 ? (
                <div className="rounded-2xl border border-slate-900/10 bg-white p-8 text-center text-sm text-[#132238]/65 shadow-sm">
                  {pharmacySection === "queue"
                    ? "No pending prescriptions right now. When a doctor adds medicine, it appears here automatically."
                    : "No dispensed prescriptions yet."}
                </div>
              ) : (
                <>
                  {/* Mobile Pharmacy List */}
                  <div className="space-y-3 md:hidden">
                    {visibleAppointments.map((apt) => {
                      const pStatus = apt.pharmacyStatus ?? "Pending";
                      const latestRx =
                        apt.prescriptions && apt.prescriptions.length > 0
                          ? apt.prescriptions[apt.prescriptions.length - 1]
                          : null;
                      return (
                        <div
                          key={apt.bookingId}
                          className="rounded-2xl border border-slate-900/10 bg-white p-4 shadow-sm space-y-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-mono text-xs font-bold text-amber-700">
                                  {apt.bookingId}
                                </span>
                                {apt.patientId && (
                                  <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                                    {apt.patientId}
                                  </span>
                                )}
                                {apt.tokenNumber && (
                                  <span className="rounded bg-[#132238] px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                    Token #{apt.tokenNumber}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1 font-semibold text-[#132238]">
                                {apt.patientName}
                              </p>
                              <p className="text-xs text-[#132238]/70">
                                {apt.age ? `${apt.age} yrs • ` : ""}
                                {apt.gender ? `${apt.gender} • ` : ""}
                                {apt.phone}
                              </p>
                              <p className="mt-0.5 text-xs font-medium text-[#132238]/80">
                                Doctor: <strong>{apt.doctorName}</strong>
                              </p>
                            </div>
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${pStatus === "Dispensed"
                                ? "border-slate-300 bg-slate-200 text-slate-800"
                                : pStatus === "Prepared"
                                  ? "border-sky-200 bg-sky-100 text-sky-800"
                                  : "border-amber-200 bg-amber-100 text-amber-800"
                                }`}
                            >
                              {pStatus}
                            </span>
                          </div>

                          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs flex items-center justify-between gap-2">
                            <div>
                              <span className="font-bold text-[#132238]">
                                {latestRx?.items?.length
                                  ? `${latestRx.items.length} Medicine(s)`
                                  : "Prescription Ready"}
                              </span>
                              <p className="text-[11px] text-amber-800 font-semibold">
                                {apt.followUpDays ? `Follow-Up: ${apt.followUpDays} Days • ` : ""}
                                Total Rx: {apt.prescriptions?.length ?? 1}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                void handleOpenHistory(apt.patientId || apt.phone)
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#132238] hover:bg-amber-300 cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </button>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handlePrintDocument(apt, "rx")}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-900/15 px-3 py-1.5 text-xs font-bold text-[#132238] cursor-pointer"
                            >
                              <Printer className="h-3.5 w-3.5" />
                              Print Rx
                            </button>
                            {pStatus === "Pending" && (
                              <button
                                type="button"
                                disabled={savingId === apt.bookingId}
                                onClick={() =>
                                  handlePharmacyStatusUpdate(apt.bookingId, "Prepared")
                                }
                                className="rounded-lg bg-sky-200 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
                              >
                                Mark Prepared
                              </button>
                            )}
                            {pStatus !== "Dispensed" && (
                              <button
                                type="button"
                                disabled={savingId === apt.bookingId}
                                onClick={() =>
                                  handlePharmacyStatusUpdate(apt.bookingId, "Dispensed")
                                }
                                className="rounded-lg bg-[#132238] px-3 py-1.5 text-xs font-bold text-amber-300 cursor-pointer"
                              >
                                Mark Dispensed
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Desktop Pharmacy List Table */}
                  <div className="hidden overflow-hidden rounded-2xl border border-slate-900/10 bg-white shadow-sm md:block lg:flex lg:flex-col lg:flex-1 lg:min-h-0">
                    <div className="max-h-[540px] lg:max-h-none lg:flex-1 lg:min-h-0 overflow-x-auto overflow-y-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="sticky top-0 z-10 border-b border-slate-900/10 bg-[#faf7f2] text-xs font-bold uppercase tracking-wider text-[#132238]/70">
                          <tr>
                            <th className="px-5 py-3.5">Patient &amp; ID</th>
                            <th className="px-5 py-3.5">Doctor &amp; Mode</th>
                            <th className="px-5 py-3.5">Prescribed Medicines (Dawa Name)</th>
                            <th className="px-5 py-3.5">Status</th>
                            <th className="px-5 py-3.5 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-900/10">
                          {visibleAppointments.map((apt) => {
                            const pStatus = apt.pharmacyStatus ?? "Pending";
                            const latestRx =
                              apt.prescriptions && apt.prescriptions.length > 0
                                ? apt.prescriptions[apt.prescriptions.length - 1]
                                : null;
                            return (
                              <tr key={apt.bookingId} className="hover:bg-[#faf7f2]/60">
                                <td className="px-5 py-4 align-top">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="font-mono text-xs font-bold text-amber-700">
                                      {apt.bookingId}
                                    </span>
                                    {apt.patientId && (
                                      <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-900">
                                        {apt.patientId}
                                      </span>
                                    )}
                                    {apt.tokenNumber && (
                                      <span className="rounded bg-[#132238] px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                                        Token #{apt.tokenNumber}
                                      </span>
                                    )}
                                  </div>
                                  <p className="mt-1 font-semibold text-[#132238]">
                                    {apt.patientName}
                                  </p>
                                  <p className="text-xs text-[#132238]/70">
                                    {apt.age ? `${apt.age} yrs • ` : ""}
                                    {apt.gender ? `${apt.gender} • ` : ""}
                                    {apt.phone}
                                  </p>
                                </td>

                                <td className="px-5 py-4 align-top">
                                  <p className="font-semibold text-[#132238]">
                                    {apt.doctorName}
                                  </p>
                                  <p className="text-xs text-[#132238]/70">
                                    {apt.treatmentTitle}
                                  </p>
                                  <span className="mt-1 inline-block rounded bg-[#faf7f2] px-2 py-0.5 text-[11px] font-semibold text-[#132238] border border-slate-900/10">
                                    {apt.mode === "online"
                                      ? "Online Doorstep Kit"
                                      : "In-Clinic Pickup"}
                                  </span>
                                </td>

                                <td className="px-5 py-4 align-top">
                                  <div className="flex flex-wrap items-center gap-2.5">
                                    <div>
                                      <p className="text-xs font-bold text-[#132238]">
                                        {latestRx?.items?.length
                                          ? `${latestRx.items.length} Medicine(s)`
                                          : "1 Prescription"}
                                      </p>
                                      <p className="text-[11px] font-semibold text-amber-800">
                                        {apt.followUpDays
                                          ? `Follow-Up: ${apt.followUpDays} Days • `
                                          : ""}
                                        All Rx ({apt.prescriptions?.length ?? 1})
                                      </p>
                                      {typeof (latestRx?.medicineTotal ?? apt.medicineTotal) ===
                                        "number" &&
                                        (latestRx?.medicineTotal ?? apt.medicineTotal ?? 0) >
                                        0 && (
                                          <p className="mt-0.5 inline-block rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                                            Med Bill: ₹
                                            {(
                                              latestRx?.medicineTotal ??
                                              apt.medicineTotal ??
                                              0
                                            ).toLocaleString("en-IN")}
                                          </p>
                                        )}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleOpenHistory(apt.patientId || apt.phone)
                                      }
                                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#132238] hover:bg-amber-300 cursor-pointer"
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                      View Medicines
                                    </button>
                                  </div>
                                </td>

                                <td className="px-5 py-4 align-top">
                                  <span
                                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${pStatus === "Dispensed"
                                      ? "border-slate-300 bg-slate-200 text-slate-800"
                                      : pStatus === "Prepared"
                                        ? "border-sky-200 bg-sky-100 text-sky-800"
                                        : "border-amber-200 bg-amber-100 text-amber-800"
                                      }`}
                                  >
                                    {pStatus}
                                  </span>
                                </td>

                                <td className="px-5 py-4 align-top text-right">
                                  <div className="flex flex-wrap justify-end gap-1.5">
                                    {pStatus === "Pending" && (
                                      <button
                                        type="button"
                                        disabled={savingId === apt.bookingId}
                                        onClick={() =>
                                          handlePharmacyStatusUpdate(
                                            apt.bookingId,
                                            "Prepared"
                                          )
                                        }
                                        className="rounded-lg bg-sky-200 px-2.5 py-1 text-xs font-bold text-white hover:bg-sky-700 cursor-pointer"
                                      >
                                        Mark Prepared
                                      </button>
                                    )}
                                    {pStatus !== "Dispensed" && (
                                      <button
                                        type="button"
                                        disabled={savingId === apt.bookingId}
                                        onClick={() =>
                                          handlePharmacyStatusUpdate(
                                            apt.bookingId,
                                            "Dispensed"
                                          )
                                        }
                                        className="rounded-lg bg-[#132238] px-2.5 py-1 text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
                                      >
                                        Mark Dispensed
                                      </button>
                                    )}
                                    {latestRx && (
                                      <button
                                        type="button"
                                        onClick={() => openPricingModal(apt, latestRx)}
                                        className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                                      >
                                        {latestRx.medicineTotal
                                          ? `₹${latestRx.medicineTotal}`
                                          : "₹ Add Price"}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handlePrintDocument(apt, "rx")}
                                      className="inline-flex items-center gap-1 rounded-lg border border-slate-900/15 px-2.5 py-1 text-xs font-semibold text-[#132238] hover:bg-slate-100 cursor-pointer"
                                    >
                                      <Printer className="h-3 w-3" />
                                      Print Rx
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Doctor Notes / Rx Modal */}
      {editingAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#132238]/60 p-2.5 sm:p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-900/10 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  {editingAppointment.bookingId}
                </p>
                <h3 className="font-serif text-xl font-semibold text-[#132238]">
                  {editingAppointment.patientName} — Consultation Notes
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingAppointment(null)}
                className="rounded-lg p-1.5 text-[#132238]/60 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
              {/* Left Column: Patient Info, Symptoms, Follow-Up & Old Rx History */}
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-2xl bg-[#faf7f2] p-4 text-xs text-[#132238]/85 border border-slate-900/10">
                  <p className="font-bold text-sm text-[#132238]">
                    {editingAppointment.treatmentTitle}
                    {editingAppointment.patientId && (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] text-amber-900">
                        {editingAppointment.patientId}
                      </span>
                    )}
                    {(editingAppointment.age || editingAppointment.gender) && (
                      <span className="ml-2 font-medium text-amber-800 text-xs">
                        ({editingAppointment.age ? `${editingAppointment.age} yrs` : ""}
                        {editingAppointment.age && editingAppointment.gender ? ", " : ""}
                        {editingAppointment.gender || ""})
                      </span>
                    )}
                  </p>
                  <div className="mt-3">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#132238]/70">
                      Patient Symptoms / Chief Complaints
                    </label>
                    <textarea
                      rows={4}
                      value={symptomsDraft}
                      onChange={(e) => setSymptomsDraft(e.target.value)}
                      placeholder="Add or update patient symptoms, duration, observations..."
                      className="mt-1.5 w-full rounded-xl border border-slate-900/15 bg-white px-3 py-2 text-xs text-[#132238] outline-none focus:border-amber-200"
                    />
                  </div>
                </div>

                {/* Next In-Clinic / Online Follow-Up */}
                <div className="rounded-2xl border border-slate-900/10 bg-white p-4">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#132238]/70">
                    Next In-Clinic / Online Follow-Up
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {[7, 15, 30].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setFollowUpDraft(d)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer ${followUpDraft === d
                          ? "bg-[#132238] text-amber-300"
                          : "border border-slate-900/15 bg-[#faf7f2] text-[#132238]"
                          }`}
                      >
                        After {d} Days
                      </button>
                    ))}
                  </div>
                </div>

                {/* All Previous Medicines Across All Visits of this Patient */}
                {(() => {
                  const targetDigits = editingAppointment.phone.replace(/\D/g, "").slice(-10);
                  const patientVisits = appointments.filter((a) => {
                    if (editingAppointment.patientId && a.patientId === editingAppointment.patientId) {
                      return true;
                    }
                    const d = a.phone.replace(/\D/g, "").slice(-10);
                    return targetDigits.length >= 8 && d === targetDigits;
                  });
                  const allOldRx = patientVisits.flatMap((v) => {
                    if (v.prescriptions && v.prescriptions.length > 0) {
                      return v.prescriptions.map((rx) => ({
                        ...rx,
                        visitDate: v.date,
                        bookingId: v.bookingId,
                      }));
                    }
                    if (v.doctorNotes) {
                      return [
                        {
                          id: `legacy-${v.bookingId}`,
                          prescribedAt: v.createdAt,
                          doctorName: v.doctorName,
                          medicines: v.doctorNotes,
                          followUpDays: v.followUpDays,
                          pharmacyStatus: v.pharmacyStatus ?? "Pending",
                          visitDate: v.date,
                          bookingId: v.bookingId,
                        },
                      ];
                    }
                    return [];
                  });
                  if (allOldRx.length === 0) return null;
                  return (
                    <div className="rounded-2xl border border-slate-900/10 bg-white p-3.5 text-xs space-y-2.5">
                      <p className="font-bold uppercase tracking-wider text-[#132238]/65">
                        Old Medicines &amp; Visit History ({allOldRx.length})
                      </p>
                      <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                        {allOldRx.map((rx, idx) => {
                          const isExpanded = expandedConsultRxId === rx.id;
                          return (
                            <div
                              key={rx.id}
                              className="rounded-xl border border-amber-300/70 bg-white overflow-hidden"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedConsultRxId(isExpanded ? null : rx.id)
                                }
                                className={`flex w-full flex-wrap items-center justify-between gap-2 px-3 py-2 text-left transition hover:bg-amber-100/60 cursor-pointer ${isExpanded
                                  ? "border-b border-amber-200/70 bg-amber-50/90"
                                  : "bg-amber-50/40"
                                  }`}
                              >
                                <div className="flex items-center gap-1.5">
                                  <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-amber-200/80 text-[11px] font-bold text-[#132238]">
                                    {isExpanded ? "−" : "+"}
                                  </span>
                                  <span className="font-serif text-xs font-bold text-[#132238]">
                                    Rx #{idx + 1}
                                  </span>
                                  <span className="text-[11px] text-[#132238]/70">
                                    • {rx.visitDate}
                                  </span>
                                  {rx.items && rx.items.length > 0 && (
                                    <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#132238]/75 border border-slate-900/10">
                                      {rx.items.length} Med{rx.items.length > 1 ? "s" : ""}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${rx.pharmacyStatus === "Dispensed"
                                      ? "bg-slate-200 text-slate-800"
                                      : rx.pharmacyStatus === "Prepared"
                                        ? "bg-sky-100 text-sky-800"
                                        : "bg-amber-100 text-amber-800"
                                      }`}
                                  >
                                    {rx.pharmacyStatus}
                                  </span>
                                  <span className="text-[10px] font-semibold text-[#132238]/60">
                                    {isExpanded ? "Hide" : "View"}
                                  </span>
                                </div>
                              </button>

                              {isExpanded && (
                                <div className="p-2.5 space-y-2">
                                  {rx.items && rx.items.length > 0 ? (
                                    <div className="overflow-x-auto">
                                      <table className="w-full text-left text-[11px]">
                                        <thead className="border-b border-slate-900/10 text-[9px] font-bold uppercase tracking-wider text-[#132238]/55">
                                          <tr>
                                            <th className="pb-1 pr-1.5">#</th>
                                            <th className="pb-1 pr-2">Medicine</th>
                                            <th className="pb-1 pr-2">Dose</th>
                                            <th className="pb-1 pr-2">Freq</th>
                                            <th className="pb-1">Duration</th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-900/10">
                                          {rx.items.map((m, mIdx) => (
                                            <tr key={`${m.name}-${mIdx}`}>
                                              <td className="py-1.5 pr-1.5 font-bold text-amber-700">
                                                {mIdx + 1}
                                              </td>
                                              <td className="py-1.5 pr-2 font-bold text-[#132238]">
                                                {m.name}
                                              </td>
                                              <td className="py-1.5 pr-2 text-[#132238]/80">
                                                {m.quantity} {m.doseForm.split(" ")[0]}
                                              </td>
                                              <td className="py-1.5 pr-2 text-[#132238]/80">
                                                {m.frequency}
                                              </td>
                                              <td className="py-1.5 font-semibold text-[#132238]">
                                                {m.duration}
                                              </td>
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  ) : (
                                    <p className="whitespace-pre-line text-[11px] text-[#132238]/85">
                                      {rx.medicines}
                                    </p>
                                  )}

                                  <div className="flex items-center justify-between border-t border-slate-900/10 pt-1.5 text-[10px] text-[#132238]/60">
                                    <span>
                                      {rx.bookingId}
                                      {rx.followUpDays ? ` • ${rx.followUpDays} Days` : ""}
                                    </span>
                                    {rx.items && rx.items.length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPendingMedicines((prev) => [
                                            ...prev,
                                            ...(rx.items ?? []).map((item) => ({
                                              name: item.name,
                                              doseForm: item.doseForm,
                                              quantity: item.quantity,
                                              frequency: item.frequency,
                                              timing: item.timing,
                                              duration: item.duration,
                                            })),
                                          ])
                                        }
                                        className="rounded-md bg-[#132238] px-2 py-0.5 text-[10px] font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
                                      >
                                        + Repeat Rx
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Right Column: Structured Homeopathic Medicine Builder & Queue */}
              <div className="space-y-3 lg:col-span-7">
                {/* Structured Homeopathic Medicine Builder */}
                <div className="rounded-2xl border border-slate-900/10 bg-[#faf7f2] p-4 space-y-3.5">
                  <div>
                    <label className="block text-xs font-bold text-[#132238]/85">
                      Medicine Name *
                    </label>
                    <input
                      type="text"
                      value={medName}
                      onChange={(e) => setMedName(e.target.value)}
                      placeholder="e.g. Clematis Erecta Q / Acid Phos 30"
                      className="mt-1 w-full rounded-xl border border-slate-900/15 bg-white px-3.5 py-2 text-sm focus:border-amber-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#132238]/85">
                      Dose (Form &amp; Quantity)
                    </label>
                    <DownwardSelect
                      value={medDoseForm}
                      onChange={setMedDoseForm}
                      options={[
                        {
                          value: "Drops (Dilution / Tincture)",
                          label: "Drops (Dilution / Tincture)",
                        },
                        {
                          value: "Mother Tincture (Q)",
                          label: "Mother Tincture (Q)",
                        },
                        { value: "Globules / Pills", label: "Globules / Pills" },
                        {
                          value: "Tablets (Biochemic / Trituration)",
                          label: "Tablets (Biochemic / Trituration)",
                        },
                        {
                          value: "Powder (Sac Lac / Trituration)",
                          label: "Powder (Sac Lac / Trituration)",
                        },
                        { value: "Syrup / Tonic", label: "Syrup / Tonic" },
                        {
                          value: "Ointment / Cream / Gel",
                          label: "Ointment / Cream / Gel",
                        },
                        {
                          value: "Oil (Hair / Massage)",
                          label: "Oil (Hair / Massage)",
                        },
                        {
                          value: "Eye / Ear / Nasal Drops",
                          label: "Eye / Ear / Nasal Drops",
                        },
                        {
                          value: "Lotion / External Application",
                          label: "Lotion / External Application",
                        },
                        { value: "Custom", label: "Custom (Enter manually)" },
                      ]}
                    />
                    {medDoseForm === "Custom" && (
                      <input
                        type="text"
                        value={medCustomDoseForm}
                        onChange={(e) => setMedCustomDoseForm(e.target.value)}
                        placeholder="Enter custom dose form..."
                        className="mt-2 w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs text-[#132238] focus:border-amber-700 focus:outline-none"
                      />
                    )}

                    <div className="mt-2.5">
                      <span className="block text-xs font-semibold text-[#132238]/75">
                        Drops / Quantity
                      </span>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {["5", "10", "15", "20", "30", "0"].map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => setMedQty(q)}
                            className={`rounded-lg border px-3 py-1.5 text-xs font-bold cursor-pointer ${medQty === q
                              ? "border-[#132238] bg-[#132238] text-amber-300"
                              : "border-slate-900/15 bg-white text-[#132238] hover:bg-amber-50"
                              }`}
                          >
                            {q}
                          </button>
                        ))}
                        <input
                          type="number"
                          min={0}
                          value={medQty}
                          onChange={(e) => setMedQty(e.target.value)}
                          className="w-20 rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 text-xs font-bold text-[#132238]"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-[#132238]/85">
                        Frequency
                      </label>
                      <DownwardSelect
                        value={medFrequency}
                        onChange={setMedFrequency}
                        options={[
                          { value: "BD (Twice Daily)", label: "BD (Twice Daily)" },
                          { value: "OD (Once Daily)", label: "OD (Once Daily)" },
                          {
                            value: "TDS (3 Times Daily)",
                            label: "TDS (3 Times Daily)",
                          },
                          {
                            value: "QID (4 Times Daily)",
                            label: "QID (4 Times Daily)",
                          },
                          {
                            value: "HS (At Bedtime / Night)",
                            label: "HS (At Bedtime / Night)",
                          },
                          {
                            value: "Stat (Single Dose)",
                            label: "Stat (Single Dose)",
                          },
                          { value: "SOS (As Needed)", label: "SOS (As Needed)" },
                          {
                            value: "Q2H (Every 2 Hours)",
                            label: "Q2H (Every 2 Hours)",
                          },
                          {
                            value: "Q4H (Every 4 Hours)",
                            label: "Q4H (Every 4 Hours)",
                          },
                          {
                            value: "Q6H (Every 6 Hours)",
                            label: "Q6H (Every 6 Hours)",
                          },
                          {
                            value: "Q8H (Every 8 Hours)",
                            label: "Q8H (Every 8 Hours)",
                          },
                          {
                            value: "Alt. Days (Alternate Days)",
                            label: "Alt. Days (Alternate Days)",
                          },
                          {
                            value: "Weekly (Once a Week)",
                            label: "Weekly (Once a Week)",
                          },
                          {
                            value: "Fortnightly (Every 15 Days)",
                            label: "Fortnightly (Every 15 Days)",
                          },
                          {
                            value: "Monthly (Once a Month)",
                            label: "Monthly (Once a Month)",
                          },
                          { value: "Custom", label: "Custom (Enter manually)" },
                        ]}
                      />
                      {medFrequency === "Custom" && (
                        <input
                          type="text"
                          value={medCustomFrequency}
                          onChange={(e) => setMedCustomFrequency(e.target.value)}
                          placeholder="e.g. Every 3 Hours / Twice Weekly..."
                          className="mt-2 w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs text-[#132238] focus:border-amber-700 focus:outline-none"
                        />
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#132238]/85">
                        Duration
                      </label>
                      <DownwardSelect
                        value={medDuration}
                        onChange={setMedDuration}
                        options={[
                          { value: "7 Days", label: "7 Days" },
                          { value: "15 Days", label: "15 Days" },
                          { value: "1 Month", label: "1 Month" },
                          { value: "2 Months", label: "2 Months" },
                          { value: "3 Months", label: "3 Months" },
                          { value: "Custom", label: "Custom (Enter manually)" },
                        ]}
                      />
                      {medDuration === "Custom" && (
                        <input
                          type="text"
                          value={medCustomDuration}
                          onChange={(e) => setMedCustomDuration(e.target.value)}
                          placeholder="e.g. 10 Days / 6 Weeks..."
                          className="mt-2 w-full rounded-xl border border-amber-300 bg-white px-3 py-2 text-xs text-[#132238] focus:border-amber-700 focus:outline-none"
                        />
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#132238]/85">
                      Timing / Instructions
                    </label>
                    <DownwardSelect
                      value={medTiming}
                      onChange={setMedTiming}
                      options={[
                        { value: "After Food", label: "After Food" },
                        { value: "Before Food", label: "Before Food" },
                        { value: "Empty Stomach", label: "Empty Stomach" },
                        { value: "At Bedtime", label: "At Bedtime" },
                        { value: "Custom", label: "Custom (Enter manually)" },
                      ]}
                    />
                    {medTiming === "Custom" && (
                      <input
                        type="text"
                        value={medCustomTiming}
                        onChange={(e) => setMedCustomTiming(e.target.value)}
                        placeholder="Enter custom timing or instruction..."
                        className="mt-2 w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs text-[#132238] focus:border-amber-700 focus:outline-none"
                      />
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleAddMedicineItem}
                    disabled={!medName.trim()}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-[#132238] hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add Medicine
                  </button>
                </div>

                {/* Added Medicines Queue */}
                {pendingMedicines.length > 0 && (
                  <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-3.5 text-xs space-y-2">
                    <p className="font-bold uppercase tracking-wider text-amber-900">
                      Medicines in Current Prescription ({pendingMedicines.length})
                    </p>
                    <div className="max-h-44 overflow-y-auto space-y-2 pr-1">
                      {pendingMedicines.map((m, idx) => (
                        <div
                          key={`${m.name}-${idx}`}
                          className="flex items-start justify-between gap-2 rounded-lg bg-white p-2 border border-amber-200"
                        >
                          <div>
                            <p className="font-bold text-[#132238]">
                              {idx + 1}. {m.name}
                            </p>
                            <p className="text-[11px] text-[#132238]/75">
                              {m.quantity} {m.doseForm} • {m.frequency} • {m.timing} •{" "}
                              {m.duration}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingMedicines((prev) =>
                                prev.filter((_, i) => i !== idx)
                              )
                            }
                            className="text-red-200 hover:text-red-800 cursor-pointer"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-between gap-2.5 border-t border-slate-900/10 pt-4">
              <button
                type="button"
                onClick={() =>
                  handlePrintDocument(
                    {
                      ...editingAppointment,
                      doctorNotes:
                        pendingMedicines.length > 0
                          ? formatMedicineSummary(pendingMedicines)
                          : (() => {
                            const current = buildCurrentMedicineItem();
                            return current
                              ? formatMedicineSummary([current])
                              : editingAppointment.doctorNotes;
                          })(),
                      followUpDays: followUpDraft,
                      symptoms: symptomsDraft.trim() || editingAppointment.symptoms,
                    },
                    "rx"
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/15 px-4 py-2 text-xs font-bold text-[#132238] hover:bg-slate-100 cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Rx
              </button>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleSaveDoctorNotes(false, true)}
                  disabled={
                    savingId === editingAppointment.bookingId ||
                    (pendingMedicines.length === 0 &&
                      !medName.trim() &&
                      !symptomsDraft.trim())
                  }
                  className="rounded-full border border-slate-900/15 px-4 py-2 text-xs font-bold text-[#132238] hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                >
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={() => void handleSaveDoctorNotes(true, true)}
                  disabled={
                    savingId === editingAppointment.bookingId ||
                    (pendingMedicines.length === 0 && !medName.trim())
                  }
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#132238] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-amber-300" />
                  Send Prescription to Pharmacy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Patient EMR & Medicine History Modal */}
      {historyModalOpen && (
        <div
          onClick={() => {
            setHistoryModalOpen(false);
            setExpandedRxId(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#132238]/60 p-2.5 sm:p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-900/10 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  Patient Medicine &amp; Visit History
                </p>
                <h3 className="font-serif text-xl font-bold text-[#132238]">
                  {historyResult?.patient?.name ||
                    historyResult?.appointments[0]?.patientName ||
                    "Patient Lookup"}{" "}
                  {historyResult?.patientId && (
                    <span className="ml-1 rounded bg-[#132238] px-2 py-0.5 font-mono text-xs text-amber-300">
                      {historyResult.patientId}
                    </span>
                  )}
                </h3>
                {(historyResult?.patient || historyResult?.appointments[0]) && (
                  <p className="mt-0.5 text-xs text-[#132238]/75">
                    {historyResult?.patient?.age || historyResult?.appointments[0]?.age
                      ? `${historyResult?.patient?.age || historyResult?.appointments[0]?.age} yrs • `
                      : ""}
                    {historyResult?.patient?.gender || historyResult?.appointments[0]?.gender
                      ? `${historyResult?.patient?.gender || historyResult?.appointments[0]?.gender} • `
                      : ""}
                    {historyResult?.patient?.phone || historyResult?.appointments[0]?.phone}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={(e) => {
                  e.stopPropagation();
                  setHistoryModalOpen(false);
                  setExpandedRxId(null);
                }}
                className="relative z-10 shrink-0 rounded-lg p-2 text-[#132238]/70 hover:bg-slate-100 hover:text-[#132238] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {historyLoading ? (
              <p className="py-8 text-center text-sm text-[#132238]/70">
                Loading patient history...
              </p>
            ) : !historyResult || historyResult.appointments.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#132238]/70">
                No visits or medicines found for &ldquo;{historyQuery}&rdquo;.
              </p>
            ) : (
              <div className="space-y-4">
                {historyResult.appointments.map((apt) => (
                  <div
                    key={apt.bookingId}
                    className="rounded-2xl border border-slate-900/10 bg-[#faf7f2] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-bold text-amber-700">
                          {apt.bookingId}
                        </span>
                        <span className="ml-2 text-xs font-semibold text-[#132238]">
                          {apt.date} • {apt.timeSlot}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#132238]/80">
                        {apt.doctorName} ({apt.treatmentTitle})
                      </span>
                    </div>

                    {apt.prescriptions && apt.prescriptions.length > 0 ? (
                      <div className="space-y-2.5">
                        {apt.prescriptions.map((rx, idx) => {
                          const isExpanded = expandedRxId === rx.id;
                          return (
                            <div
                              key={rx.id}
                              className="rounded-xl border border-amber-300/70 bg-white overflow-hidden text-xs shadow-xs"
                            >
                              {/* Clickable Prescription Accordion Header */}
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRxId(isExpanded ? null : rx.id)
                                }
                                className={`flex w-full flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-left transition hover:bg-amber-100/60 ${isExpanded
                                  ? "border-b border-amber-200/70 bg-amber-50/90"
                                  : "bg-amber-50/50"
                                  }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-amber-200/70 text-xs font-bold text-[#132238]">
                                    {isExpanded ? "−" : "+"}
                                  </span>
                                  <span className="font-serif text-sm font-bold text-[#132238]">
                                    Rx #{idx + 1}
                                  </span>
                                  {rx.items && rx.items.length > 0 && (
                                    <span className="rounded bg-white/80 px-2 py-0.5 text-[11px] font-medium text-[#132238]/70 border border-slate-900/10">
                                      {rx.items.length} Medicine{rx.items.length > 1 ? "s" : ""}
                                    </span>
                                  )}
                                  {rx.followUpDays && (
                                    <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200">
                                      Follow-Up: {rx.followUpDays} Days
                                    </span>
                                  )}
                                  {role !== "pharmacy" && apt.symptoms?.trim() && (
                                    <span
                                      role="button"
                                      tabIndex={0}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setExpandedSymptomsId(
                                          expandedSymptomsId === rx.id
                                            ? null
                                            : rx.id
                                        );
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          setExpandedSymptomsId(
                                            expandedSymptomsId === rx.id
                                              ? null
                                              : rx.id
                                          );
                                        }
                                      }}
                                      className={`rounded px-2 py-0.5 text-[11px] font-semibold border transition cursor-pointer ${expandedSymptomsId === rx.id
                                        ? "bg-[#132238] text-amber-300 border-[#132238]"
                                        : "bg-white text-[#132238] border-slate-900/15 hover:bg-slate-100"
                                        }`}
                                    >
                                      {expandedSymptomsId === rx.id
                                        ? "Hide Symptoms"
                                        : "Symptoms"}
                                    </span>
                                  )}
                                  {(role === "pharmacy" || role === "admin" || role === "manager") &&
                                    typeof rx.medicineTotal === "number" &&
                                    rx.medicineTotal > 0 && (
                                      <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-800 border border-emerald-200">
                                        ₹{rx.medicineTotal.toLocaleString("en-IN")}
                                      </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${rx.pharmacyStatus === "Dispensed"
                                      ? "bg-slate-200 text-slate-800"
                                      : rx.pharmacyStatus === "Prepared"
                                        ? "bg-sky-100 text-sky-800"
                                        : "bg-amber-100 text-amber-800"
                                      }`}
                                  >
                                    Pharmacy: {rx.pharmacyStatus}
                                  </span>
                                  <span className="text-[11px] font-semibold text-[#132238]/60">
                                    {isExpanded ? "Hide" : "View"}
                                  </span>
                                </div>
                              </button>

                              {/* Symptoms Box (when Symptoms button on this Rx is clicked) */}
                              {role !== "pharmacy" &&
                                apt.symptoms?.trim() &&
                                expandedSymptomsId === rx.id && (
                                  <div className="border-b border-amber-200/70 bg-slate-50/90 px-4 py-3 text-xs">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#132238]/60 mb-1">
                                      Chief Complaints / Symptoms
                                    </p>
                                    <div className="max-h-28 overflow-y-auto rounded-lg border border-slate-900/10 bg-white px-3 py-2 text-xs leading-relaxed text-[#132238]/85 whitespace-pre-wrap break-words">
                                      {apt.symptoms}
                                    </div>
                                  </div>
                                )}

                              {/* Structured Medicine Table or Clean Lines (only when clicked/expanded) */}
                              {isExpanded && (
                                <div className="p-3.5">
                                  {rx.items && rx.items.length > 0 ? (
                                    <div className="overflow-x-auto">
                                      <table className="w-full text-left text-xs">
                                        <thead className="border-b border-slate-900/10 text-[10px] font-bold uppercase tracking-wider text-[#132238]/60">
                                          <tr>
                                            <th className="pb-1.5 pr-2">#</th>
                                            <th className="pb-1.5 pr-3">Medicine (Dawa)</th>
                                            <th className="pb-1.5 pr-3">Dose</th>
                                            <th className="pb-1.5 pr-3">Freq</th>
                                            <th className="pb-1.5 pr-3">Timing</th>
                                            <th className="pb-1.5 pr-3">Duration</th>
                                            {(role === "pharmacy" || role === "admin" || role === "manager") && (
                                              <th className="pb-1.5 text-right">Price</th>
                                            )}
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-900/10">
                                          {rx.items.map((m, mIdx) => (
                                            <tr key={`${m.name}-${mIdx}`}>
                                              <td className="py-2 pr-2 font-bold text-amber-700">
                                                {mIdx + 1}
                                              </td>
                                              <td className="py-2 pr-3 font-bold text-[#132238]">
                                                {m.name}
                                              </td>
                                              <td className="py-2 pr-3 text-[#132238]/85">
                                                {formatDoseText(m.quantity, m.doseForm)}
                                              </td>
                                              <td className="py-2 pr-3 text-[#132238]/85">
                                                {m.frequency}
                                              </td>
                                              <td className="py-2 pr-3 text-[#132238]/85">
                                                {m.timing}
                                              </td>
                                              <td className="py-2 pr-3 font-semibold text-[#132238]">
                                                {m.duration}
                                              </td>
                                              {(role === "pharmacy" || role === "admin" || role === "manager") && (
                                                <td className="py-2 text-right font-bold text-emerald-800">
                                                  {typeof m.price === "number" && m.price > 0
                                                    ? `₹${m.price}`
                                                    : "—"}
                                                </td>
                                              )}
                                            </tr>
                                          ))}
                                        </tbody>
                                      </table>
                                    </div>
                                  ) : (
                                    <p className="whitespace-pre-line text-sm font-medium text-[#132238]">
                                      {rx.medicines}
                                    </p>
                                  )}

                                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/10 pt-2 text-[11px] text-[#132238]/60">
                                    <span>
                                      Prescribed: {new Date(rx.prescribedAt).toLocaleString()}
                                      {rx.dispensedAt
                                        ? ` • Dispensed: ${new Date(rx.dispensedAt).toLocaleString()}`
                                        : ""}
                                    </span>
                                    {role === "pharmacy" && (
                                      <button
                                        type="button"
                                        onClick={() => openPricingModal(apt, rx)}
                                        className="rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                                      >
                                        {rx.medicineTotal
                                          ? `Edit Price (₹${rx.medicineTotal})`
                                          : "+ Set Medicine Price"}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-[#132238]/65">
                        {apt.doctorNotes || "No medicines prescribed on this visit yet."}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handlePrintDocument(apt, "rx")}
                        className="inline-flex items-center gap-1 rounded-full border border-slate-900/15 bg-white px-3.5 py-1.5 text-xs font-bold text-[#132238] hover:bg-slate-100 cursor-pointer"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Print Rx
                      </button>
                      {(role === "doctor" || role === "admin" || role === "manager") && (
                        <button
                          type="button"
                          onClick={() => {
                            setHistoryModalOpen(false);
                            setEditingAppointment(apt);
                            setNotesDraft("");
                            setSymptomsDraft(apt.symptoms || "");
                            setFollowUpDraft(apt.followUpDays ?? 15);
                          }}
                          className="rounded-full bg-[#132238] px-4 py-1.5 text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
                        >
                          + Add New Medicine for this Patient
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Collect In-Clinic Payment Modal */}
      {paymentTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#132238]/60 p-2.5 sm:p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCollectPayment}
            className="w-full max-w-sm rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-900/10 pb-3">
              <h3 className="font-serif text-lg font-bold text-[#132238]">
                Collect Consultation Fee
              </h3>
              <button
                type="button"
                onClick={() => setPaymentTarget(null)}
                className="rounded-lg p-1 text-[#132238]/60 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-[#faf7f2] p-3.5 text-xs">
              <p className="font-bold text-[#132238]">{paymentTarget.patientName}</p>
              <p className="text-[#132238]/70">
                {paymentTarget.bookingId} • {paymentTarget.doctorName}
              </p>
              <p className="mt-2 font-serif text-xl font-bold text-amber-700">
                ₹{paymentTarget.fee}
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#132238]/80">
                Payment Mode
              </label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(["UPI", "Cash", "Card"] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`rounded-xl border py-2 text-xs font-bold cursor-pointer ${paymentMethod === m
                      ? "border-[#132238] bg-[#132238] text-amber-300"
                      : "border-slate-900/15 bg-white text-[#132238]"
                      }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPaymentTarget(null)}
                className="rounded-full border border-slate-900/15 px-4 py-2 text-xs font-bold text-[#132238] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingId === paymentTarget.bookingId}
                className="rounded-full bg-[#132238] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                Mark Paid
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reschedule Appointment Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#132238]/60 p-2.5 sm:p-4 backdrop-blur-sm">
          <form
            onSubmit={handleRescheduleSubmit}
            className="w-full max-w-md rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-900/10 pb-3">
              <h3 className="font-serif text-lg font-bold text-[#132238]">
                Reschedule Appointment
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="rounded-lg p-1 text-[#132238]/60 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="text-xs text-[#132238]/75">
              <strong>{rescheduleTarget.patientName}</strong> ({rescheduleTarget.bookingId})
              with {rescheduleTarget.doctorName}
            </p>

            {rescheduleError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {rescheduleError}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  New Date
                </label>
                <input
                  type="date"
                  required
                  value={rescheduleDate}
                  onChange={(e) => setRescheduleDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  New Time Slot
                </label>
                <select
                  value={rescheduleSlot}
                  onChange={(e) => setRescheduleSlot(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                >
                  {Object.values(TIME_SLOTS)
                    .flat()
                    .map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="rounded-full border border-slate-900/15 px-4 py-2 text-xs font-bold text-[#132238] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingId === rescheduleTarget.bookingId}
                className="rounded-full bg-[#132238] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
              >
                Save New Slot
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Frontdesk Walk-In Booking Modal */}
      {showWalkIn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#132238]/60 p-2.5 sm:p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateWalkIn}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-900/10 pb-3">
              <h3 className="font-serif text-xl font-semibold text-[#132238]">
                New Walk-In / Phone Booking
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowWalkIn(false);
                  setWalkInError(null);
                }}
                className="rounded-lg p-1.5 text-[#132238]/60 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {walkInError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                {walkInError}
              </div>
            )}

            {/* Returning Patient Lookup by Patient ID or Phone */}
            <div className="rounded-2xl border border-amber-300/70 bg-amber-50/70 p-3 space-y-2">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-amber-900">
                Returning Patient? Auto-Fill by Patient ID or Phone
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={walkInLookup}
                  onChange={(e) => setWalkInLookup(e.target.value)}
                  placeholder="PT-2026-1001 or Phone..."
                  className="flex-1 rounded-xl border border-slate-900/15 bg-white px-3 py-1.5 text-xs focus:border-amber-700 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleWalkInLookup()}
                  className="rounded-xl bg-[#132238] px-3.5 py-1.5 text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
                >
                  Find Patient
                </button>
              </div>
              {walkInLookupMsg && (
                <p className="text-[11px] font-semibold text-[#132238]">
                  {walkInLookupMsg}
                </p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Patient Name *
                </label>
                <input
                  type="text"
                  required
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder="Full name"
                  className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={walkInPhone}
                  onChange={(e) => setWalkInPhone(e.target.value)}
                  placeholder="+91 98..."
                  className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Age (Years)
                </label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={walkInAge}
                  onChange={(e) => setWalkInAge(e.target.value)}
                  placeholder="e.g. 32"
                  className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Gender
                </label>
                <select
                  value={walkInGender}
                  onChange={(e) =>
                    setWalkInGender(e.target.value as "Male" | "Female" | "Other")
                  }
                  className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Doctor
                </label>
                <select
                  value={walkInDoctorId}
                  onChange={(e) => setWalkInDoctorId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                >
                  {liveDoctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Specialty
                </label>
                <select
                  value={walkInTreatmentId}
                  onChange={(e) => setWalkInTreatmentId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                >
                  {TREATMENTS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Mode
                </label>
                <select
                  value={walkInMode}
                  onChange={(e) =>
                    setWalkInMode(e.target.value as "clinic" | "online")
                  }
                  className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                >
                  <option value="clinic">In-Clinic Visit</option>
                  <option value="online">Online Video</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#132238]/80">
                  Today&apos;s Slot
                </label>
                <select
                  value={walkInSlot}
                  onChange={(e) => setWalkInSlot(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
                >
                  {Object.values(TIME_SLOTS)
                    .flat()
                    .map((slot) => {
                      const isTaken = walkInBookedSlots.includes(slot);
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
                Symptoms / Note
              </label>
              <textarea
                rows={2}
                value={walkInSymptoms}
                onChange={(e) => setWalkInSymptoms(e.target.value)}
                placeholder="Brief health concern..."
                className="mt-1 w-full rounded-xl border border-slate-900/15 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowWalkIn(false)}
                className="rounded-full border border-slate-900/15 px-4 py-2 text-xs font-bold text-[#132238] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={walkInSubmitting}
                className="rounded-full bg-[#132238] px-5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {walkInSubmitting ? "Creating..." : "Create Appointment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pharmacy Medicine Price Modal */}
      {pricingTarget && (
        <div
          onClick={() => setPricingTarget(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#132238]/60 p-2.5 sm:p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleSaveMedicinePrice}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-slate-900/10 pb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  {pricingTarget.apt.bookingId} • {pricingTarget.apt.patientName}
                </p>
                <h3 className="font-serif text-xl font-bold text-[#132238]">
                  Set Medicine Price (₹)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPricingTarget(null)}
                className="rounded-lg p-1.5 text-[#132238]/60 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {pricingItems.length > 0 ? (
              <div className="space-y-2.5">
                {pricingItems.map((item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-900/10 bg-[#faf7f2] p-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-[#132238]">
                        {idx + 1}. {item.name}
                      </p>
                      <p className="text-xs text-[#132238]/70">
                        {item.quantity} {item.doseForm.split(" ")[0]} • {item.duration}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-bold text-[#132238]">₹</span>
                      <input
                        type="number"
                        min={0}
                        step="1"
                        value={item.price ?? ""}
                        onChange={(e) => {
                          const val = e.target.value === "" ? undefined : Number(e.target.value);
                          setPricingItems((prev) =>
                            prev.map((m, i) => (i === idx ? { ...m, price: val } : m))
                          );
                        }}
                        placeholder="0"
                        className="w-24 rounded-lg border border-slate-900/15 bg-white px-2.5 py-1.5 text-right text-sm font-bold text-[#132238] focus:border-emerald-200 focus:outline-none"
                      />
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-900">
                    Total Medicine Bill
                  </span>
                  <span className="font-serif text-xl font-bold text-emerald-900">
                    ₹
                    {pricingItems
                      .reduce((sum, i) => sum + (Number(i.price) || 0), 0)
                      .toLocaleString("en-IN")}
                  </span>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="rounded-xl bg-[#faf7f2] p-3 text-xs text-[#132238]/80 whitespace-pre-line">
                  {pricingTarget.rx.medicines}
                </p>
                <div>
                  <label className="block text-xs font-bold text-[#132238]/80">
                    Total Medicine Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={pricingManualTotal}
                    onChange={(e) => setPricingManualTotal(e.target.value)}
                    placeholder="Enter total medicine amount in ₹"
                    className="mt-1 w-full rounded-xl border border-slate-900/15 px-3.5 py-2 text-sm font-bold text-[#132238] focus:border-emerald-200 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {pricingTarget.dispenseAfter && (
              <p className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900">
                Medicine price is required before marking this prescription as Dispensed.
              </p>
            )}
            {pricingError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
                {pricingError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPricingTarget(null)}
                className="rounded-full border border-slate-900/15 px-4 py-2 text-xs font-bold text-[#132238] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingId === pricingTarget.apt.bookingId}
                className="rounded-full bg-[#132238] px-5 py-2 text-xs font-bold text-amber-300 hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
              >
                {savingId === pricingTarget.apt.bookingId
                  ? "Saving..."
                  : pricingTarget.dispenseAfter
                    ? "Save Price & Mark Dispensed"
                    : "Save Medicine Price"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* In-Page Prescription / Slip Preview Modal */}
      {printPreview && (
        <div
          onClick={() => setPrintPreview(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#132238]/65 p-2.5 sm:p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-4 sm:p-6 shadow-2xl space-y-5"
          >
            <img
              src="/images/logo-trimmed.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none select-none absolute left-1/2 top-1/2 z-0 w-80 sm:w-[440px] -translate-x-1/2 -translate-y-1/2 opacity-[0.22]"
            />
            <div className="relative z-10 space-y-3 text-[11px]">
              <div className="h-[3px] w-full bg-gradient-to-r from-[#132238] to-amber-700" />
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#132238] pb-2.5">
                <div className="flex items-start gap-2.5">
                  <img
                    src="/images/logo-trimmed.png"
                    alt="TreevaCare Logo"
                    className="h-11 w-auto shrink-0 object-contain"
                  />
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#132238]">
                      {clinicSettings.clinicName}
                    </h3>
                    <p className="text-[10px] font-medium uppercase tracking-wider text-amber-700">
                      {clinicSettings.tagline}
                    </p>
                    <p className="mt-0.5 text-[10px] text-[#132238]/70">
                      {clinicSettings.address} • Ph: {clinicSettings.phone} •{" "}
                      {clinicSettings.email}
                    </p>
                    <p className="text-[10px] text-[#132238]/60">
                      Clinic Reg. No: {clinicSettings.regNo} • Timings:{" "}
                      {clinicSettings.timings}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-start gap-3">
                  <div className="whitespace-nowrap text-right text-[10px] text-[#132238]/85 space-y-0.5">
                    {printPreview.apt.tokenNumber && (
                      <p className="font-semibold text-amber-700">
                        Token #{printPreview.apt.tokenNumber}
                      </p>
                    )}
                    <p>Ref / Booking: {printPreview.apt.bookingId}</p>
                    {printPreview.apt.patientId && (
                      <p>Patient ID: {printPreview.apt.patientId}</p>
                    )}
                    <p>
                      Date: {printPreview.apt.date} • {printPreview.apt.timeSlot}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close preview"
                    onClick={() => setPrintPreview(null)}
                    className="rounded-lg p-1 text-[#132238]/60 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 border-b border-slate-200 pb-2.5 text-[11px] text-[#132238]">
                <div>
                  <span className="block text-[9px] font-medium uppercase tracking-wider text-[#132238]/55">
                    Patient Name &amp; Age
                  </span>
                  <span>
                    {printPreview.apt.patientName}
                    {(printPreview.apt.age || printPreview.apt.gender) &&
                      ` (${printPreview.apt.age ? `${printPreview.apt.age} yrs` : ""}${printPreview.apt.age && printPreview.apt.gender ? " / " : ""
                      }${printPreview.apt.gender || ""})`}
                  </span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium uppercase tracking-wider text-[#132238]/55">
                    Contact Number
                  </span>
                  <span>{printPreview.apt.phone}</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium uppercase tracking-wider text-[#132238]/55">
                    Consulting Physician
                  </span>
                  <span>{printPreview.apt.doctorName}</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium uppercase tracking-wider text-[#132238]/55">
                    Department / Specialty
                  </span>
                  <span>{printPreview.apt.treatmentTitle}</span>
                </div>
                <div>
                  <span className="block text-[9px] font-medium uppercase tracking-wider text-[#132238]/55">
                    Consultation Mode
                  </span>
                  <span>
                    {printPreview.apt.mode === "online"
                      ? "Online Video Consultation"
                      : "In-Clinic Visit"}
                  </span>
                </div>
                {printPreview.type === "slip" ? (
                  <div>
                    <span className="block text-[9px] font-medium uppercase tracking-wider text-[#132238]/55">
                      Fee Status
                    </span>
                    <span>
                      ₹{printPreview.apt.fee} ({printPreview.apt.paymentStatus}
                      {printPreview.apt.paymentMethod
                        ? ` • ${printPreview.apt.paymentMethod}`
                        : ""}
                      )
                    </span>
                  </div>
                ) : (
                  <div>
                    <span className="block text-[9px] font-medium uppercase tracking-wider text-[#132238]/55">
                      Prescription Validity
                    </span>
                    <span>{formatRxValidity(printPreview.apt.date)}</span>
                  </div>
                )}
              </div>

              {printPreview.type === "rx" ? (
                <div className="space-y-2.5 text-[11px] text-[#132238]">
                  {role !== "pharmacy" && role !== "frontdesk" && (
                    <p>
                      Chief Complaints / Symptoms:{" "}
                      {printPreview.apt.symptoms || "N/A"}
                    </p>
                  )}
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-[#132238] mb-1.5">
                      <span className="font-serif text-lg text-amber-700">&#8478;</span>
                      <span>Prescribed Homeopathic Medicines</span>
                    </p>
                    {(() => {
                      const latestRx =
                        printPreview.apt.prescriptions &&
                          printPreview.apt.prescriptions.length > 0
                          ? printPreview.apt.prescriptions[
                          printPreview.apt.prescriptions.length - 1
                          ]
                          : null;
                      const medTotal =
                        latestRx?.medicineTotal ??
                        printPreview.apt.medicineTotal ??
                        0;
                      const showItemPrices = Boolean(
                        latestRx?.items?.some(
                          (m) => typeof m.price === "number" && m.price > 0
                        ) || medTotal > 0
                      );
                      return (
                        <>
                          {latestRx?.items && latestRx.items.length > 0 ? (
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-[11px]">
                                <thead className="border-y border-slate-300 bg-slate-50 text-[9.5px] uppercase tracking-wider text-[#132238]/70">
                                  <tr>
                                    <th className="py-1.5 px-1.5 font-semibold">#</th>
                                    <th className="py-1.5 px-2 font-semibold">Medicine Name</th>
                                    <th className="py-1.5 px-2 font-semibold">Dose &amp; Form</th>
                                    <th className="py-1.5 px-2 font-semibold">Frequency</th>
                                    <th className="py-1.5 px-2 font-semibold">Timing</th>
                                    <th className="py-1.5 px-2 font-semibold">Duration</th>
                                    {showItemPrices && (
                                      <th className="py-1.5 px-2 text-right font-semibold">
                                        Price (₹)
                                      </th>
                                    )}
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-200">
                                  {latestRx.items.map((m, idx) => (
                                    <tr key={`${m.name}-${idx}`}>
                                      <td className="py-1.5 px-1.5 font-medium text-amber-700">
                                        {idx + 1}
                                      </td>
                                      <td className="py-1.5 px-2 font-medium">
                                        {m.name}
                                      </td>
                                      <td className="py-1.5 px-2">
                                        {formatDoseText(m.quantity, m.doseForm)}
                                      </td>
                                      <td className="py-1.5 px-2">{m.frequency}</td>
                                      <td className="py-1.5 px-2">{m.timing}</td>
                                      <td className="py-1.5 px-2">
                                        {m.duration}
                                      </td>
                                      {showItemPrices && (
                                        <td className="py-1.5 px-2 text-right font-semibold">
                                          {typeof m.price === "number" && m.price > 0
                                            ? `₹${m.price.toLocaleString("en-IN")}`
                                            : "—"}
                                        </td>
                                      )}
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          ) : (
                            <p className="whitespace-pre-line text-[11px]">
                              {printPreview.apt.doctorNotes ||
                                "To be updated by physician."}
                            </p>
                          )}
                          {medTotal > 0 && (
                            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-300 pt-2 text-[11px] text-[#132238]">
                              <span>
                                <strong>Pharmacy Status:</strong>{" "}
                                {latestRx?.pharmacyStatus ??
                                  printPreview.apt.pharmacyStatus ??
                                  "Pending"}
                              </span>
                              <span className="text-xs font-bold">
                                Total Medicine Bill: ₹
                                {medTotal.toLocaleString("en-IN")}
                              </span>
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2 text-[11px]">
                    <span>
                      Next Follow-Up:{" "}
                      {printPreview.apt.followUpDays
                        ? `After ${printPreview.apt.followUpDays} Days`
                        : "As advised"}
                    </span>
                    <span>
                      Refill Reference:{" "}
                      {printPreview.apt.patientId || printPreview.apt.bookingId}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#132238]/70">
                    Dietary &amp; Dosage Precautions: Maintain a 15–30 minute gap before and after taking homeopathic remedies. Avoid coffee, mint, camphor, or raw onion/garlic near dosage time.
                  </p>
                </div>
              ) : (
                <div className="py-2 text-[11px] text-[#132238] space-y-1">
                  <p className="font-medium">In-Clinic Token &amp; Consultation Receipt</p>
                  <p className="text-[#132238]/80">
                    Please present this slip at the TreevaCare reception desk. Your consultation token is #
                    {printPreview.apt.tokenNumber ?? "—"}.
                  </p>
                </div>
              )}

              <div className="flex items-end justify-between border-t border-[#132238] pt-2.5 text-[10px] text-[#132238]/70">
                <div>
                  <p>Not valid for medico-legal purposes • Please bring Patient ID on next visit</p>
                  <p>TreevaCare Homeopathy Clinic • Kanpur</p>
                </div>
                <div className="w-44 border-t border-[#132238] pt-1 text-center font-medium text-[#132238]">
                  <p>{printPreview.apt.doctorName}</p>
                  <p className="text-[9.5px] font-normal text-[#132238]/65">
                    {printPreview.apt.treatmentTitle}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-slate-900/10 pt-3">
              <button
                type="button"
                onClick={() => setPrintPreview(null)}
                className="rounded-full border border-slate-900/15 px-4 py-2 text-xs font-bold text-[#132238] hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() =>
                  triggerIframePrint(printPreview.apt, printPreview.type)
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-[#132238] px-5 py-2 text-xs font-bold text-amber-300 hover:bg-slate-800 cursor-pointer"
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
