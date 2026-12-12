import { NextResponse } from "next/server";
import { listPatients } from "@/lib/patientsStore";

export async function GET() {
  return NextResponse.json({ patients: await listPatients() });
}
