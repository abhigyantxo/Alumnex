import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";
import { updateApplicationStatusSchema } from "@/lib/validation";
import { createNotification } from "@/lib/notifications";
import { recordAuditLog } from "@/lib/audit";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;
  const { id } = await context.params;

  const existing = await prisma.application.findUnique({
    where: { id },
    include: {
      job: { include: { company: true } },
      student: { select: { id: true, userId: true } },
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = updateApplicationStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid status update" },
      { status: 400 }
    );
  }

  const nextStatus = parsed.data.status;

  if (auth.session.role === "STUDENT") {
    if (existing.student.userId !== auth.session.userId || nextStatus !== "WITHDRAWN") {
      return NextResponse.json({ error: "Students can only withdraw their own applications" }, { status: 403 });
    }
  } else if (auth.session.role === "RECRUITER") {
    const rp = await prisma.recruiterProfile.findUnique({
      where: { userId: auth.session.userId },
    });
    if (!rp || rp.companyId !== existing.job.companyId) {
      return NextResponse.json({ error: "Organization isolation violation" }, { status: 403 });
    }
  } else if (!["TPO", "SUPER_ADMIN"].includes(auth.session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const app = await tx.application.update({
      where: { id },
      data: {
        status: nextStatus,
        internalNotes:
          parsed.data.internalNotes !== undefined
            ? parsed.data.internalNotes
            : existing.internalNotes,
      },
      include: { history: { orderBy: { createdAt: "desc" } } },
    });

    await tx.applicationStatusHistory.create({
      data: {
        applicationId: id,
        fromStatus: existing.status,
        toStatus: nextStatus,
        note: parsed.data.note ?? `Stage updated to ${nextStatus.replace("_", " ")}.`,
        changedById: auth.session.userId,
      },
    });

    if (nextStatus === "SELECTED") {
      await tx.studentProfile.update({
        where: { id: existing.student.id },
        data: { placementStatus: "PLACED" },
      });
    } else if (nextStatus === "INTERVIEW") {
      await tx.studentProfile.update({
        where: { id: existing.student.id },
        data: { placementStatus: "INTERVIEWING" },
      });
    }

    return app;
  });

  const notifType =
    nextStatus === "SELECTED"
      ? "OFFER"
      : nextStatus === "SHORTLISTED"
      ? "SHORTLIST"
      : "APPLICATION";

  await createNotification({
    userId: existing.student.userId,
    type: notifType,
    title: `Application Update — ${existing.job.company.name}`,
    message: `Your application for ${existing.job.title} moved to ${nextStatus.replace("_", " ")}.`,
    link: "/dashboard/student",
  });

  await recordAuditLog({
    actorId: auth.session.userId,
    action: "APPLICATION_STATUS_CHANGED",
    entityType: "Application",
    entityId: id,
    metadata: { from: existing.status, to: nextStatus },
  });

  return NextResponse.json({ application: updated });
}
