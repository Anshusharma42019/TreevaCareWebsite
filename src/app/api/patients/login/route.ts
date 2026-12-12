import { NextRequest, NextResponse } from "next/server";
import { authenticatePatient } from "@/lib/patientsStore";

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

    const result = await authenticatePatient(body.identifier, body.password);
    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error || "Invalid credentials." },
        { status: 401 }
      );
    }

    return NextResponse.json({ success: true, user: result.user });
  } catch {
    return NextResponse.json(
      { error: "Unable to sign in. Please try again." },
      { status: 200 }
    );
  }
}
