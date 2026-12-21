import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiRole(["TPO", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const [
    totalStudents,
    activeRecruiters,
    verifiedAlumni,
    totalDrives,
    totalApplications,
    shortlistedCount,
    offersCount,
    departments,
    recruiters,
    alumni,
    drives,
    students,
  ] = await Promise.all([
    prisma.studentProfile.count(),
    prisma.recruiterProfile.count({ where: { verificationStatus: "APPROVED" } }),
    prisma.alumniProfile.count({ where: { verificationStatus: "VERIFIED" } }),
    prisma.placementDrive.count(),
    prisma.application.count(),
    prisma.application.count({ where: { status: { in: ["SHORTLISTED", "INTERVIEW", "SELECTED"] } } }),
    prisma.application.count({ where: { status: "SELECTED" } }),
    prisma.department.findMany({
      include: {
        studentProfiles: {
          select: { placementStatus: true, cgpa: true, readinessScore: true },
        },
      },
    }),
    prisma.recruiterProfile.findMany({
      include: {
        user: { select: { id: true, fullName: true, email: true, isActive: true } },
        company: { select: { id: true, name: true, industry: true, location: true, verificationStatus: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.alumniProfile.findMany({
      include: {
        user: { select: { id: true, fullName: true, email: true } },
        department: { select: { code: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.placementDrive.findMany({
      include: {
        departments: { include: { department: { select: { code: true, name: true } } } },
        _count: { select: { jobs: true } },
      },
      orderBy: { startDate: "desc" },
    }),
    prisma.studentProfile.findMany({
      include: {
        user: { select: { id: true, fullName: true, email: true, isVerified: true } },
        department: { select: { code: true, name: true } },
        _count: { select: { applications: true } },
      },
      orderBy: { cgpa: "desc" },
    }),
  ]);

  const departmentStats = departments.map((d) => {
    const count = d.studentProfiles.length;
    const placed = d.studentProfiles.filter((s) => s.placementStatus === "PLACED").length;
    const avgCgpa = count > 0 ? d.studentProfiles.reduce((a, b) => a + b.cgpa, 0) / count : 0;
    const avgReadiness = count > 0 ? Math.round(d.studentProfiles.reduce((a, b) => a + b.readinessScore, 0) / count) : 0;
    return {
      id: d.id,
      code: d.code,
      name: d.name,
      totalStudents: count,
      placed,
      placementRate: count > 0 ? Math.round((placed / count) * 100) : 0,
      avgCgpa: Number(avgCgpa.toFixed(2)),
      avgReadiness,
    };
  });

  return NextResponse.json({
    metrics: {
      totalStudents,
      activeRecruiters,
      verifiedAlumni,
      totalDrives,
      totalApplications,
      shortlistedCount,
      offersCount,
    },
    departmentStats,
    recruiters,
    alumni,
    drives,
    students,
  });
}
