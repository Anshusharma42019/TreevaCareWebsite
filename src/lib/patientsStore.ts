import fs from "fs";
import path from "path";
import { getMongoDb } from "./mongodb";

export interface PatientUser {
  id: string;
  patientId: string;
  name: string;
  phone: string;
  email: string;
  age?: string;
  gender?: "Male" | "Female" | "Other";
  password: string;
  createdAt: string;
}

export type PublicPatientUser = Omit<PatientUser, "password">;

const DATA_DIR = path.join(process.cwd(), "data");
const PATIENTS_FILE = path.join(DATA_DIR, "patients.json");

function buildSeedPatients(): PatientUser[] {
  return [
    {
      id: "patient-priya-1",
      patientId: "PT-2026-1003",
      name: "Priya Malhotra",
      phone: "+91 99100 77889",
      email: "priya.m@example.com",
      age: "29",
      gender: "Female",
      password: "patient123",
      createdAt: new Date().toISOString(),
    },
  ];
}

function readLocalPatientsStore(): PatientUser[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(PATIENTS_FILE)) {
      const seed = buildSeedPatients();
      fs.writeFileSync(PATIENTS_FILE, JSON.stringify(seed, null, 2), "utf-8");
      return seed;
    }
    const raw = fs.readFileSync(PATIENTS_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PatientUser[]) : [];
  } catch {
    return buildSeedPatients();
  }
}

function writeLocalPatientsStore(users: PatientUser[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(PATIENTS_FILE, JSON.stringify(users, null, 2), "utf-8");
}

async function getPatientsCollection() {
  const db = await getMongoDb();
  if (!db) return null;
  return db.collection<PatientUser>("patients");
}

function sanitizePatient(user: PatientUser): PublicPatientUser {
  const { password: _password, ...rest } = user;
  void _password;
  return rest;
}

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

export async function authenticatePatient(
  identifier: string,
  password: string
): Promise<{ user?: PublicPatientUser; error?: string }> {
  const trimmed = identifier.trim().toLowerCase();
  const phoneDigits = normalizePhone(identifier);

  const col = await getPatientsCollection();
  const allUsers = col
    ? await col.find({}, { projection: { _id: 0 } }).toArray()
    : readLocalPatientsStore();

  const found = allUsers.find((u) => {
    const emailMatch = u.email.toLowerCase() === trimmed;
    const phoneMatch =
      phoneDigits.length >= 8 && normalizePhone(u.phone) === phoneDigits;
    return emailMatch || phoneMatch;
  });

  if (!found || found.password !== password) {
    return { error: "Invalid email/phone or password." };
  }

  return { user: sanitizePatient(found) };
}

export async function registerPatient(input: {
  name: string;
  phone: string;
  email: string;
  age?: string;
  gender?: "Male" | "Female" | "Other";
  password: string;
}): Promise<{ user?: PublicPatientUser; error?: string }> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const phoneDigits = normalizePhone(input.phone);

  const col = await getPatientsCollection();
  const store = col
    ? await col.find({}, { projection: { _id: 0 } }).toArray()
    : readLocalPatientsStore();

  const exists = store.some(
    (u) =>
      u.email.toLowerCase() === normalizedEmail ||
      (phoneDigits.length >= 8 && normalizePhone(u.phone) === phoneDigits)
  );

  if (exists) {
    return {
      error: "An account with this email or phone number already exists. Please sign in.",
    };
  }

  const newCode = Math.floor(1000 + Math.random() * 9000);
  const newUser: PatientUser = {
    id: `patient-${Date.now()}`,
    patientId: `PT-${new Date().getFullYear()}-${newCode}`,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: normalizedEmail,
    age: input.age?.trim() || "",
    gender: input.gender || "Male",
    password: input.password,
    createdAt: new Date().toISOString(),
  };

  if (col) {
    await col.insertOne(newUser);
    return { user: sanitizePatient(newUser) };
  }

  store.push(newUser);
  writeLocalPatientsStore(store);
  return { user: sanitizePatient(newUser) };
}

export async function ensurePatientId(input: {
  name: string;
  phone: string;
  email?: string;
  age?: string;
  gender?: "Male" | "Female" | "Other";
}): Promise<string> {
  const normalizedEmail = (input.email || "").trim().toLowerCase();
  const phoneDigits = normalizePhone(input.phone);

  const col = await getPatientsCollection();
  const store = col
    ? await col.find({}, { projection: { _id: 0 } }).toArray()
    : readLocalPatientsStore();

  const existing = store.find(
    (u) =>
      (normalizedEmail && u.email.toLowerCase() === normalizedEmail) ||
      (phoneDigits.length >= 8 && normalizePhone(u.phone) === phoneDigits)
  );

  if (existing) {
    if (existing.patientId) return existing.patientId;
    const generatedId = `PT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    if (col) {
      await col.updateOne({ id: existing.id }, { $set: { patientId: generatedId } });
    } else {
      const idx = store.findIndex((u) => u.id === existing.id);
      if (idx !== -1) {
        store[idx] = { ...store[idx], patientId: generatedId };
        writeLocalPatientsStore(store);
      }
    }
    return generatedId;
  }

  const newPatientId = `PT-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  const newUser: PatientUser = {
    id: `patient-${Date.now()}`,
    patientId: newPatientId,
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: normalizedEmail,
    age: input.age?.trim() || "",
    gender: input.gender || "Male",
    password: "",
    createdAt: new Date().toISOString(),
  };

  if (col) {
    await col.insertOne(newUser);
  } else {
    store.push(newUser);
    writeLocalPatientsStore(store);
  }
  return newPatientId;
}

export async function findPatientByQuery(
  query: string
): Promise<PublicPatientUser | null> {
  const q = query.trim().toLowerCase();
  const digits = normalizePhone(query);
  if (!q) return null;

  const col = await getPatientsCollection();
  const store = col
    ? await col.find({}, { projection: { _id: 0 } }).toArray()
    : readLocalPatientsStore();

  const found = store.find(
    (u) =>
      (u.patientId && u.patientId.toLowerCase() === q) ||
      (u.email && u.email.toLowerCase() === q) ||
      (digits.length >= 8 && normalizePhone(u.phone) === digits)
  );

  return found ? sanitizePatient(found) : null;
}

export async function listPatients(): Promise<PublicPatientUser[]> {
  const col = await getPatientsCollection();
  const store = col
    ? await col.find({}, { projection: { _id: 0 } }).sort({ createdAt: -1 }).toArray()
    : readLocalPatientsStore().sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
  return store.map(sanitizePatient);
}
