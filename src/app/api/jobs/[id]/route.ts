import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const job = await prisma.job.findUnique({
    where: { id },
    include: {
      company: true,
      eligibilityRule: true,
      allowedDepartments: { include: { department: true } },
      interviewRounds: { orderBy: { orderIndex: "asc" } },
      _count: { select: { applications: true } },
    },
  });
  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }
  return NextResponse.json({ job });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["RECRUITER", "TPO", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const { id } = await context.params;

  const existing = await prisma.job.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  if (auth.session.role === "RECRUITER") {
    const rp = await prisma.recruiterProfile.findUnique({
      where: { userId: auth.session.userId },
    });
    if (!rp || rp.companyId !== existing.companyId) {
      return NextResponse.json({ error: "Organization isolation violation" }, { status: 403 });
    }
  }

  const body = await req.json();
  const status = ["DRAFT", "PUBLISHED", "CLOSED"].includes(body.status)
    ? body.status
    : existing.status;

  const updated = await prisma.job.update({
    where: { id },
    data: {
      status,
      title: typeof body.title === "string" ? body.title : existing.title,
      openings: typeof body.openings === "number" ? body.openings : existing.openings,
    },
  });

  await recordAuditLog({
    actorId: auth.session.userId,
    action: "JOB_UPDATED",
    entityType: "Job",
    entityId: id,
    metadata: { status: updated.status },
  });

  return NextResponse.json({ job: updated });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiRole(["RECRUITER", "TPO", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;
  const { id } = await context.params;

  const existing = await prisma.job.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  if (auth.session.role === "RECRUITER") {
    const rp = await prisma.recruiterProfile.findUnique({
      where: { userId: auth.session.userId },
    });
    if (!rp || rp.companyId !== existing.companyId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  await prisma.job.delete({ where: { id } });
  await recordAuditLog({
    actorId: auth.session.userId,
    action: "JOB_DELETED",
    entityType: "Job",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
