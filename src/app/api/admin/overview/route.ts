import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  const auth = await requireApiRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const [institution, users, auditLogs, counts] = await Promise.all([
    prisma.institution.findFirst({ include: { departments: true } }),
    prisma.user.findMany({
      select: {
        id: true,
        fullName: true,
        email: true,
        role: true,
        isActive: true,
        isVerified: true,
        createdAt: true,
        department: { select: { code: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.auditLog.findMany({
      include: { actor: { select: { fullName: true, email: true, role: true } } },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
    Promise.all([
      prisma.job.count(),
      prisma.application.count(),
      prisma.mentorshipRequest.count(),
      prisma.notification.count(),
    ]),
  ]);

  return NextResponse.json({
    institution,
    users,
    auditLogs,
    system: {
      status: "HEALTHY",
      totalJobs: counts[0],
      totalApplications: counts[1],
      totalMentorships: counts[2],
      totalNotifications: counts[3],
      timestamp: new Date().toISOString(),
    },
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiRole(["SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const { userId, isActive, isVerified, role } = body;
  if (!userId) {
    return NextResponse.json({ error: "userId is required" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      ...(typeof isActive === "boolean" ? { isActive } : {}),
      ...(typeof isVerified === "boolean" ? { isVerified } : {}),
      ...(typeof role === "string" &&
      ["STUDENT", "RECRUITER", "TPO", "ALUMNI", "COORDINATOR", "SUPER_ADMIN"].includes(role)
        ? { role }
        : {}),
    },
    select: {
      id: true,
      fullName: true,
      email: true,
      role: true,
      isActive: true,
      isVerified: true,
    },
  });

  await recordAuditLog({
    actorId: auth.session.userId,
    action: "ADMIN_USER_UPDATED",
    entityType: "User",
    entityId: userId,
    metadata: { isActive, isVerified, role },
  });

  return NextResponse.json({ user: updated });
}
