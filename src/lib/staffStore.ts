import fs from "fs";
import path from "path";
import { getMongoDb } from "./mongodb";

export type StaffRole = "admin" | "manager" | "doctor" | "frontdesk" | "pharmacy";

export interface StaffUser {
  id: string;
  name: string;
  email: string;
  password: string;
  role: StaffRole;
  doctorId?: string;
  qualification?: string;
  specialty?: string;
  fee?: number;
  active: boolean;
  createdAt: string;
}

export type PublicStaffUser = Omit<StaffUser, "password">;

const DATA_DIR = path.join(process.cwd(), "data");
const STAFF_FILE = path.join(DATA_DIR, "staff.json");

function buildSeedStaff(): StaffUser[] {
  const now = new Date().toISOString();
  return [
    {
      id: "staff-admin-1",
      name: "Clinic Administrator",
      email: "admin@treevacare.com",
      password: "admin123",
      role: "admin",
      active: true,
      createdAt: now,
    },
    {
      id: "staff-doc-ananya",
      name: "Dr. Deepika Rathore",
      email: "ananya@treevacare.com",
      password: "doctor123",
      role: "doctor",
      doctorId: "dr-ananya-sharma",
      qualification: "BHMS, MD (Hom.)",
      specialty: "Skin & Dermatology Specialist",
      fee: 200,
      active: true,
      createdAt: now,
    },
    {
      id: "staff-doc-rohan",
      name: "Dr. Satyam Vaishya",
      email: "rohan@treevacare.com",
      password: "doctor123",
      role: "doctor",
      doctorId: "dr-rohan-verma",
      qualification: "BHMS, PG Dip.",
      specialty: "Male Health & Wellness Specialist",
      fee: 200,
      active: true,
      createdAt: now,
    },
    {
      id: "staff-doc-meera",
      name: "Dr. Satyendra Singh",
      email: "meera@treevacare.com",
      password: "doctor123",
      role: "doctor",
      doctorId: "dr-meera-nair",
      qualification: "BHMS, MD (Repertory)",
      specialty: "Ortho & Joint Care Specialist",
      fee: 200,
      active: true,
      createdAt: now,
    },
    {
      id: "staff-front-1",
      name: "Frontdesk Reception",
      email: "frontdesk@treevacare.com",
      password: "front123",
      role: "frontdesk",
      active: true,
      createdAt: now,
    },
    {
      id: "staff-pharma-1",
      name: "Clinic Pharmacy",
      email: "pharmacy@treevacare.com",
      password: "pharma123",
      role: "pharmacy",
      active: true,
      createdAt: now,
    },
    {
      id: "staff-manager-1",
      name: "Clinic Manager",
      email: "manager@treevacare.com",
      password: "manager123",
      role: "manager",
      active: true,
      createdAt: now,
    },
  ];
}

function readLocalStaffStore(): StaffUser[] {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(STAFF_FILE)) {
      const seed = buildSeedStaff();
      fs.writeFileSync(STAFF_FILE, JSON.stringify(seed, null, 2), "utf-8");
      return seed;
    }
    const raw = fs.readFileSync(STAFF_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StaffUser[]) : [];
  } catch {
    return buildSeedStaff();
  }
}

function writeLocalStaffStore(users: StaffUser[]): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(STAFF_FILE, JSON.stringify(users, null, 2), "utf-8");
}

async function getStaffCollection() {
  const db = await getMongoDb();
  if (!db) return null;
  return db.collection<StaffUser>("staff");
}

export function sanitizeStaff(user: StaffUser): PublicStaffUser {
  const { password: _password, ...rest } = user;
  void _password;
  return rest;
}

export async function listStaff(): Promise<PublicStaffUser[]> {
  const col = await getStaffCollection();
  if (col) {
    const docs = await col.find({}, { projection: { _id: 0 } }).toArray();
    return docs.map(sanitizeStaff);
  }
  return readLocalStaffStore().map(sanitizeStaff);
}

