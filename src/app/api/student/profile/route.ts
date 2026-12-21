import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { updateStudentProfileSchema } from "@/lib/validation";

function computeReadiness(profile: {
  bio: string | null;
  cgpa: number;
  skillsCount: number;
  projectsCount: number;
  internshipsCount: number;
  resumesCount: number;
  linkedinUrl: string | null;
}) {
  let score = 20;
  if (profile.bio && profile.bio.length > 20) score += 10;
  if (profile.cgpa >= 7.0) score += 15;
  if (profile.cgpa >= 8.5) score += 5;
  score += Math.min(20, profile.skillsCount * 4);
  score += Math.min(15, profile.projectsCount * 7);
  if (profile.internshipsCount > 0) score += 10;
  if (profile.resumesCount > 0) score += 5;
  if (profile.linkedinUrl) score += 5;
  return Math.min(100, score);
}

export async function GET() {
  const auth = await requireApiRole(["STUDENT"]);
  if (auth.error) return auth.error;

  const profile = await prisma.studentProfile.findUnique({
    where: { userId: auth.session.userId },
    include: {
      user: { select: { id: true, fullName: true, email: true, isVerified: true } },
      department: true,
      skills: { include: { skill: true } },
      educations: true,
      projects: { orderBy: { createdAt: "desc" } },
      internships: { orderBy: { createdAt: "desc" } },
      certifications: { orderBy: { createdAt: "desc" } },
      resumes: { orderBy: { updatedAt: "desc" } },
      savedJobs: { include: { job: { include: { company: true } } } },
    },
  });

  if (!profile) {
    return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
  }

  return NextResponse.json({ profile });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiRole(["STUDENT"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const parsed = updateStudentProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid profile data" },
      { status: 400 }
    );
  }

  const existing = await prisma.studentProfile.findUnique({
    where: { userId: auth.session.userId },
    include: {
      _count: { select: { skills: true, projects: true, internships: true, resumes: true } },
    },
  });
  if (!existing) {
    return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
  }

  const d = parsed.data;

  await prisma.$transaction(async (tx) => {
    if (d.skills) {
      await tx.studentSkill.deleteMany({ where: { studentId: existing.id } });
      for (const name of d.skills) {
        const clean = name.trim();
        if (!clean) continue;
        const skill = await tx.skill.upsert({
          where: { name: clean },
          update: {},
          create: { name: clean },
        });
        await tx.studentSkill.create({
          data: {
            studentId: existing.id,
            skillId: skill.id,
            proficiency: "ADVANCED",
          },
        });
      }
    }

    const skillsCount = d.skills ? d.skills.length : existing._count.skills;
    const nextBio = d.bio !== undefined ? d.bio : existing.bio;
    const nextCgpa = d.cgpa !== undefined ? d.cgpa : existing.cgpa;
    const nextLinkedin = d.linkedinUrl !== undefined ? d.linkedinUrl : existing.linkedinUrl;

    const readinessScore = computeReadiness({
      bio: nextBio,
      cgpa: nextCgpa,
      skillsCount,
      projectsCount: existing._count.projects,
      internshipsCount: existing._count.internships,
      resumesCount: existing._count.resumes,
      linkedinUrl: nextLinkedin,
    });

    await tx.studentProfile.update({
      where: { id: existing.id },
      data: {
        bio: nextBio,
        cgpa: nextCgpa,
        activeBacklogs: d.activeBacklogs ?? existing.activeBacklogs,
        totalBacklogs: d.totalBacklogs ?? existing.totalBacklogs,
        careerInterests: d.careerInterests ?? existing.careerInterests,
        location: d.location ?? existing.location,
        linkedinUrl: nextLinkedin || null,
        githubUrl: d.githubUrl !== undefined ? d.githubUrl || null : existing.githubUrl,
        portfolioUrl: d.portfolioUrl !== undefined ? d.portfolioUrl || null : existing.portfolioUrl,
        readinessScore,
      },
    });
  });

  const updated = await prisma.studentProfile.findUnique({
    where: { userId: auth.session.userId },
    include: {
      user: { select: { id: true, fullName: true, email: true, isVerified: true } },
      department: true,
      skills: { include: { skill: true } },
      projects: true,
      internships: true,
      certifications: true,
      resumes: true,
    },
  });

  return NextResponse.json({ profile: updated });
}
