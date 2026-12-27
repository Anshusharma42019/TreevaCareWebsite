import fs from "fs";
import path from "path";
import { getMongoDb } from "./mongodb";
import {
  addPrescriptionRecord,
  ensurePrescriptionsSeeded,
  listAllPrescriptions,
  listPrescriptionsByBooking,
  PrescriptionRecord,
  toPrescriptionEntry,
  updateLatestPrescriptionStatusForBooking,
} from "./prescriptionsStore";

export type AppointmentStatus =
  | "Pending"
  | "Confirmed"
  | "Checked-In"
  | "Completed"
  | "Cancelled";

export interface MedicineItem {
  name: string;
  doseForm: string;
  quantity: string;
  frequency: string;
  timing: string;
  duration: string;
  price?: number;
}

export interface PrescriptionEntry {
  id: string;
  prescribedAt: string;
  doctorName: string;
  medicines: string;
  items?: MedicineItem[];
  medicineTotal?: number;
  followUpDays?: number;
  pharmacyStatus: "Pending" | "Prepared" | "Dispensed";
  dispensedAt?: string;
}

export interface AppointmentRecord {
  bookingId: string;
  patientId: string;
  patientName: string;
  age?: string;
  gender?: "Male" | "Female" | "Other";
  phone: string;
  email: string;
  mode: "online" | "clinic";
  doctorId: string;
  doctorName: string;
  treatmentId: string;
  treatmentTitle: string;
  fee: number;
  date: string;
  timeSlot: string;
  symptoms: string;
  status: AppointmentStatus;
  doctorNotes: string;
  prescriptions?: PrescriptionEntry[];
  medicineTotal?: number;
  pharmacyStatus?: "Pending" | "Prepared" | "Dispensed";
  paymentStatus: "Unpaid" | "Paid";
  paymentMethod?: "Cash" | "UPI" | "Card";
  tokenNumber?: number;
  followUpDays?: number;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "appointments.json");

