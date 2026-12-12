import { NextRequest, NextResponse } from "next/server";
import { listAppointments } from "@/lib/appointmentsStore";

function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "").slice(-10);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email")?.trim().toLowerCase() || "";
  const phone = searchParams.get("phone")?.trim() || "";
  const patientId = searchParams.get("patientId")?.trim().toLowerCase() || "";
  const phoneDigits = normalizePhone(phone);

  if (!email && !patientId && phoneDigits.length < 8) {
    return NextResponse.json({ appointments: [] });
  }

  const allAppointments = await listAppointments();
  const matched = allAppointments.filter((apt) => {
    const idMatch = patientId && apt.patientId?.toLowerCase() === patientId;
    const emailMatch = email && apt.email?.toLowerCase() === email;
    const phoneMatch =
      phoneDigits.length >= 8 && normalizePhone(apt.phone) === phoneDigits;
    return Boolean(idMatch || emailMatch || phoneMatch);
  });

  return NextResponse.json({ appointments: matched });
}
