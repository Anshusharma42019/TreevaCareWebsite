import { NextRequest, NextResponse } from "next/server";
import { getClinicSettings, updateClinicSettings } from "@/lib/settingsStore";

export async function GET() {
  return NextResponse.json({ settings: await getClinicSettings() });
}

export async function PATCH(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      clinicName?: string;
      tagline?: string;
      address?: string;
      phone?: string;
      email?: string;
      regNo?: string;
      timings?: string;
      rxValidityDays?: number;
    };

    const settings = await updateClinicSettings({
      ...(typeof body.clinicName === "string" && body.clinicName.trim()
        ? { clinicName: body.clinicName.trim() }
        : {}),
      ...(typeof body.tagline === "string" && body.tagline.trim()
        ? { tagline: body.tagline.trim() }
        : {}),
      ...(typeof body.address === "string" && body.address.trim()
        ? { address: body.address.trim() }
        : {}),
      ...(typeof body.phone === "string" && body.phone.trim()
        ? { phone: body.phone.trim() }
        : {}),
      ...(typeof body.email === "string" && body.email.trim()
        ? { email: body.email.trim() }
        : {}),
      ...(typeof body.regNo === "string" && body.regNo.trim()
        ? { regNo: body.regNo.trim() }
        : {}),
      ...(typeof body.timings === "string" && body.timings.trim()
        ? { timings: body.timings.trim() }
        : {}),
      ...(typeof body.rxValidityDays === "number" && body.rxValidityDays > 0
        ? { rxValidityDays: body.rxValidityDays }
        : {}),
    });

    return NextResponse.json({ success: true, settings });
  } catch {
    return NextResponse.json(
      { error: "Failed to save clinic settings." },
      { status: 200 }
    );
  }
}
