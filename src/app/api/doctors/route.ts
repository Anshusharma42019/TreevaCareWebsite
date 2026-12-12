import { NextRequest, NextResponse } from "next/server";
import { DOCTORS, Doctor } from "@/data/clinic";
import { listStaff } from "@/lib/staffStore";

export async function GET(request: NextRequest) {
  void request.url;
  const allStaff = await listStaff();
  const activeDoctors = allStaff.filter(
    (s) => s.role === "doctor" && s.active
  );

  const merged: Doctor[] = activeDoctors.map((staff) => {
    const seeded = DOCTORS.find(
      (d) =>
        d.id === staff.doctorId ||
        d.name.toLowerCase() === staff.name.toLowerCase()
    );
    if (seeded) {
      return {
        ...seeded,
        name: staff.name,
        qualification: staff.qualification || seeded.qualification,
        specialty: staff.specialty || seeded.specialty,
        fee: staff.fee ?? seeded.fee,
      };
    }

    const initials = staff.name
      .replace(/^Dr\.\s*/i, "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("");

    return {
      id: staff.doctorId || staff.id,
      name: staff.name,
      qualification: staff.qualification || "BHMS",
      specialty: staff.specialty || "Homeopathy Consultant",
      experience: "Registered Specialist",
      languages: "English, Hindi",
      fee: staff.fee ?? 200,
      nextAvailable: "Today, 5:30 PM",
      initials: initials || "DR",
      image: "",
      bio: `Dedicated TreevaCare physician specializing in ${staff.specialty || "constitutional homeopathy"}.`,
    };
  });

  return NextResponse.json({
    doctors: merged.length > 0 ? merged : DOCTORS,
  });
}
