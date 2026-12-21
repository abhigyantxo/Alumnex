import { prisma } from "./db";
import { logger } from "./logger";

export interface EligibilityInput {
  student: {
    id: string;
    cgpa: number;
    activeBacklogs: number;
    graduationYear: number;
    departmentId: string;
    isVerified: boolean;
    skills: string[];
  };
  rule: {
    minCgpa: number;
    maxActiveBacklogs: number;
    minGradYear?: number | null;
    maxGradYear?: number | null;
    requiredSkills: string[];
    requireVerified?: boolean;
  };
  allowedDepartmentIds: string[];
}

export type EligibilityStatus = "ELIGIBLE" | "INELIGIBLE" | "PENDING_VERIFICATION";

export interface EligibilityResult {
  status: EligibilityStatus;
  failedCriteria: string[];
  rulesApplied: Record<string, unknown>;
  explanation: string;
}

/**
 * Deterministic Eligibility Engine.
 * Never delegates eligibility decisions to non-deterministic AI systems.
 */
export function evaluateEligibility(input: EligibilityInput): EligibilityResult {
  const { student, rule, allowedDepartmentIds } = input;
  const failedCriteria: string[] = [];

  const normalizedStudentSkills = new Set(
    student.skills.map((s) => s.trim().toLowerCase()).filter(Boolean)
  );
  const normalizedRequiredSkills = rule.requiredSkills
    .map((s) => s.trim())
    .filter(Boolean);

  // 1. CGPA check
  if (student.cgpa < rule.minCgpa) {
    failedCriteria.push(
      `CGPA ${student.cgpa.toFixed(2)} is below required minimum of ${rule.minCgpa.toFixed(2)}.`
    );
  }

  // 2. Active backlogs check
  if (student.activeBacklogs > rule.maxActiveBacklogs) {
    failedCriteria.push(
      `Active backlogs (${student.activeBacklogs}) exceed allowed maximum (${rule.maxActiveBacklogs}).`
    );
  }

  // 3. Graduation year window
  if (rule.minGradYear != null && student.graduationYear < rule.minGradYear) {
    failedCriteria.push(
      `Graduation year ${student.graduationYear} is earlier than allowed cohort (${rule.minGradYear}).`
    );
  }
  if (rule.maxGradYear != null && student.graduationYear > rule.maxGradYear) {
    failedCriteria.push(
      `Graduation year ${student.graduationYear} is later than allowed cohort (${rule.maxGradYear}).`
    );
  }

  // 4. Department allowlist
  if (
    allowedDepartmentIds.length > 0 &&
    !allowedDepartmentIds.includes(student.departmentId)
  ) {
    failedCriteria.push("Your department is not in the eligible department list for this role.");
  }

  // 5. Required skills check (case-insensitive exact match)
  const missingSkills = normalizedRequiredSkills.filter(
    (req) => !normalizedStudentSkills.has(req.toLowerCase())
  );
  if (missingSkills.length > 0) {
    failedCriteria.push(`Missing required skills: ${missingSkills.join(", ")}.`);
  }

  let status: EligibilityStatus;
  let explanation: string;

  if (failedCriteria.length > 0) {
    status = "INELIGIBLE";
    explanation = `Did not meet ${failedCriteria.length} eligibility ${
      failedCriteria.length === 1 ? "criterion" : "criteria"
    }.`;
  } else if (rule.requireVerified && !student.isVerified) {
    status = "PENDING_VERIFICATION";
    explanation =
      "All academic and skill criteria are met, but your student profile is pending institutional verification.";
  } else {
    status = "ELIGIBLE";
    explanation =
      "All academic, backlog, department, graduation cohort, and skill criteria are satisfied.";
  }

  return {
    status,
    failedCriteria,
    rulesApplied: {
      minCgpa: rule.minCgpa,
      maxActiveBacklogs: rule.maxActiveBacklogs,
      minGradYear: rule.minGradYear ?? null,
      maxGradYear: rule.maxGradYear ?? null,
      allowedDepartmentCount: allowedDepartmentIds.length,
      requiredSkills: normalizedRequiredSkills,
      requireVerified: Boolean(rule.requireVerified),
    },
    explanation,
  };
}

export async function evaluateAndPersistEligibility(
  studentId: string,
  jobId: string
): Promise<EligibilityResult> {
  const [student, job] = await Promise.all([
    prisma.studentProfile.findUnique({
      where: { id: studentId },
      include: {
        user: { select: { isVerified: true } },
        skills: { include: { skill: true } },
      },
    }),
    prisma.job.findUnique({
      where: { id: jobId },
      include: {
        eligibilityRule: true,
        allowedDepartments: true,
      },
    }),
  ]);

  if (!student || !job) {
    throw new Error("Student or job record not found for eligibility evaluation");
  }

  const rule = job.eligibilityRule;
  const requiredSkills = (rule?.requiredSkills || job.requiredSkills || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const result = evaluateEligibility({
    student: {
      id: student.id,
      cgpa: student.cgpa,
      activeBacklogs: student.activeBacklogs,
      graduationYear: student.graduationYear,
      departmentId: student.departmentId,
      isVerified: student.user.isVerified,
      skills: student.skills.map((s) => s.skill.name),
    },
    rule: {
      minCgpa: rule?.minCgpa ?? 0,
      maxActiveBacklogs: rule?.maxActiveBacklogs ?? 99,
      minGradYear: rule?.minGradYear ?? null,
      maxGradYear: rule?.maxGradYear ?? null,
      requiredSkills,
      requireVerified: rule?.requireVerified ?? false,
    },
    allowedDepartmentIds: job.allowedDepartments.map((d) => d.departmentId),
  });

  await prisma.eligibilityEvaluation.create({
    data: {
      studentId,
      jobId,
      status: result.status,
      rulesApplied: JSON.stringify(result.rulesApplied),
      failedCriteria: JSON.stringify(result.failedCriteria),
      explanation: result.explanation,
    },
  });

  logger.info("eligibility.evaluated", {
    studentId,
    jobId,
    status: result.status,
    failedCount: result.failedCriteria.length,
  });

  return result;
}
