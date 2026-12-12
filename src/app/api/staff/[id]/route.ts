import { NextRequest, NextResponse } from "next/server";
import { updateStaffDetails } from "@/lib/staffStore";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as {
      active?: boolean;
      fee?: number;
      qualification?: string;
      specialty?: string;
      name?: string;
    };

    const patch: {
      active?: boolean;
      fee?: number;
      qualification?: string;
      specialty?: string;
      name?: string;
    } = {};

    if (typeof body.active === "boolean") patch.active = body.active;
    if (typeof body.fee === "number" && body.fee >= 0) patch.fee = body.fee;
    if (typeof body.qualification === "string" && body.qualification.trim()) {
      patch.qualification = body.qualification.trim();
    }
    if (typeof body.specialty === "string" && body.specialty.trim()) {
      patch.specialty = body.specialty.trim();
    }
    if (typeof body.name === "string" && body.name.trim()) {
      patch.name = body.name.trim();
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { error: "At least one valid staff field is required." },
        { status: 400 }
      );
    }

    const updated = await updateStaffDetails(id, patch);
    if (!updated) {
      return NextResponse.json({ error: "Staff member not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, user: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update staff account." },
      { status: 200 }
    );
  }
}
