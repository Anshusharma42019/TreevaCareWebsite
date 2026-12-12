import { NextRequest, NextResponse } from "next/server";
import { DOCTORS } from "@/data/clinic";
import { ensurePatientId } from "@/lib/patientsStore";
import { listStaff } from "@/lib/staffStore";
import {
  addAppointment,
  getBookedSlots,
  isSlotBooked,
  listAppointments,
} from "@/lib/appointmentsStore";

export interface AppointmentRequest {
  patientName: string;
  age?: string;
  gender?: "Male" | "Female" | "Other";
  phone: string;
  email?: string;
  mode: "online" | "clinic";
  doctorId: string;
  doctorName: string;
  treatmentId: string;
  treatmentTitle: string;
  date: string;
  timeSlot: string;
  symptoms?: string;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const doctorId = searchParams.get("doctorId");
  const date = searchParams.get("date");

  if (doctorId && date) {
    return NextResponse.json({
      bookedSlots: await getBookedSlots(doctorId, date),
    });
  }

  return NextResponse.json({ appointments: await listAppointments() });
}

const inFlightSlots = new Set<string>();

export async function POST(request: NextRequest) {
  let slotKey = "";
  try {
    const body = (await request.json()) as Partial<AppointmentRequest>;

    if (
      !body.patientName?.trim() ||
      !body.phone?.trim() ||
      !body.doctorId ||
      !body.date ||
      !body.timeSlot
    ) {
      return NextResponse.json(
        { error: "Please fill in all required appointment fields." },
        { status: 400 }
      );
    }

    slotKey = `${body.doctorId}|${body.date}|${body.timeSlot}`;
    if (inFlightSlots.has(slotKey)) {
      return NextResponse.json(
        {
          error: `The ${body.timeSlot} slot on ${body.date} is already being booked. Please choose another time slot.`,
        },
        { status: 409 }
      );
    }
    inFlightSlots.add(slotKey);

    if (await isSlotBooked(body.doctorId, body.date, body.timeSlot)) {
      return NextResponse.json(
        {
          error: `The ${body.timeSlot} slot on ${body.date} is already booked. Please choose another time slot.`,
        },
        { status: 409 }
      );
    }

    const matchedDoc = DOCTORS.find((d) => d.id === body.doctorId);
    const allStaff = await listStaff();
    const matchedStaff = allStaff.find(
      (s) => s.role === "doctor" && (s.doctorId === body.doctorId || s.id === body.doctorId)
    );
    const patientId = await ensurePatientId({
      name: body.patientName.trim(),
      phone: body.phone.trim(),
      email: body.email?.trim() || "",
      age: body.age?.trim() || "",
      gender: body.gender || "Male",
    });

    const appointment = await addAppointment({
      patientId,
      patientName: body.patientName.trim(),
      age: body.age?.trim() || "",
      gender: body.gender || "Male",
      phone: body.phone.trim(),
      email: body.email?.trim() || "",
      mode: body.mode === "clinic" ? "clinic" : "online",
      doctorId: body.doctorId,
      doctorName:
        body.doctorName || matchedStaff?.name || matchedDoc?.name || "TreevaCare Specialist",
      treatmentId: body.treatmentId || "ortho-care",
      treatmentTitle: body.treatmentTitle || "Homeopathy Consultation",
      fee: matchedStaff?.fee ?? matchedDoc?.fee ?? 200,
      date: body.date,
      timeSlot: body.timeSlot,
      symptoms: body.symptoms?.trim() || "",
    });

    return NextResponse.json(
      {
        success: true,
        bookingId: appointment.bookingId,
        appointment,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to process appointment request. Please try again." },
      { status: 200 }
    );
  } finally {
    if (slotKey) {
      inFlightSlots.delete(slotKey);
    }
  }
}
