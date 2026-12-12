import { NextRequest, NextResponse } from "next/server";
import {
  bulkRegisterStaff,
  listStaff,
  registerStaff,
  RegisterStaffInput,
  StaffRole,
} from "@/lib/staffStore";

const VALID_ROLES: StaffRole[] = [
  "admin",
  "manager",
  "doctor",
  "frontdesk",
  "pharmacy",
];

function isValidRole(role: unknown): role is StaffRole {
  return typeof role === "string" && VALID_ROLES.includes(role as StaffRole);
}

export async function GET() {
  return NextResponse.json({ staff: await listStaff() });
}

export async function POST(request: NextRequest) {
  try {
    const raw = (await request.json()) as
      | (Partial<RegisterStaffInput> & { staff?: Partial<RegisterStaffInput>[] })
      | Partial<RegisterStaffInput>[];

    const payloadList = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.staff)
        ? raw.staff
        : null;

    if (payloadList) {
      if (payloadList.length === 0) {
        return NextResponse.json(
          { error: "Staff payload array cannot be empty." },
          { status: 400 }
        );
      }

      const validItems: RegisterStaffInput[] = [];
      const invalidSkipped: { email: string; reason: string }[] = [];

      for (const item of payloadList) {
        if (
          !item.name?.trim() ||
          !item.email?.trim() ||
          !item.password ||
          !isValidRole(item.role)
        ) {
          invalidSkipped.push({
            email: item.email || "(missing email)",
            reason: "Name, email, password, and valid role are required.",
          });
          continue;
        }
        if (item.password.length < 6) {
          invalidSkipped.push({
            email: item.email,
            reason: "Password must be at least 6 characters.",
          });
          continue;
        }
        validItems.push({
          id: item.id,
          name: item.name,
          email: item.email,
          password: item.password,
          role: item.role,
          doctorId: item.doctorId,
          qualification: item.qualification,
          specialty: item.specialty,
          fee: item.fee,
          active: item.active,
        });
      }

      const result = await bulkRegisterStaff(validItems);
      return NextResponse.json(
        {
          success: true,
          inserted: result.inserted,
          skipped: [...invalidSkipped, ...result.skipped],
        },
        { status: 201 }
      );
    }

    const body = raw as Partial<RegisterStaffInput>;

    if (
      !body.name?.trim() ||
      !body.email?.trim() ||
      !body.password ||
      !isValidRole(body.role)
    ) {
      return NextResponse.json(
        {
          error:
            "Name, email, password, and role (admin, manager, doctor, frontdesk, or pharmacy) are required.",
        },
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
      id: body.id,
      name: body.name,
      email: body.email,
      password: body.password,
      role: body.role,
      doctorId: body.doctorId,
      qualification: body.qualification,
      specialty: body.specialty,
      fee: body.fee,
      active: body.active,
    });

    if (result.error || !result.user) {
      return NextResponse.json(
        { error: result.error || "Could not register staff account." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { success: true, user: result.user },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to register staff account." },
      { status: 200 }
    );
  }
}
