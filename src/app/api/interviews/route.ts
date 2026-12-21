import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth, requireApiRole } from "@/lib/auth";
import { scheduleInterviewSchema } from "@/lib/validation";
import { createNotification } from "@/lib/notifications";
import { recordAuditLog } from "@/lib/audit";

const VALID_INTERVIEW_STATUSES = ["SCHEDULED", "RESCHEDULED", "COMPLETED", "CANCELLED"];

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const where: Record<string, unknown> = {};
  if (auth.session.role === "STUDENT") {
    const sp = await prisma.studentProfile.findUnique({ where: { userId: auth.session.userId } });
    if (!sp) return NextResponse.json({ interviews: [] });
    where.application = { studentId: sp.id };
  } else if (auth.session.role === "RECRUITER") {
    const rp = await prisma.recruiterProfile.findUnique({ where: { userId: auth.session.userId } });
    if (!rp) return NextResponse.json({ interviews: [] });
    where.application = { job: { companyId: rp.companyId } };
  } else if (auth.session.role === "COORDINATOR") {
    if (!auth.session.departmentId) return NextResponse.json({ interviews: [] });
    where.application = { student: { departmentId: auth.session.departmentId } };
  } else if (!["TPO", "SUPER_ADMIN"].includes(auth.session.role)) {
    // Prevent ALUMNI or unauthorized roles from enumerating private interview records
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const interviews = await prisma.interview.findMany({
    where,
    include: {
      application: {
        include: {
          job: { include: { company: { select: { name: true } } } },
          student: {
            include: {
              user: {
                select: {
                  fullName: true,
                  // Restrict student email visibility to recruiters/TPO/admin
                  email: ["RECRUITER", "TPO", "SUPER_ADMIN"].includes(auth.session.role),
                },
              },
            },
          },
        },
      },
    },
    orderBy: { scheduledAt: "asc" },
  });

  return NextResponse.json({ interviews });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(["RECRUITER", "TPO", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = scheduleInterviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid interview data" },
      { status: 400 }
    );
  }

  const application = await prisma.application.findUnique({
    where: { id: parsed.data.applicationId },
    include: {
      job: { include: { company: true } },
      student: { select: { id: true, userId: true } },
    },
  });
  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  if (auth.session.role === "RECRUITER") {
    const rp = await prisma.recruiterProfile.findUnique({ where: { userId: auth.session.userId } });
    if (!rp || rp.companyId !== application.job.companyId) {
      return NextResponse.json({ error: "Organization isolation violation" }, { status: 403 });
    }
  }

  const interview = await prisma.interview.create({
    data: {
      applicationId: application.id,
      roundName: parsed.data.roundName,
      interviewerName: parsed.data.interviewerName,
      scheduledAt: new Date(parsed.data.scheduledAt),
      durationMin: parsed.data.durationMin,
      meetingLink: parsed.data.meetingLink || "https://meet.alumnex.edu/interview",
      location: parsed.data.location || null,
      status: "SCHEDULED",
    },
  });

  await prisma.application.update({
    where: { id: application.id },
    data: { status: "INTERVIEW" },
  });

  await prisma.applicationStatusHistory.create({
    data: {
      applicationId: application.id,
      fromStatus: application.status,
      toStatus: "INTERVIEW",
      note: `Interview scheduled: ${parsed.data.roundName} with ${parsed.data.interviewerName}.`,
      changedById: auth.session.userId,
    },
  });

  await createNotification({
    userId: application.student.userId,
    type: "INTERVIEW",
    title: `Interview Scheduled — ${application.job.company.name}`,
    message: `${parsed.data.roundName} scheduled with ${parsed.data.interviewerName}.`,
    link: "/dashboard/student",
  });

  await recordAuditLog({
    actorId: auth.session.userId,
    action: "INTERVIEW_SCHEDULED",
    entityType: "Interview",
    entityId: interview.id,
    metadata: { applicationId: application.id, round: parsed.data.roundName },
  });

  return NextResponse.json({ interview }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiRole(["RECRUITER", "TPO", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  if (!body.id || typeof body.id !== "string") {
    return NextResponse.json({ error: "Interview id is required" }, { status: 400 });
  }

  const existing = await prisma.interview.findUnique({
    where: { id: body.id },
    include: {
      application: {
        include: {
          job: { include: { company: true } },
          student: { select: { userId: true } },
        },
      },
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "Interview not found" }, { status: 404 });
  }

  // Enforce organization-level isolation for recruiters (prevents IDOR)
  if (auth.session.role === "RECRUITER") {
    const rp = await prisma.recruiterProfile.findUnique({
      where: { userId: auth.session.userId },
    });
    if (!rp || rp.companyId !== existing.application.job.companyId) {
      return NextResponse.json({ error: "Organization isolation violation" }, { status: 403 });
    }
  }

  const nextStatus =
    typeof body.status === "string" && VALID_INTERVIEW_STATUSES.includes(body.status)
      ? body.status
      : existing.status;

  const updated = await prisma.interview.update({
    where: { id: body.id },
    data: {
      status: nextStatus,
      scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : undefined,
      feedback: typeof body.feedback === "string" ? body.feedback.slice(0, 2000) : undefined,
      meetingLink:
        typeof body.meetingLink === "string" ? body.meetingLink.slice(0, 500) : undefined,
    },
  });

  await createNotification({
    userId: existing.application.student.userId,
    type: "INTERVIEW",
    title: `Interview Updated — ${existing.application.job.company.name}`,
    message: `Your ${existing.roundName} interview status is now ${updated.status}.`,
    link: "/dashboard/student",
  });

  await recordAuditLog({
    actorId: auth.session.userId,
    action: "INTERVIEW_UPDATED",
    entityType: "Interview",
    entityId: updated.id,
    metadata: { status: updated.status },
  });

  return NextResponse.json({ interview: updated });
}
