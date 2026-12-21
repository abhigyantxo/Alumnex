import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const registerSchema = z.object({
  fullName: z.string().min(2, "Full name is required").max(120),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  role: z.enum(["STUDENT", "RECRUITER", "ALUMNI"]),
  departmentCode: z.string().optional(),
  registrationNumber: z.string().optional(),
  course: z.string().optional(),
  graduationYear: z.coerce.number().int().min(1980).max(2035).optional(),
  cgpa: z.coerce.number().min(0).max(10).optional(),
  companyName: z.string().optional(),
  designation: z.string().optional(),
  industry: z.string().optional(),
  location: z.string().optional(),
});

export const updateStudentProfileSchema = z.object({
  bio: z.string().max(1000).optional(),
  cgpa: z.coerce.number().min(0).max(10).optional(),
  activeBacklogs: z.coerce.number().int().min(0).max(30).optional(),
  totalBacklogs: z.coerce.number().int().min(0).max(50).optional(),
  careerInterests: z.string().max(400).optional(),
  location: z.string().max(120).optional(),
  linkedinUrl: z.string().url().optional().or(z.literal("")),
  githubUrl: z.string().url().optional().or(z.literal("")),
  portfolioUrl: z.string().url().optional().or(z.literal("")),
  skills: z.array(z.string().min(1).max(60)).max(30).optional(),
});

export const createResumeSchema = z.object({
  title: z.string().min(2).max(120),
  template: z.enum(["EDITORIAL", "CLASSIC", "TECHNICAL"]).default("EDITORIAL"),
  summary: z.string().max(1000).optional(),
  isPrimary: z.boolean().optional(),
  contentJson: z.string(),
});

export const createJobSchema = z.object({
  title: z.string().min(3).max(140),
  type: z.enum(["FULL_TIME", "INTERNSHIP", "REFERRAL"]).default("FULL_TIME"),
  workMode: z.enum(["ONSITE", "HYBRID", "REMOTE"]).default("HYBRID"),
  location: z.string().min(2).max(120),
  salaryMin: z.coerce.number().int().min(0),
  salaryMax: z.coerce.number().int().min(0),
  salaryUnit: z.enum(["LPA", "PER_MONTH"]).default("LPA"),
  description: z.string().min(10).max(4000),
  responsibilities: z.string().min(5).max(4000),
  requiredSkills: z.string().min(2).max(500),
  openings: z.coerce.number().int().min(1).max(500).default(1),
  deadline: z.string().min(4),
  minCgpa: z.coerce.number().min(0).max(10).default(6.0),
  maxActiveBacklogs: z.coerce.number().int().min(0).max(20).default(0),
  minGradYear: z.coerce.number().int().min(2020).max(2035).optional(),
  maxGradYear: z.coerce.number().int().min(2020).max(2035).optional(),
  departmentIds: z.array(z.string()).optional(),
  driveId: z.string().optional(),
  isReferral: z.boolean().optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED"]).optional(),
});

export const applyJobSchema = z.object({
  jobId: z.string().min(1),
  resumeId: z.string().optional(),
  coverNote: z.string().max(1500).optional(),
});

export const updateApplicationStatusSchema = z.object({
  status: z.enum([
    "APPLIED",
    "UNDER_REVIEW",
    "SHORTLISTED",
    "ASSESSMENT",
    "INTERVIEW",
    "SELECTED",
    "REJECTED",
    "WITHDRAWN",
  ]),
  note: z.string().max(1000).optional(),
  internalNotes: z.string().max(2000).optional(),
});

export const scheduleInterviewSchema = z.object({
  applicationId: z.string().min(1),
  roundName: z.string().min(2).max(100),
  interviewerName: z.string().min(2).max(100),
  scheduledAt: z.string().min(4),
  durationMin: z.coerce.number().int().min(15).max(240).default(45),
  meetingLink: z.string().max(500).optional(),
  location: z.string().max(200).optional(),
});

export const mentorshipRequestSchema = z.object({
  alumniId: z.string().min(1),
  topic: z.string().min(3).max(160),
  message: z.string().min(10).max(1500),
});

export const updateMentorshipSchema = z.object({
  status: z.enum(["ACCEPTED", "DECLINED", "COMPLETED"]),
  responseNote: z.string().max(800).optional(),
  sessionAt: z.string().optional(),
  meetingLink: z.string().max(500).optional(),
});

export const sendMessageSchema = z.object({
  recipientId: z.string().min(1),
  content: z.string().min(1).max(2000),
});

export const createNoticeSchema = z.object({
  title: z.string().min(3).max(160),
  body: z.string().min(5).max(3000),
  audience: z.enum(["ALL", "STUDENTS", "ALUMNI", "DEPARTMENT"]).default("ALL"),
  departmentId: z.string().optional(),
});

export const createDriveSchema = z.object({
  title: z.string().min(3).max(160),
  academicYear: z.string().min(4).max(20),
  description: z.string().min(5).max(2000),
  startDate: z.string().min(4),
  endDate: z.string().min(4),
  minCgpa: z.coerce.number().min(0).max(10).default(6.0),
  maxBacklogs: z.coerce.number().int().min(0).max(20).default(0),
  departmentIds: z.array(z.string()).optional(),
});

export const createEventSchema = z.object({
  title: z.string().min(3).max(160),
  category: z.enum(["REUNION", "WEBINAR", "PANEL", "NETWORKING", "ACHIEVEMENT"]).default("REUNION"),
  description: z.string().min(5).max(2000),
  location: z.string().min(2).max(200),
  eventDate: z.string().min(4),
  capacity: z.coerce.number().int().min(5).max(5000).default(100),
});
