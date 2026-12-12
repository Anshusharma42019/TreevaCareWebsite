import fs from "fs";
import path from "path";
import { getMongoDb } from "./mongodb";

export interface ClinicSettings {
  id: string;
  clinicName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  regNo: string;
  timings: string;
  rxValidityDays: number;
}

export const DEFAULT_CLINIC_SETTINGS: ClinicSettings = {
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

const DATA_DIR = path.join(process.cwd(), "data");
const SETTINGS_FILE = path.join(DATA_DIR, "settings.json");

function readLocalSettings(): ClinicSettings {
  try {
    if (!fs.existsSync(SETTINGS_FILE)) {
      return DEFAULT_CLINIC_SETTINGS;
    }
    const raw = fs.readFileSync(SETTINGS_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<ClinicSettings>;
    return { ...DEFAULT_CLINIC_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_CLINIC_SETTINGS;
  }
}

function writeLocalSettings(settings: ClinicSettings): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), "utf-8");
}

export async function getClinicSettings(): Promise<ClinicSettings> {
  const db = await getMongoDb();
  if (db) {
    const col = db.collection<ClinicSettings>("settings");
    const found = await col.findOne(
      { id: "clinic-default" },
      { projection: { _id: 0 } }
    );
    if (found) return { ...DEFAULT_CLINIC_SETTINGS, ...found };
    return DEFAULT_CLINIC_SETTINGS;
  }
  return readLocalSettings();
}

export async function updateClinicSettings(
  patch: Partial<Omit<ClinicSettings, "id">>
): Promise<ClinicSettings> {
  const current = await getClinicSettings();
  const next: ClinicSettings = {
    ...current,
    ...patch,
    id: "clinic-default",
    rxValidityDays:
      typeof patch.rxValidityDays === "number" && patch.rxValidityDays > 0
        ? patch.rxValidityDays
        : current.rxValidityDays,
  };

  const db = await getMongoDb();
  if (db) {
    const col = db.collection<ClinicSettings>("settings");
    await col.updateOne(
      { id: "clinic-default" },
      { $set: next },
      { upsert: true }
    );
    return next;
  }

  writeLocalSettings(next);
  return next;
}