function buildSeedAppointments(): AppointmentRecord[] {
  const todayIso = new Date().toISOString().split("T")[0];
  return [
    {
      bookingId: "TC-2026-1042",
      patientId: "PT-2026-1001",
      patientName: "Rajesh Kulkarni",
      age: "52",
      gender: "Male",
      phone: "+91 98230 11223",
      email: "rajesh.k@example.com",
      mode: "clinic",
      doctorId: "dr-meera-nair",
      doctorName: "Dr. Satyendra Singh",
      treatmentId: "ortho-care",
      treatmentTitle: "Ortho & Joint Care",
      fee: 200,
      date: todayIso,
      timeSlot: "10:15 AM",
      symptoms:
        "Right knee stiffness in the morning and mild lower back sciatica pain for 6 months.",
      status: "Checked-In",
      doctorNotes: "Recommended Rhus Tox 200C + constitutional follow-up in 2 weeks.",
      prescriptions: [
        {
          id: "rx-seed-1",
          prescribedAt: new Date(Date.now() - 3200 * 1000 * 4).toISOString(),
          doctorName: "Dr. Satyendra Singh",
          medicines: "Rhus Tox 200C + constitutional follow-up in 2 weeks.",
          followUpDays: 15,
          pharmacyStatus: "Pending",
        },
      ],
      pharmacyStatus: "Pending",
      paymentStatus: "Paid",
      paymentMethod: "UPI",
      tokenNumber: 1,
      followUpDays: 15,
      createdAt: new Date(Date.now() - 3200 * 1000 * 5).toISOString(),
    },
    {
      bookingId: "TC-2026-1043",
      patientId: "PT-2026-1002",
      patientName: "Vikram Singhania",
      age: "36",
      gender: "Male",
      phone: "+91 98111 44556",
      email: "vikram.s@example.com",
      mode: "online",
      doctorId: "dr-rohan-verma",
      doctorName: "Dr. Satyam Vaishya",
      treatmentId: "male-health",
      treatmentTitle: "Male Health & Wellness",
      fee: 200,
      date: todayIso,
      timeSlot: "04:15 PM",
      symptoms: "Low energy, disturbed sleep, and stress-related fatigue.",
      status: "Confirmed",
      doctorNotes: "",
      paymentStatus: "Paid",
      paymentMethod: "UPI",
      createdAt: new Date(Date.now() - 3200 * 1000 * 3).toISOString(),
    },
    {
      bookingId: "TC-2026-1044",
      patientId: "PT-2026-1003",
      patientName: "Priya Malhotra",
      age: "29",
      gender: "Female",
      phone: "+91 99100 77889",
      email: "priya.m@example.com",
      mode: "online",
      doctorId: "dr-ananya-sharma",
      doctorName: "Dr. Deepika Rathore",
      treatmentId: "skin-care",
      treatmentTitle: "Skin & Hair Restoration",
      fee: 200,
      date: todayIso,
      timeSlot: "05:30 PM",
      symptoms: "Dry eczema patches on forearms with itching at night.",
      status: "Pending",
      doctorNotes: "",
      paymentStatus: "Unpaid",
      createdAt: new Date(Date.now() - 3200 * 1000 * 2).toISOString(),
    },
    {
      bookingId: "TC-2026-1045",
      patientId: "PT-2026-1004",
      patientName: "Aman Verma",
      age: "41",
      gender: "Male",
      phone: "+91 97654 33221",
      email: "",
      mode: "clinic",
      doctorId: "dr-rohan-verma",
      doctorName: "Dr. Satyam Vaishya",
      treatmentId: "male-health",
      treatmentTitle: "Male Health & Wellness",
      fee: 200,
      date: todayIso,
      timeSlot: "06:15 PM",
      symptoms: "Frequent night-time urination and male-pattern hair thinning.",
      status: "Confirmed",
      doctorNotes: "",
      paymentStatus: "Unpaid",
      createdAt: new Date(Date.now() - 3200 * 1000 * 1).toISOString(),
    },
    {
      bookingId: "TC-2026-1046",
      patientId: "PT-2026-1005",
      patientName: "Sunita Deshmukh",
      age: "47",
      gender: "Female",
      phone: "+91 98200 66778",
      email: "sunita.d@example.com",
      mode: "clinic",
      doctorId: "dr-meera-nair",
      doctorName: "Dr. Satyendra Singh",
      treatmentId: "ortho-care",
      treatmentTitle: "Ortho & Joint Care",
      fee: 200,
      date: todayIso,
      timeSlot: "11:00 AM",
      symptoms: "Cervical spondylosis with neck stiffness radiating to shoulder.",
      status: "Completed",
      doctorNotes:
        "Prescribed Bryonia 30C & gentle neck mobility guide. Next review in 15 days.",
      prescriptions: [
        {
          id: "rx-seed-2",
          prescribedAt: new Date(Date.now() - 3200 * 1000 * 7).toISOString(),
          doctorName: "Dr. Satyendra Singh",
          medicines:
            "Prescribed Bryonia 30C & gentle neck mobility guide. Next review in 15 days.",
          followUpDays: 15,
          pharmacyStatus: "Pending",
        },
      ],
      pharmacyStatus: "Pending",
      paymentStatus: "Paid",
      paymentMethod: "Cash",
      tokenNumber: 2,
      followUpDays: 15,
      createdAt: new Date(Date.now() - 3200 * 1000 * 8).toISOString(),
    },
  ];
}

function readLocalStore(): AppointmentRecord[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(DATA_FILE)) {
      const seed = buildSeedAppointments();
      fs.writeFileSync(DATA_FILE, JSON.stringify(seed, null, 2), "utf-8");
      return seed;
    }
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AppointmentRecord[]) : [];
  } catch {
    return buildSeedAppointments();
  }
}

function writeLocalStore(records: AppointmentRecord[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), "utf-8");
}

async function getAppointmentsCollection() {
  const db = await getMongoDb();
  if (!db) return null;
  return db.collection<AppointmentRecord>("appointments");
}

