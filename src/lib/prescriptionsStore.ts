import fs from "fs";
import path from "path";
import { getMongoDb } from "./mongodb";
import type { MedicineItem, PrescriptionEntry } from "./appointmentsStore";

export interface PrescriptionRecord {
  rxId: string;
  bookingId: string;
  patientId: string;
  patientName: string;
  phone: string;
  doctorId: string;
  doctorName: string;
  treatmentTitle: string;
  mode: "online" | "clinic";
  medicines: string;
  items: MedicineItem[];
  medicineTotal?: number;
  followUpDays?: number;
  pharmacyStatus: "Pending" | "Prepared" | "Dispensed";
  prescribedAt: string;
  dispensedAt?: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "prescriptions.json");

function readLocalStore(): PrescriptionRecord[] {
  try {
    if (!fs.existsSync(DATA_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(DATA_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PrescriptionRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalStore(records: PrescriptionRecord[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), "utf-8");
}

async function getPrescriptionsCollection() {
  const db = await getMongoDb();
  if (!db) return null;
  const col = db.collection<PrescriptionRecord>("prescriptions");
  await col.createIndex({ bookingId: 1, prescribedAt: 1 }).catch(() => {});
  await col.createIndex({ patientId: 1, prescribedAt: -1 }).catch(() => {});
  return col;
}

export function toPrescriptionEntry(rec: PrescriptionRecord): PrescriptionEntry {
  return {
    id: rec.rxId,
    prescribedAt: rec.prescribedAt,
    doctorName: rec.doctorName,
    medicines: rec.medicines,
    ...(rec.items && rec.items.length > 0 ? { items: rec.items } : {}),
    ...(typeof rec.medicineTotal === "number"
      ? { medicineTotal: rec.medicineTotal }
      : {}),
    ...(typeof rec.followUpDays === "number"
      ? { followUpDays: rec.followUpDays }
      : {}),
    pharmacyStatus: rec.pharmacyStatus,
    ...(rec.dispensedAt ? { dispensedAt: rec.dispensedAt } : {}),
  };
}

export async function listAllPrescriptions(): Promise<PrescriptionRecord[]> {
  const col = await getPrescriptionsCollection();
  if (col) {
    return col
      .find({}, { projection: { _id: 0 } })
      .sort({ prescribedAt: 1 })
      .toArray();
  }
  return readLocalStore().sort((a, b) =>
    a.prescribedAt.localeCompare(b.prescribedAt)
  );
}

export async function listPrescriptionsByBooking(
  bookingId: string
): Promise<PrescriptionRecord[]> {
  const col = await getPrescriptionsCollection();
  if (col) {
    return col
      .find({ bookingId }, { projection: { _id: 0 } })
      .sort({ prescribedAt: 1 })
      .toArray();
  }
  return readLocalStore()
    .filter((item) => item.bookingId === bookingId)
    .sort((a, b) => a.prescribedAt.localeCompare(b.prescribedAt));
}

export async function findPrescriptionsByPatient(
  query: string
): Promise<PrescriptionRecord[]> {
  const q = query.trim().toLowerCase();
  const digits = query.replace(/\D/g, "").slice(-10);
  if (!q) return [];

  const all = await listAllPrescriptions();
  return all.filter((item) => {
    const idMatch = item.patientId?.toLowerCase() === q;
    const bookingMatch = item.bookingId.toLowerCase() === q;
    const phoneDigits = item.phone.replace(/\D/g, "").slice(-10);
    const phoneMatch = digits.length >= 8 && phoneDigits === digits;
    return Boolean(idMatch || bookingMatch || phoneMatch);
  });
}

export async function addPrescriptionRecord(
  input: Omit<PrescriptionRecord, "rxId" | "prescribedAt" | "pharmacyStatus"> & {
    rxId?: string;
    prescribedAt?: string;
    pharmacyStatus?: "Pending" | "Prepared" | "Dispensed";
  }
): Promise<PrescriptionRecord> {
  const randomCode = Math.floor(1000 + Math.random() * 9000);
  const created: PrescriptionRecord = {
    ...input,
    rxId:
      input.rxId ||
      `RX-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}${randomCode}`,
    prescribedAt: input.prescribedAt || new Date().toISOString(),
    pharmacyStatus: input.pharmacyStatus ?? "Pending",
    items: Array.isArray(input.items) ? input.items : [],
  };

  const col = await getPrescriptionsCollection();
  if (col) {
    await col.insertOne(created);
    return created;
  }

  const store = readLocalStore();
  store.push(created);
  writeLocalStore(store);
  return created;
}

export async function updatePrescriptionStatusById(
  rxId: string,
  pharmacyStatus: "Pending" | "Prepared" | "Dispensed"
): Promise<PrescriptionRecord | null> {
  const dispensedAt =
    pharmacyStatus === "Dispensed" ? new Date().toISOString() : undefined;

  const col = await getPrescriptionsCollection();
  if (col) {
    const updated = await col.findOneAndUpdate(
      { rxId },
      {
        $set: {
          pharmacyStatus,
          ...(dispensedAt ? { dispensedAt } : {}),
        },
      },
      { returnDocument: "after", projection: { _id: 0 } }
    );
    return updated ?? null;
  }

  const store = readLocalStore();
  const idx = store.findIndex((item) => item.rxId === rxId);
  if (idx === -1) return null;
  store[idx] = {
    ...store[idx],
    pharmacyStatus,
    ...(dispensedAt ? { dispensedAt } : {}),
  };
  writeLocalStore(store);
  return store[idx];
}

export async function updatePrescriptionPricing(
  rxId: string,
  items: MedicineItem[],
  medicineTotal: number
): Promise<PrescriptionRecord | null> {
  const col = await getPrescriptionsCollection();
  if (col) {
    const updated = await col.findOneAndUpdate(
      { rxId },
      {
        $set: {
          items,
          medicineTotal,
        },
      },
      { returnDocument: "after", projection: { _id: 0 } }
    );
    return updated ?? null;
  }

  const store = readLocalStore();
  const idx = store.findIndex((item) => item.rxId === rxId);
  if (idx === -1) return null;
  store[idx] = {
    ...store[idx],
    items,
    medicineTotal,
  };
  writeLocalStore(store);
  return store[idx];
}

export async function updateLatestPrescriptionStatusForBooking(
  bookingId: string,
  pharmacyStatus: "Pending" | "Prepared" | "Dispensed"
): Promise<PrescriptionRecord | null> {
  const existing = await listPrescriptionsByBooking(bookingId);
  if (existing.length === 0) return null;
  const latest = existing[existing.length - 1];
  return updatePrescriptionStatusById(latest.rxId, pharmacyStatus);
}

export async function ensurePrescriptionsSeeded(
  records: PrescriptionRecord[]
): Promise<void> {
  if (records.length === 0) return;
  const col = await getPrescriptionsCollection();
  if (col) {
    const count = await col.estimatedDocumentCount();
    if (count === 0) {
      await col.insertMany(records);
    }
    return;
  }

  const local = readLocalStore();
  if (local.length === 0) {
    writeLocalStore(records);
  }
}
