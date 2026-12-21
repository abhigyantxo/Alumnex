import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiRole(["COORDINATOR", "TPO", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const deptId = auth.session.departmentId;
  if (auth.session.role === "COORDINATOR" && !deptId) {
    return NextResponse.json({ error: "No department assigned to coordinator" }, { status: 400 });
  }

  const department = deptId
    ? await prisma.department.findUnique({ where: { id: deptId } })
    : await prisma.department.findFirst();

  if (!department) {
    return NextResponse.json({ error: "Department not found" }, { status: 404 });
  }

  // Strictly scoped to this department
  const [students, applications, notices] = await Promise.all([
    prisma.studentProfile.findMany({
      where: { departmentId: department.id },
      include: {
        user: { select: { id: true, fullName: true, email: true, isVerified: true } },
        skills: { include: { skill: true } },
        _count: { select: { applications: true } },
      },
      orderBy: { cgpa: "desc" },
    }),
    prisma.application.findMany({
      where: { student: { departmentId: department.id } },
      include: {
        student: { include: { user: { select: { fullName: true } } } },
        job: { include: { company: { select: { name: true } } } },
      },
      orderBy: { appliedAt: "desc" },
      take: 30,
    }),
    prisma.notice.findMany({
      where: { OR: [{ audience: "ALL" }, { departmentId: department.id }] },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
  ]);

  const placed = students.filter((s) => s.placementStatus === "PLACED").length;
  const avgReadiness = students.length
    ? Math.round(students.reduce((sum, s) => sum + s.readinessScore, 0) / students.length)
    : 0;

  return NextResponse.json({
    department,
    metrics: {
      totalStudents: students.length,
      placedStudents: placed,
      placementRate: students.length ? Math.round((placed / students.length) * 100) : 0,
      avgReadiness,
      totalApplications: applications.length,
    },
    students,
    applications,
    notices,
  });
}
