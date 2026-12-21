import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { safeCsvCell } from "@/lib/security";

export async function GET() {
  const auth = await requireApiRole(["TPO", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const students = await prisma.studentProfile.findMany({
    include: {
      user: { select: { fullName: true, email: true, isVerified: true } },
      department: { select: { code: true, name: true } },
      _count: { select: { applications: true } },
    },
    orderBy: [{ department: { code: "asc" } }, { cgpa: "desc" }],
  });

  const headers = [
    "Registration No",
    "Full Name",
    "Email",
    "Department",
    "Graduation Year",
    "CGPA",
    "Active Backlogs",
    "Readiness Score",
    "Placement Status",
    "Applications",
  ];

  const escape = safeCsvCell;

  const rows = students.map((s) =>
    [
      s.registrationNumber,
      s.user.fullName,
      s.user.email,
      s.department.code,
      s.graduationYear,
      s.cgpa.toFixed(2),
      s.activeBacklogs,
      s.readinessScore,
      s.placementStatus,
      s._count.applications,
    ]
      .map(escape)
      .join(",")
  );

  const csv = [headers.map(escape).join(","), ...rows].join("\n");

  await recordAuditLog({
    actorId: auth.session.userId,
    action: "STUDENTS_CSV_EXPORTED",
    entityType: "StudentProfile",
    metadata: { rowCount: students.length },
  });

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="alumnex-students-report.csv"',
    },
  });
}