async function hydrateAppointmentsWithPrescriptions(
  appointments: AppointmentRecord[]
): Promise<AppointmentRecord[]> {
  let rxRecords = await listAllPrescriptions();

  if (rxRecords.length === 0 && appointments.length > 0) {
    const legacyRecords: PrescriptionRecord[] = [];
    for (const apt of appointments) {
      if (apt.prescriptions && apt.prescriptions.length > 0) {
        for (const rx of apt.prescriptions) {
          legacyRecords.push({
            rxId: rx.id,
            bookingId: apt.bookingId,
            patientId: apt.patientId || "",
            patientName: apt.patientName,
            phone: apt.phone,
            doctorId: apt.doctorId,
            doctorName: rx.doctorName || apt.doctorName,
            treatmentTitle: apt.treatmentTitle,
            mode: apt.mode,
            medicines: rx.medicines,
            items: rx.items ?? [],
            followUpDays: rx.followUpDays ?? apt.followUpDays,
            pharmacyStatus: rx.pharmacyStatus,
            prescribedAt: rx.prescribedAt,
            ...(rx.dispensedAt ? { dispensedAt: rx.dispensedAt } : {}),
          });
        }
      } else if (apt.doctorNotes?.trim()) {
        legacyRecords.push({
          rxId: `rx-legacy-${apt.bookingId}`,
          bookingId: apt.bookingId,
          patientId: apt.patientId || "",
          patientName: apt.patientName,
          phone: apt.phone,
          doctorId: apt.doctorId,
          doctorName: apt.doctorName,
          treatmentTitle: apt.treatmentTitle,
          mode: apt.mode,
          medicines: apt.doctorNotes.trim(),
          items: [],
          followUpDays: apt.followUpDays,
          pharmacyStatus: apt.pharmacyStatus ?? "Pending",
          prescribedAt: apt.createdAt,
        });
      }
    }

    if (legacyRecords.length > 0) {
      await ensurePrescriptionsSeeded(legacyRecords);
      rxRecords = await listAllPrescriptions();
    }
  }

  const byBooking = new Map<string, PrescriptionEntry[]>();
  for (const rec of rxRecords) {
    const list = byBooking.get(rec.bookingId) ?? [];
    list.push(toPrescriptionEntry(rec));
    byBooking.set(rec.bookingId, list);
  }

  return appointments.map((apt) => {
    const rxList = byBooking.get(apt.bookingId);
    if (!rxList || rxList.length === 0) {
      return apt;
    }
    const latest = rxList[rxList.length - 1];
    const totalMedicineBilling = rxList.reduce(
      (sum, rx) => sum + (rx.medicineTotal ?? 0),
      0
    );
    return {
      ...apt,
      prescriptions: rxList,
      pharmacyStatus: latest.pharmacyStatus,
      doctorNotes: latest.medicines || apt.doctorNotes,
      ...(totalMedicineBilling > 0 ? { medicineTotal: totalMedicineBilling } : {}),
      ...(typeof latest.followUpDays === "number"
        ? { followUpDays: latest.followUpDays }
        : {}),
    };
  });
}

export async function listAppointments(): Promise<AppointmentRecord[]> {
  const col = await getAppointmentsCollection();
  if (col) {
    const docs = await col
      .find({}, { projection: { _id: 0 } })
      .sort({ createdAt: -1 })
      .toArray();
    return hydrateAppointmentsWithPrescriptions(docs);
  }
  const local = readLocalStore().sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  return hydrateAppointmentsWithPrescriptions(local);
}

export async function getBookedSlots(
  doctorId: string,
  date: string
): Promise<string[]> {
  const col = await getAppointmentsCollection();
  if (col) {
    const docs = await col
      .find(
        { doctorId, date, status: { $ne: "Cancelled" } },
        { projection: { _id: 0, timeSlot: 1 } }
      )
      .toArray();
    return docs.map((d) => d.timeSlot);
  }
  return readLocalStore()
    .filter(
      (item) =>
        item.doctorId === doctorId &&
        item.date === date &&
        item.status !== "Cancelled"
    )
    .map((item) => item.timeSlot);
}

export async function isSlotBooked(
  doctorId: string,
  date: string,
  timeSlot: string
): Promise<boolean> {
  const col = await getAppointmentsCollection();
  if (col) {
    const existing = await col.findOne({
      doctorId,
      date,
      timeSlot,
      status: { $ne: "Cancelled" },
    });
    return Boolean(existing);
  }
  return readLocalStore().some(
    (item) =>
      item.doctorId === doctorId &&
      item.date === date &&
      item.timeSlot === timeSlot &&
      item.status !== "Cancelled"
  );
}

