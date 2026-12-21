import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrencyRange(
  min: number,
  max: number,
  currency = "INR",
  unit = "LPA"
) {
  if (currency === "INR") {
    if (unit === "PER_MONTH") {
      return `₹${(min / 1000).toFixed(0)}k – ₹${(max / 1000).toFixed(0)}k/mo`;
    }
    return `₹${min} – ₹${max} LPA`;
  }
  return `${currency} ${min.toLocaleString()} – ${max.toLocaleString()}`;
}

export function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date: string | Date) {
  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export const ROLE_LABELS: Record<string, string> = {
  STUDENT: "Student",
  RECRUITER: "Recruiter",
  TPO: "Placement Officer",
  ALUMNI: "Alumni",
  COORDINATOR: "Dept. Coordinator",
  SUPER_ADMIN: "Super Administrator",
};

export const ROLE_HOME: Record<string, string> = {
  STUDENT: "/dashboard/student",
  RECRUITER: "/dashboard/recruiter",
  TPO: "/dashboard/tpo",
  ALUMNI: "/dashboard/alumni",
  COORDINATOR: "/dashboard/coordinator",
  SUPER_ADMIN: "/dashboard/admin",
};

export const STATUS_COLORS: Record<string, string> = {
  APPLIED: "bg-white/[0.05] text-mutedwhite border-white/15",
  UNDER_REVIEW: "bg-titanium text-ivory border-white/15",
  SHORTLISTED: "bg-champagne/15 text-champagne border-champagne/35",
  ASSESSMENT: "bg-titanium text-champagne border-champagne/30",
  INTERVIEW: "bg-champagne/20 text-champagne-light border-champagne/45 font-semibold",
  SELECTED: "bg-champagne text-obsidian border-champagne font-semibold",
  REJECTED: "bg-red-500/10 text-red-300 border-red-500/25",
  WITHDRAWN: "bg-white/[0.04] text-silver border-white/10",
  ELIGIBLE: "bg-white/[0.07] text-ivory border-champagne/30",
  INELIGIBLE: "bg-red-500/10 text-red-300 border-red-500/25",
  PENDING_VERIFICATION: "bg-champagne/10 text-champagne border-champagne/30",
  PENDING: "bg-champagne/10 text-champagne border-champagne/30",
  APPROVED: "bg-white/[0.07] text-ivory border-white/20",
  VERIFIED: "bg-white/[0.07] text-champagne border-champagne/30",
  ACCEPTED: "bg-white/[0.07] text-champagne border-champagne/30",
  DECLINED: "bg-red-500/10 text-red-300 border-red-500/25",
  COMPLETED: "bg-white/[0.07] text-mutedwhite border-white/15",
  PUBLISHED: "bg-white/[0.07] text-ivory border-white/20",
  CLOSED: "bg-white/[0.04] text-silver border-white/10",
  DRAFT: "bg-white/[0.04] text-silver border-white/15",
  ACTIVE: "bg-white/[0.07] text-ivory border-white/20",
  SUSPENDED: "bg-red-500/10 text-red-300 border-red-500/25",
  PLACED: "bg-champagne text-obsidian border-champagne font-semibold",
  INTERVIEWING: "bg-champagne/15 text-champagne border-champagne/35",
  SEEKING: "bg-white/[0.05] text-mutedwhite border-white/15",
  FULL_TIME: "bg-white/[0.05] text-mutedwhite border-white/15",
  INTERNSHIP: "bg-titanium text-mutedwhite border-white/15",
  REFERRAL: "bg-champagne/15 text-champagne border-champagne/35",
  REUNION: "bg-champagne/10 text-champagne border-champagne/30",
  PANEL: "bg-titanium text-ivory border-white/15",
  WEBINAR: "bg-white/[0.05] text-mutedwhite border-white/15",
  NETWORKING: "bg-titanium text-champagne border-white/15",
};
