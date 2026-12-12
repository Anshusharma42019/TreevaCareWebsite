import { NextRequest, NextResponse } from "next/server";
import { findAppointmentsByPatient } from "@/lib/appointmentsStore";
import { findPatientByQuery } from "@/lib/patientsStore";
import { findPrescriptionsByPatient } from "@/lib/prescriptionsStore";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get("q")?.trim() || "";

  if (!query) {
    return NextResponse.json(
      { error: "Please enter a Patient ID or Phone number." },
      { status: 400 }
    );
  }

  const [patient, appointments, prescriptions] = await Promise.all([
    findPatientByQuery(query),
    findAppointmentsByPatient(query),
    findPrescriptionsByPatient(query),
  ]);

  const resolvedPatientId =
    patient?.patientId || appointments[0]?.patientId || null;

  return NextResponse.json({
    patient,
    patientId: resolvedPatientId,
    appointments,
    prescriptions,
  });
}
