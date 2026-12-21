import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth, requireApiRole } from "@/lib/auth";
import { createEventSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const events = await prisma.alumniEvent.findMany({
    include: {
      _count: { select: { registrations: true } },
      registrations: {
        where: { userId: auth.session.userId },
        select: { id: true },
      },
    },
    orderBy: { eventDate: "asc" },
  });

  return NextResponse.json({
    events: events.map((e) => ({
      id: e.id,
      title: e.title,
      category: e.category,
      description: e.description,
      location: e.location,
      eventDate: e.eventDate,
      capacity: e.capacity,
      registrationCount: e._count.registrations,
      isRegistered: e.registrations.length > 0,
    })),
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json();

  // Registration action
  if (body.action === "REGISTER" && body.eventId) {
    const auth = await requireApiAuth();
    if (auth.error) return auth.error;

    const existing = await prisma.eventRegistration.findUnique({
      where: {
        eventId_userId: { eventId: body.eventId, userId: auth.session.userId },
      },
    });
    if (existing) {
      return NextResponse.json({ error: "Already registered for this event" }, { status: 409 });
    }
    await prisma.eventRegistration.create({
      data: { eventId: body.eventId, userId: auth.session.userId },
    });
    return NextResponse.json({ registered: true }, { status: 201 });
  }

  // Create event (TPO / Super Admin / Alumni)
  const auth = await requireApiRole(["TPO", "SUPER_ADMIN", "ALUMNI"]);
  if (auth.error) return auth.error;

  const parsed = createEventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid event payload" },
      { status: 400 }
    );
  }

  const inst = await prisma.institution.findFirst();
  if (!inst) return NextResponse.json({ error: "Institution not found" }, { status: 404 });

  const event = await prisma.alumniEvent.create({
    data: {
      institutionId: inst.id,
      title: parsed.data.title,
      category: parsed.data.category,
      description: parsed.data.description,
      location: parsed.data.location,
      eventDate: new Date(parsed.data.eventDate),
      capacity: parsed.data.capacity,
    },
  });

  return NextResponse.json({ event }, { status: 201 });
}
