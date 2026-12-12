import { NextRequest, NextResponse } from "next/server";
import { registerStaff } from "@/lib/staffStore";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      password?: string;
    };

    if (!body.name?.trim() || !body.email?.trim() || !body.password) {
      return NextResponse.json(
        { error: "Name, email, and password are required." },
        { status: 400 }
      );
    }

    if (body.password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const result = await registerStaff({
      name: body.name,
      email: body.email,
      password: body.password,
      role: "admin",
    });

    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error || "Could not register admin account." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: true, user: result.user },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/admin/register error:", err);
    return NextResponse.json(
      { error: "Failed to register admin account." },
      { status: 200 }
    );
  }
}
