import { describe, it, expect } from "vitest";
import { evaluateEligibility } from "@/lib/eligibility";
import {
  hashPassword,
  verifyPassword,
  createSessionToken,
  verifySessionToken,
} from "@/lib/auth";

describe("Deterministic Eligibility Engine", () => {
  const baseStudent = {
    id: "stu-1",
    cgpa: 8.6,
    activeBacklogs: 0,
    graduationYear: 2027,
    departmentId: "dept-cse",
    isVerified: true,
    skills: ["TypeScript", "React", "Node.js", "PostgreSQL"],
  };

  it("marks a fully qualified student as ELIGIBLE", () => {
    const res = evaluateEligibility({
      student: baseStudent,
      rule: {
        minCgpa: 7.5,
        maxActiveBacklogs: 0,
        minGradYear: 2027,
        maxGradYear: 2027,
        requiredSkills: ["TypeScript", "Node.js"],
        requireVerified: true,
      },
      allowedDepartmentIds: ["dept-cse", "dept-ds"],
    });
    expect(res.status).toBe("ELIGIBLE");
    expect(res.failedCriteria).toHaveLength(0);
  });

  it("flags CGPA, backlog, department, and missing skill failures accurately", () => {
    const res = evaluateEligibility({
      student: {
        ...baseStudent,
        cgpa: 6.2,
        activeBacklogs: 2,
        departmentId: "dept-mech",
        skills: ["CAD"],
      },
      rule: {
        minCgpa: 7.5,
        maxActiveBacklogs: 0,
        minGradYear: 2027,
        maxGradYear: 2027,
        requiredSkills: ["TypeScript", "SQL"],
        requireVerified: true,
      },
      allowedDepartmentIds: ["dept-cse"],
    });
    expect(res.status).toBe("INELIGIBLE");
    expect(res.failedCriteria.length).toBe(4);
  });

  it("returns PENDING_VERIFICATION when criteria pass but profile is unverified", () => {
    const res = evaluateEligibility({
      student: { ...baseStudent, isVerified: false },
      rule: {
        minCgpa: 7.0,
        maxActiveBacklogs: 0,
        requiredSkills: ["TypeScript"],
        requireVerified: true,
      },
      allowedDepartmentIds: [],
    });
    expect(res.status).toBe("PENDING_VERIFICATION");
    expect(res.failedCriteria).toHaveLength(0);
  });

  it("performs case-insensitive skill matching", () => {
    const res = evaluateEligibility({
      student: { ...baseStudent, skills: ["typescript", "react"] },
      rule: {
        minCgpa: 6.0,
        maxActiveBacklogs: 1,
        requiredSkills: ["TypeScript", "REACT"],
      },
      allowedDepartmentIds: [],
    });
    expect(res.status).toBe("ELIGIBLE");
  });
});

describe("Security: Password Hashing & Session Tokens", () => {
  it("hashes and verifies passwords with bcrypt", async () => {
    const hash = await hashPassword("SecurePass#2026");
    expect(hash).not.toBe("SecurePass#2026");
    expect(await verifyPassword("SecurePass#2026", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies JWT session payloads", async () => {
    const token = await createSessionToken({
      userId: "u-1",
      email: "student@alumnex.edu",
      fullName: "Ananya Verma",
      role: "STUDENT",
      departmentId: "dept-cse",
      institutionId: "inst-1",
    });
    const decoded = await verifySessionToken(token);
    expect(decoded).not.toBeNull();
    expect(decoded?.role).toBe("STUDENT");
    expect(decoded?.departmentId).toBe("dept-cse");
  });

  it("rejects tampered JWT tokens", async () => {
    const decoded = await verifySessionToken("invalid.token.value");
    expect(decoded).toBeNull();
  });
});