export async function authenticateStaff(
  email: string,
  password: string,
  expectedRole?: StaffRole
): Promise<{ user?: PublicStaffUser; error?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const col = await getStaffCollection();
  const found = col
    ? await col.findOne({ email: normalizedEmail }, { projection: { _id: 0 } })
    : readLocalStaffStore().find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );

  if (!found || found.password !== password) {
    return { error: "Invalid email or password." };
  }
  if (!found.active) {
    return { error: "This staff account is currently disabled by Admin." };
  }
  if (expectedRole && found.role !== expectedRole) {
    return {
      error: `This account is registered as ${found.role.toUpperCase()}, not ${expectedRole.toUpperCase()}.`,
    };
  }

  return { user: sanitizeStaff(found) };
}

export interface RegisterStaffInput {
  id?: string;
  name: string;
  email: string;
  password: string;
  role: StaffRole;
  doctorId?: string;
  qualification?: string;
  specialty?: string;
  fee?: number;
  active?: boolean;
}

export async function registerStaff(
  input: RegisterStaffInput
): Promise<{ user?: PublicStaffUser; error?: string }> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const slug = input.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const newUser: StaffUser = {
    id: input.id?.trim() || `staff-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: input.name.trim(),
    email: normalizedEmail,
    password: input.password,
    role: input.role,
    ...(input.role === "doctor"
      ? {
        doctorId: input.doctorId?.trim() || `dr-${slug || Date.now()}`,
        qualification: input.qualification?.trim() || "BHMS",
        specialty: input.specialty?.trim() || "Homeopathy Consultant",
        fee: typeof input.fee === "number" && input.fee > 0 ? input.fee : 200,
      }
      : {}),
    active: typeof input.active === "boolean" ? input.active : true,
    createdAt: new Date().toISOString(),
  };

  const col = await getStaffCollection();
  if (col) {
    const existing = await col.findOne({ email: normalizedEmail });
    if (existing) {
      return { error: "A staff account with this email already exists." };
    }
    await col.insertOne(newUser);
    return { user: sanitizeStaff(newUser) };
  }

  const store = readLocalStaffStore();
  if (store.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return { error: "A staff account with this email already exists." };
  }
  store.push(newUser);
  writeLocalStaffStore(store);
  return { user: sanitizeStaff(newUser) };
}

export async function bulkRegisterStaff(items: RegisterStaffInput[]): Promise<{
  inserted: PublicStaffUser[];
  skipped: { email: string; reason: string }[];
}> {
  const inserted: PublicStaffUser[] = [];
  const skipped: { email: string; reason: string }[] = [];

  for (const item of items) {
    const res = await registerStaff(item);
    if (res.user) {
      inserted.push(res.user);
    } else {
      skipped.push({
        email: item.email,
        reason: res.error || "Could not insert staff record.",
      });
    }
  }

  return { inserted, skipped };
}

export async function toggleStaffActive(
  id: string,
  active: boolean
): Promise<PublicStaffUser | null> {
  const col = await getStaffCollection();
  if (col) {
    const updated = await col.findOneAndUpdate(
      { id },
      { $set: { active } },
      { returnDocument: "after", projection: { _id: 0 } }
    );
    return updated ? sanitizeStaff(updated) : null;
  }

  const store = readLocalStaffStore();
  const idx = store.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  store[idx] = { ...store[idx], active };
  writeLocalStaffStore(store);
  return sanitizeStaff(store[idx]);
}

export async function updateStaffDetails(
  id: string,
  patch: Partial<
    Pick<StaffUser, "active" | "fee" | "qualification" | "specialty" | "name">
  >
): Promise<PublicStaffUser | null> {
  const col = await getStaffCollection();
  if (col) {
    const updated = await col.findOneAndUpdate(
      { id },
      { $set: patch },
      { returnDocument: "after", projection: { _id: 0 } }
    );
    return updated ? sanitizeStaff(updated) : null;
  }

  const store = readLocalStaffStore();
  const idx = store.findIndex((u) => u.id === id);
  if (idx === -1) return null;
  store[idx] = { ...store[idx], ...patch };
  writeLocalStaffStore(store);
  return sanitizeStaff(store[idx]);
}
