import { NextRequest, NextResponse } from "next/server";
import { registerPatient } from "@/lib/patientsStore";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      name?: string;
      phone?: string;
      email?: string;
      age?: string;
      gender?: "Male" | "Female" | "Other";
      password?: string;
    };

    if (!body.name?.trim() || !body.phone?.trim() || !body.email?.trim() || !body.password) {
      return NextResponse.json(
        { error: "Name, phone, email, and password are required." },
        { status: 400 }
      );
    }

    if (body.password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    const result = await registerPatient({
      name: body.name,
      phone: body.phone,
      email: body.email,
      age: body.age,
      gender: body.gender,
      password: body.password,
    });

    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error || "Could not register account." },
        { status: 409 }
      );
    }

    return NextResponse.json({ success: true, user: result.user }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to create patient account." },
      { status: 200 }
    );
  }
}
