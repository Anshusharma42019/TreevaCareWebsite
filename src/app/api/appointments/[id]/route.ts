import { NextRequest, NextResponse } from "next/server";
import {
  AppointmentStatus,
  MedicineItem,
  isSlotBooked,
  listAppointments,
  updateAppointment,
} from "@/lib/appointmentsStore";

const VALID_STATUSES: AppointmentStatus[] = [
  "Pending",
  "Confirmed",
  "Checked-In",
  "Completed",
  "Cancelled",
];

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      status?: AppointmentStatus;
      symptoms?: string;
      doctorNotes?: string;
      medicineItems?: MedicineItem[];
      addPrescription?: boolean;
      pharmacyStatus?: "Pending" | "Prepared" | "Dispensed";
      date?: string;
      timeSlot?: string;
      paymentStatus?: "Unpaid" | "Paid";
      paymentMethod?: "Cash" | "UPI" | "Card";
      followUpDays?: number;
    };

    if (body.status && !VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: "Invalid appointment status." }, { status: 400 });
    }

    if (body.date && body.timeSlot) {
      const allAppointments = await listAppointments();
      const existing = allAppointments.find((a) => a.bookingId === id);
      if (
        existing &&
        (existing.date !== body.date || existing.timeSlot !== body.timeSlot) &&
        (await isSlotBooked(existing.doctorId, body.date, body.timeSlot))
      ) {
        return NextResponse.json(
          { error: `Slot ${body.timeSlot} on ${body.date} is already booked.` },
          { status: 409 }
        );
      }
    }

    const updated = await updateAppointment(id, {
      ...(body.status ? { status: body.status } : {}),
      ...(typeof body.symptoms === "string"
        ? { symptoms: body.symptoms.trim() }
        : {}),
      ...(typeof body.doctorNotes === "string"
        ? { doctorNotes: body.doctorNotes }
        : {}),
      ...(Array.isArray(body.medicineItems)
        ? { medicineItems: body.medicineItems }
        : {}),
      ...(typeof body.addPrescription === "boolean"
        ? { addPrescription: body.addPrescription }
        : {}),
      ...(body.pharmacyStatus ? { pharmacyStatus: body.pharmacyStatus } : {}),
      ...(body.date ? { date: body.date } : {}),
      ...(body.timeSlot ? { timeSlot: body.timeSlot } : {}),
      ...(body.paymentStatus ? { paymentStatus: body.paymentStatus } : {}),
      ...(body.paymentMethod ? { paymentMethod: body.paymentMethod } : {}),
      ...(typeof body.followUpDays === "number"
        ? { followUpDays: body.followUpDays }
        : {}),
    });

    if (!updated) {
      return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, appointment: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update appointment." },
      { status: 200 }
    );
  }
}