export async function addAppointment(
  record: Omit<
    AppointmentRecord,
    "bookingId" | "status" | "doctorNotes" | "prescriptions" | "paymentStatus" | "createdAt"
  >
): Promise<AppointmentRecord> {
  const randomCode = Math.floor(1000 + Math.random() * 9000);
  const created: AppointmentRecord = {
    ...record,
    bookingId: `TC-${new Date().getFullYear()}-${randomCode}`,
    status: "Pending",
    doctorNotes: "",
    prescriptions: [],
    paymentStatus: "Unpaid",
    createdAt: new Date().toISOString(),
  };

  const col = await getAppointmentsCollection();
  if (col) {
    await col.insertOne(created);
    return created;
  }

  const store = readLocalStore();
  store.unshift(created);
  writeLocalStore(store);
  return created;
}

function buildUpdatedPrescriptions(
  existing: AppointmentRecord,
  patch: {
    doctorNotes?: string;
    medicineItems?: MedicineItem[];
    followUpDays?: number;
    pharmacyStatus?: "Pending" | "Prepared" | "Dispensed";
    addPrescription?: boolean;
  }
): PrescriptionEntry[] {
  const list: PrescriptionEntry[] = existing.prescriptions
    ? [...existing.prescriptions]
    : existing.doctorNotes
      ? [
        {
          id: `rx-${Date.now()}-0`,
          prescribedAt: existing.createdAt,
          doctorName: existing.doctorName,
          medicines: existing.doctorNotes,
          followUpDays: existing.followUpDays,
          pharmacyStatus: existing.pharmacyStatus ?? "Pending",
        },
      ]
      : [];

  if (patch.addPrescription && patch.doctorNotes?.trim()) {
    list.push({
      id: `rx-${Date.now()}`,
      prescribedAt: new Date().toISOString(),
      doctorName: existing.doctorName,
      medicines: patch.doctorNotes.trim(),
      ...(patch.medicineItems && patch.medicineItems.length > 0
        ? { items: patch.medicineItems }
        : {}),
      followUpDays: patch.followUpDays,
      pharmacyStatus: "Pending",
    });
  } else if (patch.pharmacyStatus && list.length > 0) {
    const lastIdx = list.length - 1;
    list[lastIdx] = {
      ...list[lastIdx],
      pharmacyStatus: patch.pharmacyStatus,
      ...(patch.pharmacyStatus === "Dispensed"
        ? { dispensedAt: new Date().toISOString() }
        : {}),
    };
  }

  return list;
}

