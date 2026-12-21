import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { registerSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";
import { ROLE_HOME } from "@/lib/utils";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid registration details" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const email = data.email.toLowerCase().trim();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const institution = await prisma.institution.findFirst();
    if (!institution) {
      return NextResponse.json(
        { error: "No institution configured yet." },
        { status: 500 }
      );
    }

    const dept = data.departmentCode
      ? await prisma.department.findFirst({
          where: { institutionId: institution.id, code: data.departmentCode },
        })
      : await prisma.department.findFirst({
          where: { institutionId: institution.id },
        });

    const passwordHash = await hashPassword(data.password);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          institutionId: institution.id,
          departmentId: dept?.id ?? null,
          email,
          passwordHash,
          fullName: data.fullName.trim(),
          role: data.role,
          isVerified: data.role === "STUDENT",
          isActive: true,
        },
      });

      if (data.role === "STUDENT" && dept) {
        const regNo =
          data.registrationNumber?.trim() ||
          `AUR${new Date().getFullYear()}${dept.code}${Math.floor(100 + Math.random() * 899)}`;
        await tx.studentProfile.create({
          data: {
            userId: createdUser.id,
            departmentId: dept.id,
            registrationNumber: regNo,
            course: data.course?.trim() || `B.Tech ${dept.name}`,
            graduationYear: data.graduationYear ?? 2027,
            cgpa: data.cgpa ?? 7.5,
            activeBacklogs: 0,
            readinessScore: 45,
            placementStatus: "SEEKING",
          },
        });
      }

      if (data.role === "RECRUITER") {
        const compName = data.companyName?.trim() || `${data.fullName}'s Organization`;
        const company = await tx.company.upsert({
          where: { name: compName },
          update: {},
          create: {
            name: compName,
            industry: data.industry?.trim() || "Technology",
            location: data.location?.trim() || "Bengaluru, India",
            verificationStatus: "PENDING",
          },
        });
        await tx.recruiterProfile.create({
          data: {
            userId: createdUser.id,
            companyId: company.id,
            designation: data.designation?.trim() || "Recruiter",
            verificationStatus: "PENDING",
          },
        });
      }

      if (data.role === "ALUMNI" && dept) {
        await tx.alumniProfile.create({
          data: {
            userId: createdUser.id,
            departmentId: dept.id,
            graduationYear: data.graduationYear ?? 2022,
            degree: data.course?.trim() || `B.Tech ${dept.code}`,
            registrationNumber: data.registrationNumber?.trim() || null,
            currentCompany: data.companyName?.trim() || "Independent",
            currentDesignation: data.designation?.trim() || "Engineer",
            industry: data.industry?.trim() || "Technology",
            location: data.location?.trim() || "Bengaluru, India",
            bio: "ALUMNEX community member.",
            verificationStatus: "PENDING",
          },
        });
      }

      return createdUser;
    });

    await recordAuditLog({
      actorId: user.id,
      action: "USER_REGISTERED",
      entityType: "User",
      entityId: user.id,
      metadata: { role: user.role },
    });

    const response = NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
        redirectTo: ROLE_HOME[user.role] ?? "/dashboard/student",
      },
      { status: 201 }
    );

    await setSessionCookie(response, {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role as "STUDENT" | "RECRUITER" | "TPO" | "ALUMNI" | "COORDINATOR" | "SUPER_ADMIN",
      departmentId: user.departmentId,
      institutionId: user.institutionId,
    });

    return response;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Unable to create account right now." },
      { status: 500 }
    );
  }
}
