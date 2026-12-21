import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth, requireApiRole } from "@/lib/auth";
import { applyJobSchema } from "@/lib/validation";
import { evaluateAndPersistEligibility } from "@/lib/eligibility";
import { createNotification } from "@/lib/notifications";
import { recordAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { searchParams } = req.nextUrl;
  const statusFilter = searchParams.get("status")?.trim();
  const jobIdFilter = searchParams.get("jobId")?.trim();

  const where: Record<string, unknown> = {};
  if (statusFilter && statusFilter !== "ALL") where.status = statusFilter;
  if (jobIdFilter) where.jobId = jobIdFilter;

  if (auth.session.role === "STUDENT") {
    const sp = await prisma.studentProfile.findUnique({
      where: { userId: auth.session.userId },
    });
    if (!sp) return NextResponse.json({ applications: [] });
    where.studentId = sp.id;
  } else if (auth.session.role === "RECRUITER") {
    const rp = await prisma.recruiterProfile.findUnique({
      where: { userId: auth.session.userId },
    });
    if (!rp) return NextResponse.json({ applications: [] });
    where.job = { companyId: rp.companyId };
  } else if (auth.session.role === "COORDINATOR") {
    if (!auth.session.departmentId) return NextResponse.json({ applications: [] });
    where.student = { departmentId: auth.session.departmentId };
  } else if (!["TPO", "SUPER_ADMIN"].includes(auth.session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const applications = await prisma.application.findMany({
    where,
    include: {
      job: {
        include: {
          company: { select: { id: true, name: true, location: true } },
        },
      },
      student: {
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          department: { select: { id: true, code: true, name: true } },
          skills: { include: { skill: true } },
        },
      },
      resume: { select: { id: true, title: true, template: true, version: true } },
      history: { orderBy: { createdAt: "desc" } },
      interviews: { orderBy: { scheduledAt: "asc" } },
    },
    orderBy: { appliedAt: "desc" },
  });

  return NextResponse.json({ applications });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(["STUDENT"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = applyJobSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid application payload" },
        { status: 400 }
      );
    }

    const sp = await prisma.studentProfile.findUnique({
      where: { userId: auth.session.userId },
    });
    if (!sp) {
      return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
    }

    const job = await prisma.job.findUnique({
      where: { id: parsed.data.jobId },
      include: { company: true, recruiter: true },
    });
    if (!job || job.status !== "PUBLISHED") {
      return NextResponse.json(
        { error: "This opportunity is no longer accepting applications." },
        { status: 404 }
      );
    }

    // Duplicate prevention
    const existing = await prisma.application.findUnique({
      where: {
        studentId_jobId: { studentId: sp.id, jobId: job.id },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "You have already applied to this opportunity." },
        { status: 409 }
      );
    }

    // Deterministic eligibility check
    const eligibility = await evaluateAndPersistEligibility(sp.id, job.id);
    if (eligibility.status === "INELIGIBLE") {
      return NextResponse.json(
        {
          error: "You do not meet the eligibility criteria for this role.",
          eligibility,
        },
        { status: 400 }
      );
    }

    let resumeId = parsed.data.resumeId;
    if (!resumeId) {
      const primary = await prisma.resume.findFirst({
        where: { studentId: sp.id },
        orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }],
      });
      resumeId = primary?.id;
    }

    const application = await prisma.application.create({
      data: {
        studentId: sp.id,
        jobId: job.id,
        resumeId: resumeId ?? null,
        status: "APPLIED",
        eligibilityStatus: eligibility.status,
        coverNote: parsed.data.coverNote?.trim() || null,
        history: {
          create: {
            toStatus: "APPLIED",
            note: `Application submitted. Eligibility evaluated as ${eligibility.status}.`,
            changedById: auth.session.userId,
          },
        },
      },
      include: {
        job: { include: { company: true } },
        history: true,
      },
    });

    await createNotification({
      userId: auth.session.userId,
      type: "APPLICATION",
      title: `Application Submitted — ${job.company.name}`,
      message: `Your application for ${job.title} has been received.`,
      link: "/dashboard/student",
    });

    if (job.recruiter?.userId) {
      await createNotification({
        userId: job.recruiter.userId,
        type: "APPLICATION",
        title: `New Candidate — ${job.title}`,
        message: `${auth.session.fullName} applied for ${job.title}.`,
        link: "/dashboard/recruiter",
      });
    }

    await recordAuditLog({
      actorId: auth.session.userId,
      action: "APPLICATION_SUBMITTED",
      entityType: "Application",
      entityId: application.id,
      metadata: { jobId: job.id, eligibility: eligibility.status },
    });

    return NextResponse.json({ application, eligibility }, { status: 201 });
  } catch (err) {
    console.error("POST /api/applications error:", err);
    return NextResponse.json(
      { error: "Unable to submit application" },
      { status: 500 }
    );
  }
}