export async function updateAppointment(
  bookingId: string,
  patch: Partial<
    Pick<
      AppointmentRecord,
      | "status"
      | "symptoms"
      | "doctorNotes"
      | "pharmacyStatus"
      | "date"
      | "timeSlot"
      | "paymentStatus"
      | "paymentMethod"
      | "followUpDays"
    >
  > & { addPrescription?: boolean; medicineItems?: MedicineItem[] }
): Promise<AppointmentRecord | null> {
  const { addPrescription, medicineItems, ...cleanPatch } = patch;
  const col = await getAppointmentsCollection();
  if (col) {
    const existing = await col.findOne({ bookingId }, { projection: { _id: 0 } });
    if (!existing) return null;

    let tokenNumber = existing.tokenNumber;
    if (cleanPatch.status === "Checked-In" && !tokenNumber) {
      const targetDate = cleanPatch.date ?? existing.date;
      const sameDayDocs = await col
        .find({ date: targetDate }, { projection: { tokenNumber: 1 } })
        .toArray();
      const maxToken = sameDayDocs.reduce(
        (max, d) => Math.max(max, d.tokenNumber ?? 0),
        0
      );
      tokenNumber = maxToken + 1;
    }

    const nextPrescriptions = buildUpdatedPrescriptions(existing, {
      doctorNotes: cleanPatch.doctorNotes,
      medicineItems,
      followUpDays: cleanPatch.followUpDays,
      pharmacyStatus: cleanPatch.pharmacyStatus,
      addPrescription,
    });

    if (addPrescription && cleanPatch.doctorNotes?.trim()) {
      await addPrescriptionRecord({
        bookingId: existing.bookingId,
        patientId: existing.patientId || "",
        patientName: existing.patientName,
        phone: existing.phone,
        doctorId: existing.doctorId,
        doctorName: existing.doctorName,
        treatmentTitle: existing.treatmentTitle,
        mode: existing.mode,
        medicines: cleanPatch.doctorNotes.trim(),
        items: medicineItems ?? [],
        followUpDays: cleanPatch.followUpDays,
      });
    } else if (cleanPatch.pharmacyStatus) {
      await updateLatestPrescriptionStatusForBooking(
        existing.bookingId,
        cleanPatch.pharmacyStatus
      );
    }

    const collectionRx = (await listPrescriptionsByBooking(existing.bookingId)).map(
      toPrescriptionEntry
    );
    const mergedPrescriptions =
      collectionRx.length > 0 ? collectionRx : nextPrescriptions;

    const pharmacyStatus =
      cleanPatch.pharmacyStatus ??
      (addPrescription && cleanPatch.doctorNotes?.trim()
        ? "Pending"
        : cleanPatch.status === "Completed" && !existing.pharmacyStatus
          ? "Pending"
          : existing.pharmacyStatus);

    const updated = await col.findOneAndUpdate(
      { bookingId },
      {
        $set: {
          ...cleanPatch,
          prescriptions: mergedPrescriptions,
          ...(tokenNumber ? { tokenNumber } : {}),
          ...(pharmacyStatus ? { pharmacyStatus } : {}),
        },
      },
      { returnDocument: "after", projection: { _id: 0 } }
    );
    return updated ?? null;
  }

  const store = readLocalStore();
  const idx = store.findIndex((item) => item.bookingId === bookingId);
  if (idx === -1) return null;

  const existing = store[idx];
  let tokenNumber = existing.tokenNumber;
  if (cleanPatch.status === "Checked-In" && !tokenNumber) {
    const maxToken = store
      .filter((item) => item.date === (cleanPatch.date ?? existing.date))
      .reduce((max, item) => Math.max(max, item.tokenNumber ?? 0), 0);
    tokenNumber = maxToken + 1;
  }

  const nextPrescriptions = buildUpdatedPrescriptions(existing, {
    doctorNotes: cleanPatch.doctorNotes,
    medicineItems,
    followUpDays: cleanPatch.followUpDays,
    pharmacyStatus: cleanPatch.pharmacyStatus,
    addPrescription,
  });

  if (addPrescription && cleanPatch.doctorNotes?.trim()) {
    await addPrescriptionRecord({
      bookingId: existing.bookingId,
      patientId: existing.patientId || "",
      patientName: existing.patientName,
      phone: existing.phone,
      doctorId: existing.doctorId,
      doctorName: existing.doctorName,
      treatmentTitle: existing.treatmentTitle,
      mode: existing.mode,
      medicines: cleanPatch.doctorNotes.trim(),
      items: medicineItems ?? [],
      followUpDays: cleanPatch.followUpDays,
    });
  } else if (cleanPatch.pharmacyStatus) {
    await updateLatestPrescriptionStatusForBooking(
      existing.bookingId,
      cleanPatch.pharmacyStatus
    );
  }

  const collectionRx = (await listPrescriptionsByBooking(existing.bookingId)).map(
    toPrescriptionEntry
  );
  const mergedPrescriptions =
    collectionRx.length > 0 ? collectionRx : nextPrescriptions;

  const pharmacyStatus =
    cleanPatch.pharmacyStatus ??
    (addPrescription && cleanPatch.doctorNotes?.trim()
      ? "Pending"
      : cleanPatch.status === "Completed" && !existing.pharmacyStatus
        ? "Pending"
        : existing.pharmacyStatus);

  store[idx] = {
    ...existing,
    ...cleanPatch,
    prescriptions: mergedPrescriptions,
    ...(tokenNumber ? { tokenNumber } : {}),
    ...(pharmacyStatus ? { pharmacyStatus } : {}),
  };
  writeLocalStore(store);
  return store[idx];
}

export async function findAppointmentsByPatient(
  query: string
): Promise<AppointmentRecord[]> {
  const q = query.trim().toLowerCase();
  const digits = query.replace(/\D/g, "").slice(-10);
  if (!q) return [];

  const all = await listAppointments();
  return all.filter((item) => {
    const idMatch = item.patientId?.toLowerCase() === q;
    const bookingMatch = item.bookingId.toLowerCase() === q;
    const emailMatch = item.email?.toLowerCase() === q;
    const phoneDigits = item.phone.replace(/\D/g, "").slice(-10);
    const phoneMatch = digits.length >= 8 && phoneDigits === digits;
    return Boolean(idMatch || bookingMatch || emailMatch || phoneMatch);
  });
}
