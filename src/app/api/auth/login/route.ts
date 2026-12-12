import { NextRequest, NextResponse } from "next/server";
import { authenticatePatient } from "@/lib/patientsStore";
import { authenticateStaff } from "@/lib/staffStore";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      identifier?: string;
      password?: string;
    };

    if (!body.identifier?.trim() || !body.password) {
      return NextResponse.json(
        { error: "Email or phone and password are required." },
        { status: 400 }
      );
    }

    // Check staff accounts first (Admin, Doctor, Frontdesk)
    const staffResult = await authenticateStaff(body.identifier, body.password);
    if (staffResult.user) {
      return NextResponse.json({
        success: true,
        accountType: "staff",
        user: staffResult.user,
      });
    }
    if (staffResult.error && staffResult.error.includes("disabled")) {
      return NextResponse.json({ error: staffResult.error }, { status: 401 });
    }

    // Otherwise check patient accounts (Email or Phone)
    const patientResult = await authenticatePatient(body.identifier, body.password);
    if (patientResult.user) {
      return NextResponse.json({
        success: true,
        accountType: "patient",
        user: patientResult.user,
      });
    }

    return NextResponse.json(
      { error: "Invalid email/phone or password." },
      { status: 401 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in. Please try again." },
      { status: 200 }
    );
  }
}
