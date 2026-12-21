import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiAuth } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.error) return auth.error;

  const { searchParams } = req.nextUrl;
  const search = searchParams.get("search")?.trim() ?? "";
  const department = searchParams.get("department")?.trim() ?? "";
  const industry = searchParams.get("industry")?.trim() ?? "";

  const where: Record<string, unknown> = {};
  if (!["TPO", "SUPER_ADMIN"].includes(auth.session.role)) {
    where.verificationStatus = "VERIFIED";
  }
  if (department && department !== "ALL") {
    where.department = { code: department };
  }
  if (industry && industry !== "ALL") {
    where.industry = { contains: industry };
  }
  if (search) {
    where.OR = [
      { user: { fullName: { contains: search } } },
      { currentCompany: { contains: search } },
      { currentDesignation: { contains: search } },
      { location: { contains: search } },
    ];
  }

  const alumni = await prisma.alumniProfile.findMany({
    where,
    include: {
      user: { select: { id: true, fullName: true, email: true } },
      department: { select: { id: true, code: true, name: true } },
    },
    orderBy: { graduationYear: "desc" },
  });

  // Never expose private contact info without user consent
  const sanitized = alumni.map((a) => ({
    id: a.id,
    userId: a.userId,
    fullName: a.user.fullName,
    email: a.showContact || ["TPO", "SUPER_ADMIN"].includes(auth.session.role) ? a.user.email : null,
    department: a.department,
    graduationYear: a.graduationYear,
    degree: a.degree,
    currentCompany: a.currentCompany,
    currentDesignation: a.currentDesignation,
    industry: a.industry,
    location: a.location,
    bio: a.bio,
    linkedinUrl: a.linkedinUrl,
    availableToMentor: a.availableToMentor,
    verificationStatus: a.verificationStatus,
  }));

  return NextResponse.json({ alumni: sanitized });
}
