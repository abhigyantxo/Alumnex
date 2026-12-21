import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth, requireApiRole } from "@/lib/auth";
import { mentorshipRequestSchema, updateMentorshipSchema } from "@/lib/validation";
import { createNotification } from "@/lib/notifications";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const where: Record<string, unknown> = {};
  if (auth.session.role === "STUDENT") {
    const sp = await prisma.studentProfile.findUnique({ where: { userId: auth.session.userId } });
    if (!sp) return NextResponse.json({ requests: [] });
    where.studentId = sp.id;
  } else if (auth.session.role === "ALUMNI") {
    const ap = await prisma.alumniProfile.findUnique({ where: { userId: auth.session.userId } });
    if (!ap) return NextResponse.json({ requests: [] });
    where.alumniId = ap.id;
  } else if (!["TPO", "SUPER_ADMIN"].includes(auth.session.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const requests = await prisma.mentorshipRequest.findMany({
    where,
    include: {
      student: {
        include: {
          user: { select: { id: true, fullName: true } },
          department: { select: { code: true, name: true } },
        },
      },
      alumni: {
        include: {
          user: { select: { id: true, fullName: true } },
          department: { select: { code: true, name: true } },
        },
      },
      sessions: { orderBy: { scheduledAt: "asc" } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ requests });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(["STUDENT"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = mentorshipRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid mentorship request" },
      { status: 400 }
    );
  }

  const sp = await prisma.studentProfile.findUnique({ where: { userId: auth.session.userId } });
  const ap = await prisma.alumniProfile.findUnique({
    where: { id: parsed.data.alumniId },
  });
  if (!sp || !ap) {
    return NextResponse.json({ error: "Student or alumni profile not found" }, { status: 404 });
  }

  const request = await prisma.mentorshipRequest.create({
    data: {
      studentId: sp.id,
      alumniId: ap.id,
      topic: parsed.data.topic,
      message: parsed.data.message,
      status: "PENDING",
    },
  });

  await createNotification({
    userId: ap.userId,
    type: "MENTORSHIP",
    title: "New Mentorship Request",
    message: `${auth.session.fullName} requested mentorship on "${parsed.data.topic}".`,
    link: "/dashboard/alumni",
  });

  return NextResponse.json({ request }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiRole(["ALUMNI", "TPO", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const { id, ...rest } = body;
  if (!id) return NextResponse.json({ error: "Missing request id" }, { status: 400 });

  const parsed = updateMentorshipSchema.safeParse(rest);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update" },
      { status: 400 }
    );
  }

  const existing = await prisma.mentorshipRequest.findUnique({
    where: { id },
    include: {
      student: { select: { userId: true } },
      alumni: { select: { userId: true } },
    },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (auth.session.role === "ALUMNI" && existing.alumni.userId !== auth.session.userId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const updated = await prisma.mentorshipRequest.update({
    where: { id },
    data: {
      status: parsed.data.status,
      responseNote: parsed.data.responseNote ?? existing.responseNote,
    },
  });

  if (parsed.data.status === "ACCEPTED" && parsed.data.sessionAt) {
    await prisma.mentorshipSession.create({
      data: {
        requestId: id,
        scheduledAt: new Date(parsed.data.sessionAt),
        durationMin: 30,
        meetingLink: parsed.data.meetingLink || "https://meet.alumnex.edu/mentorship",
        status: "SCHEDULED",
      },
    });
  }

  await createNotification({
    userId: existing.student.userId,
    type: "MENTORSHIP",
    title: `Mentorship Request ${parsed.data.status}`,
    message: `${auth.session.fullName} marked your request "${existing.topic}" as ${parsed.data.status}.`,
    link: "/dashboard/student",
  });

  return NextResponse.json({ request: updated });
}
