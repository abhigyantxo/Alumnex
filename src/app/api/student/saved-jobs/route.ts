import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(["STUDENT"]);
  if (auth.error) return auth.error;

  const { jobId } = await req.json();
  if (!jobId) {
    return NextResponse.json({ error: "jobId required" }, { status: 400 });
  }

  const sp = await prisma.studentProfile.findUnique({
    where: { userId: auth.session.userId },
  });
  if (!sp) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const existing = await prisma.savedJob.findUnique({
    where: { studentId_jobId: { studentId: sp.id, jobId } },
  });

  if (existing) {
    await prisma.savedJob.delete({ where: { id: existing.id } });
    return NextResponse.json({ saved: false });
  }

  await prisma.savedJob.create({
    data: { studentId: sp.id, jobId },
  });
  return NextResponse.json({ saved: true });
}
