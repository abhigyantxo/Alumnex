import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth, requireApiRole } from "@/lib/auth";
import { createNoticeSchema } from "@/lib/validation";

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const where: Record<string, unknown> = {};
  if (auth.session.role === "STUDENT") {
    where.OR = [
      { audience: { in: ["ALL", "STUDENTS"] } },
      { audience: "DEPARTMENT", departmentId: auth.session.departmentId },
    ];
  } else if (auth.session.role === "COORDINATOR") {
    where.OR = [
      { audience: "ALL" },
      { departmentId: auth.session.departmentId },
    ];
  } else if (auth.session.role === "ALUMNI") {
    where.audience = { in: ["ALL", "ALUMNI"] };
  }

  const notices = await prisma.notice.findMany({
    where,
    include: { publishedBy: { select: { fullName: true, role: true } } },
    orderBy: { createdAt: "desc" },
    take: 25,
  });

  return NextResponse.json({ notices });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(["TPO", "COORDINATOR", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = createNoticeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid notice" },
      { status: 400 }
    );
  }

  const departmentId =
    auth.session.role === "COORDINATOR"
      ? auth.session.departmentId
      : parsed.data.departmentId ?? null;

  const notice = await prisma.notice.create({
    data: {
      title: parsed.data.title,
      body: parsed.data.body,
      audience: auth.session.role === "COORDINATOR" ? "DEPARTMENT" : parsed.data.audience,
      departmentId,
      publishedById: auth.session.userId,
    },
    include: { publishedBy: { select: { fullName: true, role: true } } },
  });

  return NextResponse.json({ notice }, { status: 201 });
}
