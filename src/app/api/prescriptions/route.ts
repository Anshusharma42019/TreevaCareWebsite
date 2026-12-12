import { NextRequest, NextResponse } from "next/server";
import {
  addPrescriptionRecord,
  findPrescriptionsByPatient,
  listAllPrescriptions,
  listPrescriptionsByBooking,
  updatePrescriptionPricing,
  updatePrescriptionStatusById,
} from "@/lib/prescriptionsStore";
import type { MedicineItem } from "@/lib/appointmentsStore";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const bookingId = searchParams.get("bookingId")?.trim();
  const q = searchParams.get("q")?.trim();

  if (bookingId) {
    const prescriptions = await listPrescriptionsByBooking(bookingId);
    return NextResponse.json({ prescriptions });
  }

  if (q) {
    const prescriptions = await findPrescriptionsByPatient(q);
    return NextResponse.json({ prescriptions });
  }

  const prescriptions = await listAllPrescriptions();
  return NextResponse.json({ prescriptions });
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      bookingId?: string;
      patientId?: string;
      patientName?: string;
      phone?: string;
      doctorId?: string;
      doctorName?: string;
      treatmentTitle?: string;
      mode?: "online" | "clinic";
      medicines?: string;
      items?: MedicineItem[];
      followUpDays?: number;
    };

    if (!body.bookingId || !body.patientName || !body.medicines?.trim()) {
      return NextResponse.json(
        { error: "bookingId, patientName, and medicines are required." },
        { status: 400 }
      );
    }

    const prescription = await addPrescriptionRecord({
      bookingId: body.bookingId,
      patientId: body.patientId || "",
      patientName: body.patientName,
      phone: body.phone || "",
      doctorId: body.doctorId || "",
      doctorName: body.doctorName || "",
      treatmentTitle: body.treatmentTitle || "",
      mode: body.mode === "online" ? "online" : "clinic",
      medicines: body.medicines.trim(),
      items: Array.isArray(body.items) ? body.items : [],
      ...(typeof body.followUpDays === "number"
        ? { followUpDays: body.followUpDays }
        : {}),
    });

    return NextResponse.json({ success: true, prescription }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save prescription." },
      { status: 200 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      rxId?: string;
      pharmacyStatus?: "Pending" | "Prepared" | "Dispensed";
      items?: MedicineItem[];
      medicineTotal?: number;
    };

    if (!body.rxId) {
      return NextResponse.json(
        { error: "rxId is required." },
        { status: 400 }
      );
    }

    let updated = null;

    if (
      Array.isArray(body.items) ||
      typeof body.medicineTotal === "number"
    ) {
      const cleanItems = Array.isArray(body.items) ? body.items : [];
      const computedTotal =
        typeof body.medicineTotal === "number"
          ? body.medicineTotal
          : cleanItems.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
      updated = await updatePrescriptionPricing(
        body.rxId,
        cleanItems,
        computedTotal
      );
    }

    if (body.pharmacyStatus) {
      updated = await updatePrescriptionStatusById(
        body.rxId,
        body.pharmacyStatus
      );
    }

    if (!updated) {
      return NextResponse.json(
        { error: "Prescription not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, prescription: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update prescription." },
      { status: 200 }
    );
  }
}
