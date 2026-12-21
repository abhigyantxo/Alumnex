import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { createResumeSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiRole(["STUDENT"]);
  if (auth.error) return auth.error;

  const sp = await prisma.studentProfile.findUnique({
    where: { userId: auth.session.userId },
  });
  if (!sp) return NextResponse.json({ resumes: [] });

  const resumes = await prisma.resume.findMany({
    where: { studentId: sp.id },
    orderBy: [{ isPrimary: "desc" }, { updatedAt: "desc" }],
  });

  return NextResponse.json({ resumes });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(["STUDENT"]);
  if (auth.error) return auth.error;

  const sp = await prisma.studentProfile.findUnique({
    where: { userId: auth.session.userId },
  });
  if (!sp) {
    return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
  }

  const body = await req.json();
  const parsed = createResumeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid resume payload" },
      { status: 400 }
    );
  }

  const count = await prisma.resume.count({ where: { studentId: sp.id } });
  const isPrimary = parsed.data.isPrimary ?? count === 0;

  if (isPrimary) {
    await prisma.resume.updateMany({
      where: { studentId: sp.id },
      data: { isPrimary: false },
    });
  }

  const resume = await prisma.resume.create({
    data: {
      studentId: sp.id,
      title: parsed.data.title,
      template: parsed.data.template,
      version: count + 1,
      isPrimary,
      summary: parsed.data.summary ?? null,
      contentJson: parsed.data.contentJson,
    },
  });

  return NextResponse.json({ resume }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiRole(["STUDENT"]);
  if (auth.error) return auth.error;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const sp = await prisma.studentProfile.findUnique({
    where: { userId: auth.session.userId },
  });
  if (!sp) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const existing = await prisma.resume.findUnique({ where: { id } });
  if (!existing || existing.studentId !== sp.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.resume.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
