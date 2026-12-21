import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession, requireApiRole } from "@/lib/auth";
import { createJobSchema } from "@/lib/validation";
import { evaluateEligibility } from "@/lib/eligibility";
import { recordAuditLog } from "@/lib/audit";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    const { searchParams } = req.nextUrl;
    const search = searchParams.get("search")?.trim() ?? "";
    const type = searchParams.get("type")?.trim() ?? "";
    const workMode = searchParams.get("workMode")?.trim() ?? "";
    const minSalary = Number(searchParams.get("minSalary") ?? 0);

    const where: Record<string, unknown> = {
      status: "PUBLISHED",
    };

    if (session?.role === "RECRUITER") {
      const rp = await prisma.recruiterProfile.findUnique({
        where: { userId: session.userId },
      });
      if (rp) {
        delete where.status;
        where.companyId = rp.companyId;
      }
    }

    if (type && type !== "ALL") where.type = type;
    if (workMode && workMode !== "ALL") where.workMode = workMode;
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { location: { contains: search } },
        { requiredSkills: { contains: search } },
        { company: { name: { contains: search } } },
      ];
    }
    if (minSalary > 0) {
      where.salaryMax = { gte: minSalary };
    }

    const jobs = await prisma.job.findMany({
      where,
      include: {
        company: { select: { id: true, name: true, industry: true, location: true, verificationStatus: true } },
        eligibilityRule: true,
        allowedDepartments: { include: { department: { select: { id: true, code: true, name: true } } } },
        _count: { select: { applications: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    let studentCtx: {
      id: string;
      cgpa: number;
      activeBacklogs: number;
      graduationYear: number;
      departmentId: string;
      isVerified: boolean;
      skills: string[];
      appliedJobIds: Set<string>;
      savedJobIds: Set<string>;
    } | null = null;

    if (session?.role === "STUDENT") {
      const sp = await prisma.studentProfile.findUnique({
        where: { userId: session.userId },
        include: {
          user: { select: { isVerified: true } },
          skills: { include: { skill: true } },
          applications: { select: { jobId: true } },
          savedJobs: { select: { jobId: true } },
        },
      });
      if (sp) {
        studentCtx = {
          id: sp.id,
          cgpa: sp.cgpa,
          activeBacklogs: sp.activeBacklogs,
          graduationYear: sp.graduationYear,
          departmentId: sp.departmentId,
          isVerified: sp.user.isVerified,
          skills: sp.skills.map((s) => s.skill.name),
          appliedJobIds: new Set(sp.applications.map((a) => a.jobId)),
          savedJobIds: new Set(sp.savedJobs.map((s) => s.jobId)),
        };
      }
    }

    const enriched = jobs.map((job) => {
      const eligibility = studentCtx
        ? evaluateEligibility({
            student: studentCtx,
            rule: {
              minCgpa: job.eligibilityRule?.minCgpa ?? 0,
              maxActiveBacklogs: job.eligibilityRule?.maxActiveBacklogs ?? 99,
              minGradYear: job.eligibilityRule?.minGradYear ?? null,
              maxGradYear: job.eligibilityRule?.maxGradYear ?? null,
              requiredSkills: (job.eligibilityRule?.requiredSkills || job.requiredSkills || "")
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
              requireVerified: job.eligibilityRule?.requireVerified ?? false,
            },
            allowedDepartmentIds: job.allowedDepartments.map((d) => d.departmentId),
          })
        : null;

      return {
        ...job,
        applicationCount: job._count.applications,
        eligibility,
        hasApplied: studentCtx ? studentCtx.appliedJobIds.has(job.id) : false,
        isSaved: studentCtx ? studentCtx.savedJobIds.has(job.id) : false,
      };
    });

    return NextResponse.json({ jobs: enriched });
  } catch (err) {
    console.error("GET /api/jobs error:", err);
    return NextResponse.json({ error: "Failed to load opportunities" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(["RECRUITER", "ALUMNI", "TPO", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  try {
    const body = await req.json();
    const parsed = createJobSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid job payload" },
        { status: 400 }
      );
    }

    const d = parsed.data;
    let companyId = "";
    let recruiterId: string | null = null;
    let alumniId: string | null = null;

    if (auth.session.role === "RECRUITER") {
      const rp = await prisma.recruiterProfile.findUnique({
        where: { userId: auth.session.userId },
      });
      if (!rp) {
        return NextResponse.json({ error: "Recruiter profile not found" }, { status: 404 });
      }
      if (rp.verificationStatus !== "APPROVED") {
        return NextResponse.json(
          { error: "Your recruiter account must be approved by the TPO before posting jobs." },
          { status: 403 }
        );
      }
      companyId = rp.companyId;
      recruiterId = rp.id;
    } else if (auth.session.role === "ALUMNI") {
      const ap = await prisma.alumniProfile.findUnique({
        where: { userId: auth.session.userId },
      });
      if (!ap) {
        return NextResponse.json({ error: "Alumni profile not found" }, { status: 404 });
      }
      const company = await prisma.company.upsert({
        where: { name: ap.currentCompany },
        update: {},
        create: {
          name: ap.currentCompany,
          industry: ap.industry,
          location: ap.location,
          verificationStatus: "VERIFIED",
        },
      });
      companyId = company.id;
      alumniId = ap.id;
    } else {
      const firstCompany = await prisma.company.findFirst();
      if (!firstCompany) {
        return NextResponse.json({ error: "No company available" }, { status: 400 });
      }
      companyId = firstCompany.id;
    }

    const job = await prisma.job.create({
      data: {
        companyId,
        recruiterId,
        alumniId,
        driveId: d.driveId ?? null,
        title: d.title,
        type: auth.session.role === "ALUMNI" ? "REFERRAL" : d.type,
        workMode: d.workMode,
        location: d.location,
        salaryMin: d.salaryMin,
        salaryMax: Math.max(d.salaryMin, d.salaryMax),
        salaryUnit: d.salaryUnit,
        description: d.description,
        responsibilities: d.responsibilities,
        requiredSkills: d.requiredSkills,
        openings: d.openings,
        deadline: new Date(d.deadline),
        status: d.status ?? "PUBLISHED",
        isReferral: auth.session.role === "ALUMNI" ? true : Boolean(d.isReferral),
        eligibilityRule: {
          create: {
            minCgpa: d.minCgpa,
            maxActiveBacklogs: d.maxActiveBacklogs,
            minGradYear: d.minGradYear ?? null,
            maxGradYear: d.maxGradYear ?? null,
            requiredSkills: d.requiredSkills,
            requireVerified: false,
          },
        },
        allowedDepartments: d.departmentIds?.length
          ? { create: d.departmentIds.map((departmentId) => ({ departmentId })) }
          : undefined,
      },
      include: { company: true, eligibilityRule: true },
    });

    await recordAuditLog({
      actorId: auth.session.userId,
      action: "JOB_CREATED",
      entityType: "Job",
      entityId: job.id,
      metadata: { title: job.title, type: job.type },
    });

    return NextResponse.json({ job }, { status: 201 });
  } catch (err) {
    console.error("POST /api/jobs error:", err);
    return NextResponse.json({ error: "Failed to create job posting" }, { status: 500 });
  }
}
