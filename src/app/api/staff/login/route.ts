import { NextRequest, NextResponse } from "next/server";
import { authenticateStaff, StaffRole } from "@/lib/staffStore";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      role?: StaffRole;
    };

    if (!body.email?.trim() || !body.password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const result = await authenticateStaff(body.email, body.password, body.role);
    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error || "Authentication failed." },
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
