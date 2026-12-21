import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { requireApiRole } from "@/lib/auth";
import { recordAuditLog } from "@/lib/audit";
import { createNotification } from "@/lib/notifications";
import { createDriveSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const auth = await requireApiRole(["TPO", "SUPER_ADMIN"]);
  if (auth.error) return auth.error;

  const body = await req.json();
  const { action } = body;

  if (action === "RECRUITER_STATUS") {
    const { recruiterId, status } = body;
    if (!recruiterId || !["APPROVED", "REJECTED", "SUSPENDED"].includes(status)) {
      return NextResponse.json({ error: "Invalid recruiter status update" }, { status: 400 });
    }
    const rp = await prisma.recruiterProfile.update({
      where: { id: recruiterId },
      data: { verificationStatus: status },
      include: { company: true },
    });
    if (status === "APPROVED") {
      await prisma.company.update({
        where: { id: rp.companyId },
        data: { verificationStatus: "VERIFIED" },
      });
      await prisma.user.update({
        where: { id: rp.userId },
        data: { isVerified: true },
      });
    }
    await createNotification({
      userId: rp.userId,
      type: "SYSTEM",
      title: `Recruiter Account ${status}`,
      message: `Your recruiter verification for ${rp.company.name} is now ${status}.`,
      link: "/dashboard/recruiter",
    });
    await recordAuditLog({
      actorId: auth.session.userId,
      action: `RECRUITER_${status}`,
      entityType: "RecruiterProfile",
      entityId: recruiterId,
    });
    return NextResponse.json({ recruiter: rp });
  }

  if (action === "ALUMNI_STATUS") {
    const { alumniId, status } = body;
    if (!alumniId || !["VERIFIED", "REJECTED"].includes(status)) {
      return NextResponse.json({ error: "Invalid alumni status update" }, { status: 400 });
    }
    const ap = await prisma.alumniProfile.update({
      where: { id: alumniId },
      data: { verificationStatus: status },
    });
    await prisma.user.update({
      where: { id: ap.userId },
      data: { isVerified: status === "VERIFIED" },
    });
    await createNotification({
      userId: ap.userId,
      type: "SYSTEM",
      title: `Alumni Verification ${status}`,
      message: `Your ALUMNEX alumni directory status has been updated to ${status}.`,
      link: "/dashboard/alumni",
    });
    await recordAuditLog({
      actorId: auth.session.userId,
      action: `ALUMNI_${status}`,
      entityType: "AlumniProfile",
      entityId: alumniId,
    });
    return NextResponse.json({ alumni: ap });
  }

  if (action === "CREATE_DRIVE") {
    const parsed = createDriveSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid drive payload" },
        { status: 400 }
      );
    }
    const inst = await prisma.institution.findFirst();
    if (!inst) return NextResponse.json({ error: "Institution missing" }, { status: 500 });

    const drive = await prisma.placementDrive.create({
      data: {
        institutionId: inst.id,
        title: parsed.data.title,
        academicYear: parsed.data.academicYear,
        description: parsed.data.description,
        startDate: new Date(parsed.data.startDate),
        endDate: new Date(parsed.data.endDate),
        minCgpa: parsed.data.minCgpa,
        maxBacklogs: parsed.data.maxBacklogs,
        status: "ACTIVE",
        departments: parsed.data.departmentIds?.length
          ? { create: parsed.data.departmentIds.map((departmentId) => ({ departmentId })) }
          : undefined,
      },
    });
    await recordAuditLog({
      actorId: auth.session.userId,
      action: "PLACEMENT_DRIVE_CREATED",
      entityType: "PlacementDrive",
      entityId: drive.id,
    });
    return NextResponse.json({ drive }, { status: 201 });
  }

  return NextResponse.json({ error: "Unknown TPO action" }, { status: 400 });
}
