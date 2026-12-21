"use client";

import React, { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import {
  LayoutDashboard,
  Briefcase,
  FileText,
  Clock,
  Users,
  UserCircle,
  Search,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  Printer,
  Plus,
  Trash2,
  Calendar,
  BellRing,
  ArrowUpRight,
  SlidersHorizontal,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { DashboardShell, type NavItem } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/ui/Badge";
import { formatCurrencyRange, formatDate, formatDateTime, cn } from "@/lib/utils";

const EnergyCore = dynamic(
  () => import("@/components/brand/EnergyCore").then((m) => m.EnergyCore),
  { ssr: false }
);

const JOURNEY_STEPS = [
  { id: "PROFILE", label: "Profile" },
  { id: "APPLIED", label: "Applied" },
  { id: "SHORTLISTED", label: "Shortlisted" },
  { id: "INTERVIEW", label: "Interview" },
  { id: "OFFER", label: "Offer" },
];

export default function StudentDashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [alumni, setAlumni] = useState<any[]>([]);
  const [mentorships, setMentorships] = useState<any[]>([]);
  const [notices, setNotices] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [appSearch, setAppSearch] = useState("");
  const [appStatusFilter, setAppStatusFilter] = useState("ALL");
  const [appSort, setAppSort] = useState<"NEWEST" | "COMPANY" | "STATUS">("NEWEST");
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "ok" | "err" } | null>(null);

  // Resume Studio state
  const [resumeTitle, setResumeTitle] = useState("Software Engineer — 2027");
  const [resumeTemplate, setResumeTemplate] = useState<"EDITORIAL" | "CLASSIC" | "TECHNICAL">("EDITORIAL");
  const [resumeSummary, setResumeSummary] = useState("");
  const [resumeHeadline, setResumeHeadline] = useState("Full-Stack & Systems Engineer");

  // Profile editor
  const [bioDraft, setBioDraft] = useState("");
  const [skillsDraft, setSkillsDraft] = useState("");
  const [cgpaDraft, setCgpaDraft] = useState("");
  const [locationDraft, setLocationDraft] = useState("");

  // Mentorship modal state
  const [mentorTarget, setMentorTarget] = useState<any>(null);
  const [mentorTopic, setMentorTopic] = useState("");
  const [mentorMsg, setMentorMsg] = useState("");

  const notify = (msg: string, type: "ok" | "err" = "ok") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    const [meRes, profRes, jobsRes, appsRes, alumRes, mentRes, noticeRes] = await Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/student/profile"),
      fetch(`/api/jobs?search=${encodeURIComponent(search)}&type=${typeFilter}`),
      fetch("/api/applications"),
      fetch("/api/alumni"),
      fetch("/api/mentorship"),
      fetch("/api/notices"),
    ]);

    if (meRes.ok) setUser((await meRes.json()).user);
    if (profRes.ok) {
      const d = await profRes.json();
      setProfile(d.profile);
      setBioDraft(d.profile?.bio ?? "");
      setSkillsDraft((d.profile?.skills ?? []).map((s: any) => s.skill.name).join(", "));
      setCgpaDraft(String(d.profile?.cgpa ?? ""));
      setLocationDraft(d.profile?.location ?? "");
      setResumeSummary(d.profile?.bio ?? "");
    }
    if (jobsRes.ok) setJobs((await jobsRes.json()).jobs ?? []);
    if (appsRes.ok) setApplications((await appsRes.json()).applications ?? []);
    if (alumRes.ok) setAlumni((await alumRes.json()).alumni ?? []);
    if (mentRes.ok) setMentorships((await mentRes.json()).requests ?? []);
    if (noticeRes.ok) setNotices((await noticeRes.json()).notices ?? []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    const timer = setTimeout(async () => {
      const res = await fetch(`/api/jobs?search=${encodeURIComponent(search)}&type=${typeFilter}`);
      if (res.ok) setJobs((await res.json()).jobs ?? []);
    }, 250);
    return () => clearTimeout(timer);
  }, [search, typeFilter]);

  const handleApply = async (jobId: string) => {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error ?? "Could not apply", "err");
      return;
    }
    notify("Application submitted successfully.");
    loadAll();
  };

  const handleSaveJob = async (jobId: string) => {
    const res = await fetch("/api/student/saved-jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    if (res.ok) loadAll();
  };

  const handleWithdraw = async (appId: string) => {
    const res = await fetch(`/api/applications/${appId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "WITHDRAWN", note: "Withdrawn by student." }),
    });
    if (res.ok) {
      notify("Application withdrawn.");
      loadAll();
    }
  };

  const handleSaveResume = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/student/resumes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: resumeTitle,
        template: resumeTemplate,
        summary: resumeSummary,
        isPrimary: true,
        contentJson: JSON.stringify({
          headline: resumeHeadline,
          email: user?.email,
          location: locationDraft,
        }),
      }),
    });
    if (res.ok) {
      notify("Resume version saved to Resume Studio.");
      loadAll();
    } else {
      notify("Failed to save resume.", "err");
    }
  };

  const handleDeleteResume = async (id: string) => {
    const res = await fetch(`/api/student/resumes?id=${id}`, { method: "DELETE" });
    if (res.ok) {
      notify("Resume deleted.");
      loadAll();
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/student/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        bio: bioDraft,
        cgpa: Number(cgpaDraft),
        location: locationDraft,
        skills: skillsDraft
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    if (res.ok) {
      notify("Profile updated and readiness recalculated.");
      loadAll();
    } else {
      notify("Could not update profile.", "err");
    }
  };

  const handleRequestMentorship = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mentorTarget) return;
    const res = await fetch("/api/mentorship", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        alumniId: mentorTarget.id,
        topic: mentorTopic,
        message: mentorMsg,
      }),
    });
    if (res.ok) {
      notify(`Mentorship request sent to ${mentorTarget.fullName}.`);
      setMentorTarget(null);
      setMentorTopic("");
      setMentorMsg("");
      loadAll();
    } else {
      const d = await res.json();
      notify(d.error ?? "Failed to send request.", "err");
    }
  };

  const shortlisted = applications.filter((a) =>
    ["SHORTLISTED", "ASSESSMENT", "INTERVIEW", "SELECTED"].includes(a.status)
  ).length;
  const interviews = applications.filter((a) => a.status === "INTERVIEW").length;
  const offers = applications.filter((a) => a.status === "SELECTED").length;

  const upcomingInterviews = useMemo(
    () =>
      applications.flatMap((a) =>
        (a.interviews ?? []).map((iv: any) => ({
          ...iv,
          companyName: a.job?.company?.name,
          jobTitle: a.job?.title,
        }))
      ),
    [applications]
  );

  const navItems: NavItem[] = [
    { id: "overview", section: "OVERVIEW", label: "Career Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "profile", section: "OVERVIEW", label: "My Profile", icon: <UserCircle className="h-4 w-4" /> },
    { id: "opportunities", section: "CAREER", label: "Opportunities", icon: <Briefcase className="h-4 w-4" />, badge: jobs.length },
    { id: "applications", section: "CAREER", label: "Applications", icon: <Clock className="h-4 w-4" />, badge: applications.length },
    { id: "resumes", section: "CAREER", label: "Resume Studio", icon: <FileText className="h-4 w-4" /> },
    { id: "interviews", section: "CAREER", label: "Interview Centre", icon: <Calendar className="h-4 w-4" />, badge: upcomingInterviews.length },
    { id: "alumni", section: "NETWORK", label: "Alumni & Mentors", icon: <Users className="h-4 w-4" /> },
    { id: "notices", section: "NETWORK", label: "University Notices", icon: <BellRing className="h-4 w-4" />, badge: notices.length },
  ];

  // Filtered & sorted applications
  const filteredApps = useMemo(() => {
    const q = appSearch.trim().toLowerCase();
    const list = applications.filter((a) => {
      if (appStatusFilter !== "ALL" && a.status !== appStatusFilter) return false;
      if (!q) return true;
      return (
        (a.job?.title ?? "").toLowerCase().includes(q) ||
        (a.job?.company?.name ?? "").toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (appSort === "COMPANY") {
        return (a.job?.company?.name ?? "").localeCompare(b.job?.company?.name ?? "");
      }
      if (appSort === "STATUS") {
        return (a.status ?? "").localeCompare(b.status ?? "");
      }
      return new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime();
    });
  }, [applications, appSearch, appStatusFilter, appSort]);

  const statusDistData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const a of applications) {
      counts[a.status] = (counts[a.status] ?? 0) + 1;
    }
    return Object.entries(counts).map(([status, count]) => ({
      status: status.replace("_", " "),
      count,
    }));
  }, [applications]);

  const readiness = profile?.readinessScore ?? 0;
  const activeStepIdx = offers > 0 ? 4 : interviews > 0 ? 3 : shortlisted > 0 ? 2 : applications.length > 0 ? 1 : 0;

  return (
    <DashboardShell
      role="STUDENT"
      userName={user?.fullName ?? "Student"}
      userEmail={user?.email ?? ""}
      subtitle={profile ? `${profile.department?.code} · Class of ${profile.graduationYear}` : undefined}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {toast && (
        <div
          className={cn(
            "mb-6 rounded-md border px-4 py-3 text-sm font-medium",
            toast.type === "ok"
              ? "border-champagne/40 bg-champagne/10 text-champagne"
              : "border-red-500/35 bg-red-500/10 text-red-200"
          )}
        >
          {toast.msg}
        </div>
      )}

      {activeTab === "overview" && (
        <div className="space-y-6">
          {/* Holographic Command Banner */}
          <div className="relative overflow-hidden rounded-xl border border-champagne/20 bg-gradient-to-br from-graphite-950 via-obsidian to-graphite p-6 shadow-card lg:p-8">
            <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-core-radial blur-3xl" />
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <span className="telemetry-chip">
                  Scholar Telemetry · {profile?.registrationNumber ?? "ACTIVE"}
                </span>
                <h2 className="mt-4 font-serif text-4xl font-medium leading-tight text-ivory sm:text-5xl">
                  Welcome back, {user?.fullName?.split(" ")[0] ?? "Scholar"}.
                </h2>
                <p className="mt-2 text-sm text-silver">
                  {profile?.course ?? "B.Tech"} · {profile?.department?.name} · Class of{" "}
                  {profile?.graduationYear ?? 2027} · CGPA{" "}
                  <span className="font-mono text-champagne">
                    {profile?.cgpa?.toFixed(2) ?? "0.00"}
                  </span>
                </p>

                {/* Readiness & Profile Completion bars */}
                <div className="mt-6 grid max-w-lg gap-5 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono uppercase tracking-wider text-silver">
                        Career Readiness
                      </span>
                      <span className="font-mono font-semibold text-champagne">{readiness}%</span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-copper to-champagne transition-all duration-500"
                        style={{ width: `${readiness}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono uppercase tracking-wider text-silver">
                        Placement Status
                      </span>
                      <span className="font-mono font-semibold text-ivory">
                        {profile?.placementStatus ?? "SEEKING"}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div
                        className="h-full rounded-full bg-champagne/80"
                        style={{ width: `${((activeStepIdx + 1) / 5) * 100}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Placement Journey Indicator */}
                <div className="mt-7 flex flex-wrap items-center gap-2">
                  {JOURNEY_STEPS.map((st, idx) => (
                    <React.Fragment key={st.id}>
                      <div
                        className={cn(
                          "rounded-sm border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider",
                          idx <= activeStepIdx
                            ? "border-champagne/50 bg-champagne/15 text-champagne"
                            : "border-white/10 bg-white/[0.03] text-silver/60"
                        )}
                      >
                        {st.label}
                      </div>
                      {idx < JOURNEY_STEPS.length - 1 && (
                        <span className="h-px w-3 bg-white/15" />
                      )}
                    </React.Fragment>
                  ))}
                </div>
              </div>

              {/* Compact 3D ALUMNEX Energy Core */}
              <div className="relative flex h-64 items-center justify-center lg:col-span-5 lg:h-72">
                <EnergyCore
                  size="compact"
                  readiness={readiness}
                  label={`Readiness ${readiness}% · Click Telemetry`}
                />
              </div>
            </div>
          </div>

          {/* 4 High-Contrast Telemetry Readouts */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { idx: "01", label: "Applications Submitted", value: applications.length, sub: "Active pipeline" },
              { idx: "02", label: "Shortlisted", value: shortlisted, sub: "Screening passed" },
              { idx: "03", label: "Interviews", value: upcomingInterviews.length, sub: "Scheduled rounds" },
              { idx: "04", label: "Offers Received", value: offers, sub: "Confirmed selections" },
            ].map((stat) => (
              <div
                key={stat.label}
                className="surface-card-hover relative overflow-hidden p-5"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-silver">
                    {stat.label}
                  </span>
                  <span className="font-mono text-[10px] text-champagne/70">{stat.idx}</span>
                </div>
                <p className="mt-3 font-serif text-4xl font-semibold text-ivory">{stat.value}</p>
                <p className="mt-1 text-xs text-silver/80">{stat.sub}</p>
                <div className="gold-hairline absolute bottom-0 left-0 right-0 h-px" />
              </div>
            ))}
          </div>

          {/* Rich Asymmetric Grid */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Recommended Opportunities */}
            <div className="surface-card p-6 lg:col-span-7">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-champagne">
                    Matched Roles
                  </p>
                  <h3 className="mt-1 font-serif text-2xl font-medium text-ivory">
                    Recommended Opportunities
                  </h3>
                </div>
                <button
                  onClick={() => setActiveTab("opportunities")}
                  className="btn-ghost text-xs text-champagne hover:text-champagne-light"
                >
                  Explore all <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="mt-2 divide-y divide-white/[0.06]">
                {jobs.slice(0, 4).map((job) => (
                  <div key={job.id} className="flex flex-wrap items-center justify-between gap-4 py-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-ivory">{job.title}</p>
                        {job.eligibility && <StatusBadge status={job.eligibility.status} />}
                      </div>
                      <p className="mt-1 text-xs text-silver">
                        {job.company?.name} · {job.location} ·{" "}
                        <span className="font-mono text-mutedwhite">
                          {formatCurrencyRange(job.salaryMin, job.salaryMax, job.currency, job.salaryUnit)}
                        </span>
                      </p>
                    </div>
                    {job.hasApplied ? (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase text-champagne">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Applied
                      </span>
                    ) : (
                      <button
                        onClick={() => handleApply(job.id)}
                        disabled={job.eligibility?.status === "INELIGIBLE"}
                        className="btn-secondary h-9 px-3.5 text-xs"
                      >
                        Apply
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Right Column: Upcoming Interviews & Skills */}
            <div className="space-y-6 lg:col-span-5">
              <div className="surface-card p-6">
                <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                  <h3 className="font-serif text-xl font-medium text-ivory">Upcoming Interviews</h3>
                  <button
                    onClick={() => setActiveTab("interviews")}
                    className="text-xs text-champagne hover:underline"
                  >
                    View
                  </button>
                </div>
                {upcomingInterviews.length === 0 ? (
                  <p className="py-6 text-center text-xs text-silver">
                    No interviews scheduled yet.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {upcomingInterviews.slice(0, 2).map((iv: any) => (
                      <div
                        key={iv.id}
                        className="rounded-md border border-champagne/25 bg-champagne/[0.06] p-3.5"
                      >
                        <p className="font-mono text-[10px] uppercase tracking-wider text-champagne">
                          {iv.companyName}
                        </p>
                        <p className="mt-1 text-sm font-semibold text-ivory">{iv.roundName}</p>
                        <p className="mt-0.5 text-xs text-mutedwhite/75">
                          {formatDateTime(iv.scheduledAt)} · {iv.interviewerName}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="surface-card p-6">
                <h3 className="font-serif text-xl font-medium text-ivory">Verified Skill Matrix</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {(profile?.skills ?? []).map((s: any) => (
                    <span
                      key={s.id}
                      className="rounded-sm border border-white/[0.12] bg-graphite px-2.5 py-1 font-mono text-[11px] text-mutedwhite"
                    >
                      {s.skill?.name}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Strip: Recent Activity + Notices */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="surface-card p-6 lg:col-span-6">
              <h3 className="font-serif text-2xl font-medium text-ivory">Recent Application Activity</h3>
              <div className="mt-4 divide-y divide-white/[0.06]">
                {applications.slice(0, 3).map((app) => (
                  <div key={app.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-medium text-ivory">{app.job?.title}</p>
                      <p className="text-xs text-silver">
                        {app.job?.company?.name} · {formatDate(app.appliedAt)}
                      </p>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>
                ))}
              </div>
            </div>

            <div className="surface-card p-6 lg:col-span-6">
              <h3 className="font-serif text-2xl font-medium text-ivory">University Notices</h3>
              <div className="mt-4 space-y-3">
                {notices.slice(0, 2).map((n) => (
                  <div key={n.id} className="rounded-md border border-white/[0.08] bg-graphite-850 p-4">
                    <p className="text-sm font-semibold text-ivory">{n.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-silver">{n.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === "opportunities" && (
        <div className="space-y-6">
          <div className="surface-card flex flex-wrap items-center gap-3 p-4">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-silver" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search roles, companies, skills..."
                className="input-field pl-9"
              />
            </div>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="input-field w-48"
            >
              <option value="ALL">All Types</option>
              <option value="FULL_TIME">Full Time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="REFERRAL">Alumni Referral</option>
            </select>
          </div>

          <div className="grid gap-4">
            {jobs.map((job) => (
              <div key={job.id} className="surface-card-hover p-6">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-serif text-2xl font-medium text-ivory">{job.title}</h3>
                      <StatusBadge status={job.type} />
                      {job.eligibility && <StatusBadge status={job.eligibility.status} />}
                    </div>
                    <p className="mt-1.5 text-sm text-silver">
                      {job.company?.name} · {job.location} ({job.workMode}) ·{" "}
                      <span className="font-mono text-champagne">
                        {formatCurrencyRange(job.salaryMin, job.salaryMax, job.currency, job.salaryUnit)}
                      </span>
                    </p>
                    <p className="mt-3 max-w-3xl text-sm leading-relaxed text-mutedwhite/75">
                      {job.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(job.requiredSkills ?? "").split(",").map((s: string) => (
                        <span
                          key={s}
                          className="rounded-sm border border-white/10 bg-graphite px-2 py-0.5 font-mono text-[11px] text-mutedwhite"
                        >
                          {s.trim()}
                        </span>
                      ))}
                    </div>
                    {job.eligibility?.status === "INELIGIBLE" && (
                      <div className="mt-3 flex items-start gap-2 rounded-md border border-red-500/25 bg-red-500/10 px-3 py-2 text-xs text-red-200">
                        <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                        <span>{job.eligibility.failedCriteria?.join(" ")}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      onClick={() => handleSaveJob(job.id)}
                      className={cn(
                        "inline-flex h-11 w-11 items-center justify-center rounded-md border transition-colors",
                        job.isSaved
                          ? "border-champagne bg-champagne/20 text-champagne"
                          : "border-white/[0.12] bg-graphite text-silver hover:border-champagne/40 hover:text-ivory"
                      )}
                      aria-label="Save opportunity"
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                    {job.hasApplied ? (
                      <span className="inline-flex h-11 items-center gap-1.5 rounded-md border border-champagne/40 bg-champagne/15 px-4 text-sm font-medium text-champagne">
                        <CheckCircle2 className="h-4 w-4" /> Applied
                      </span>
                    ) : (
                      <button
                        onClick={() => handleApply(job.id)}
                        disabled={job.eligibility?.status === "INELIGIBLE"}
                        className="btn-primary"
                      >
                        Apply Now
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "applications" && (
        <div className="space-y-6">
          {/* Distribution Chart + Summary Strip */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="surface-card p-6 lg:col-span-5">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-champagne">
                Pipeline Telemetry
              </p>
              <h2 className="mt-1 font-serif text-2xl font-medium text-ivory">
                Status Distribution
              </h2>
              <div className="mt-4 h-48 w-full">
                {statusDistData.length === 0 ? (
                  <p className="flex h-full items-center justify-center text-xs text-silver">
                    No applications yet to chart.
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={statusDistData}>
                      <XAxis dataKey="status" stroke="#858B9A" fontSize={10} />
                      <YAxis allowDecimals={false} stroke="#858B9A" fontSize={10} />
                      <Tooltip
                        contentStyle={{
                          background: "#17191D",
                          border: "1px solid rgba(217,173,98,0.3)",
                          color: "#F1EEE6",
                          borderRadius: 6,
                        }}
                      />
                      <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                        {statusDistData.map((_, i) => (
                          <Cell key={i} fill={i % 2 === 0 ? "#7954D8" : "#D9AD62"} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="surface-card grid grid-cols-2 gap-4 p-6 lg:col-span-7">
              {[
                { label: "Total Applications", value: applications.length },
                { label: "Active Screening", value: shortlisted },
                { label: "Interviews Scheduled", value: upcomingInterviews.length },
                { label: "Final Offers", value: offers },
              ].map((m) => (
                <div
                  key={m.label}
                  className="flex flex-col justify-center rounded-md border border-white/[0.06] bg-graphite-850 p-4"
                >
                  <span className="font-mono text-[10px] uppercase tracking-wider text-silver">
                    {m.label}
                  </span>
                  <span className="mt-2 font-serif text-4xl font-semibold text-ivory">
                    {m.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Search / Filter / Sort Bar */}
          <div className="surface-card flex flex-wrap items-center gap-3 p-4">
            <div className="relative min-w-[200px] flex-1">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-silver" />
              <input
                value={appSearch}
                onChange={(e) => setAppSearch(e.target.value)}
                placeholder="Search by company or role..."
                className="input-field pl-9"
              />
            </div>
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-silver" />
              <select
                value={appStatusFilter}
                onChange={(e) => setAppStatusFilter(e.target.value)}
                className="input-field w-40"
              >
                <option value="ALL">All Statuses</option>
                {["APPLIED", "UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "SELECTED", "REJECTED", "WITHDRAWN"].map(
                  (s) => (
                    <option key={s} value={s}>{s.replace("_", " ")}</option>
                  )
                )}
              </select>
              <select
                value={appSort}
                onChange={(e) => setAppSort(e.target.value as any)}
                className="input-field w-36"
              >
                <option value="NEWEST">Sort: Newest</option>
                <option value="COMPANY">Sort: Company</option>
                <option value="STATUS">Sort: Status</option>
              </select>
            </div>
          </div>

          {/* Elegant Table + Expandable Timeline */}
          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.08] bg-graphite-850 font-mono text-[10px] uppercase tracking-[0.14em] text-silver">
                  <tr>
                    <th className="px-5 py-3.5">Role & Company</th>
                    <th className="px-5 py-3.5">Applied</th>
                    <th className="px-5 py-3.5">Eligibility</th>
                    <th className="px-5 py-3.5">Stage</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filteredApps.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-12 text-center text-sm text-silver">
                        No matching applications found.
                      </td>
                    </tr>
                  ) : (
                    filteredApps.map((app) => {
                      const expanded = expandedAppId === app.id;
                      return (
                        <React.Fragment key={app.id}>
                          <tr
                            onClick={() => setExpandedAppId(expanded ? null : app.id)}
                            className="cursor-pointer transition-colors hover:bg-white/[0.03]"
                          >
                            <td className="px-5 py-4">
                              <p className="font-semibold text-ivory">{app.job?.title}</p>
                              <p className="text-xs text-silver">{app.job?.company?.name}</p>
                            </td>
                            <td className="px-5 py-4 font-mono text-xs text-mutedwhite">
                              {formatDate(app.appliedAt)}
                            </td>
                            <td className="px-5 py-4">
                              <StatusBadge status={app.eligibilityStatus} />
                            </td>
                            <td className="px-5 py-4">
                              <StatusBadge status={app.status} />
                            </td>
                            <td
                              className="px-5 py-4 text-right"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {app.status !== "WITHDRAWN" &&
                                app.status !== "SELECTED" &&
                                app.status !== "REJECTED" && (
                                  <button
                                    onClick={() => handleWithdraw(app.id)}
                                    className="btn-secondary h-9 px-3 text-xs"
                                  >
                                    Withdraw
                                  </button>
                                )}
                            </td>
                          </tr>
                          {expanded && (
                            <tr className="bg-graphite-950/70">
                              <td colSpan={5} className="px-6 py-5">
                                <div className="grid gap-6 md:grid-cols-2">
                                  <div>
                                    <p className="font-mono text-[10px] uppercase tracking-wider text-champagne">
                                      Application Timeline
                                    </p>
                                    <div className="mt-3 space-y-2 border-l border-champagne/30 pl-4">
                                      {(app.history ?? []).map((h: any) => (
                                        <div key={h.id} className="text-xs">
                                          <span className="font-mono uppercase text-ivory">
                                            {h.toStatus}
                                          </span>
                                          <span className="text-silver"> — {h.note}</span>
                                          <p className="font-mono text-[10px] text-silver/60">
                                            {formatDateTime(h.createdAt)}
                                          </p>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                  <div>
                                    <p className="font-mono text-[10px] uppercase tracking-wider text-champagne">
                                      Interviews
                                    </p>
                                    {(app.interviews ?? []).length === 0 ? (
                                      <p className="mt-2 text-xs text-silver">
                                        No interview scheduled for this application yet.
                                      </p>
                                    ) : (
                                      <div className="mt-2 space-y-2">
                                        {app.interviews.map((iv: any) => (
                                          <div
                                            key={iv.id}
                                            className="rounded-md border border-champagne/25 bg-champagne/[0.06] p-3 text-xs"
                                          >
                                            <p className="font-semibold text-ivory">{iv.roundName}</p>
                                            <p className="text-silver">
                                              {iv.interviewerName} · {formatDateTime(iv.scheduledAt)}
                                            </p>
                                            {iv.meetingLink && (
                                              <a
                                                href={iv.meetingLink}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="mt-1 inline-block text-champagne underline"
                                              >
                                                Join Meeting
                                              </a>
                                            )}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === "interviews" && (
        <div className="space-y-4">
          {upcomingInterviews.length === 0 ? (
            <div className="surface-card p-12 text-center text-sm text-silver">
              No interviews scheduled yet. Keep applying to eligible roles.
            </div>
          ) : (
            upcomingInterviews.map((iv: any) => (
              <div
                key={iv.id}
                className="surface-card-hover flex flex-wrap items-center justify-between gap-4 p-6"
              >
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-champagne">
                    {iv.companyName} · {iv.jobTitle}
                  </span>
                  <h3 className="mt-1 font-serif text-2xl font-medium text-ivory">
                    {iv.roundName}
                  </h3>
                  <p className="mt-1 text-sm text-silver">
                    Interviewer: {iv.interviewerName} · {formatDateTime(iv.scheduledAt)} ({iv.durationMin}m)
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={iv.status} />
                  {iv.meetingLink && (
                    <a
                      href={iv.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="btn-primary h-10 px-4 text-xs"
                    >
                      Join Room
                    </a>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "resumes" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleSaveResume} className="surface-card space-y-4 p-6 lg:col-span-5">
            <h2 className="font-serif text-2xl font-medium text-ivory">Resume Studio Editor</h2>
            <div>
              <label className="label-field">Resume Title</label>
              <input value={resumeTitle} onChange={(e) => setResumeTitle(e.target.value)} className="input-field" required />
            </div>
            <div>
              <label className="label-field">Template</label>
              <select
                value={resumeTemplate}
                onChange={(e) => setResumeTemplate(e.target.value as any)}
                className="input-field"
              >
                <option value="EDITORIAL">Editorial (Serif Heading)</option>
                <option value="CLASSIC">Classic (Corporate)</option>
                <option value="TECHNICAL">Technical (Mono Accents)</option>
              </select>
            </div>
            <div>
              <label className="label-field">Headline</label>
              <input value={resumeHeadline} onChange={(e) => setResumeHeadline(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-field">Executive Summary</label>
              <textarea
                rows={4}
                value={resumeSummary}
                onChange={(e) => setResumeSummary(e.target.value)}
                className="input-field h-auto py-2.5"
              />
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1">
                <Plus className="h-4 w-4" /> Save Version
              </button>
              <button type="button" onClick={() => window.print()} className="btn-secondary">
                <Printer className="h-4 w-4" /> Print PDF
              </button>
            </div>

            <div className="border-t border-white/[0.08] pt-4">
              <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-silver">
                Saved Versions ({profile?.resumes?.length ?? 0})
              </p>
              <div className="space-y-2">
                {(profile?.resumes ?? []).map((r: any) => (
                  <div
                    key={r.id}
                    className="flex items-center justify-between rounded-md border border-white/[0.08] bg-graphite-850 p-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-ivory">{r.title}</p>
                      <p className="text-[11px] text-silver">
                        v{r.version} · {r.template} {r.isPrimary ? "· PRIMARY" : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteResume(r.id)}
                      className="text-silver hover:text-red-300"
                      aria-label="Delete resume"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </form>

          {/* Crisp white print-ready preview sheet */}
          <div className="rounded-lg border border-champagne/25 bg-[#F8F6F1] p-8 text-[#17191D] shadow-elevated lg:col-span-7">
            <div className="border-b border-[#17191D]/20 pb-4">
              <h3
                className={cn(
                  "text-3xl font-semibold",
                  resumeTemplate === "EDITORIAL"
                    ? "font-serif"
                    : resumeTemplate === "TECHNICAL"
                    ? "font-mono"
                    : "font-sans"
                )}
              >
                {user?.fullName ?? "Student Name"}
              </h3>
              <p className="mt-1 text-sm font-medium text-[#8F5A29]">{resumeHeadline}</p>
              <p className="mt-1 font-mono text-xs text-[#5E6472]">
                {user?.email} · {locationDraft || "Bengaluru, India"} · {profile?.registrationNumber}
              </p>
            </div>
            <div className="mt-5 space-y-5 text-sm">
              <div>
                <h4 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#17191D]">
                  Summary
                </h4>
                <p className="mt-1.5 leading-relaxed text-[#2B2F38]">{resumeSummary}</p>
              </div>
              <div>
                <h4 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#17191D]">
                  Education
                </h4>
                <p className="mt-1 font-semibold">
                  {profile?.course} — {profile?.department?.name}
                </p>
                <p className="text-xs text-[#5E6472]">
                  Class of {profile?.graduationYear} · CGPA {profile?.cgpa?.toFixed(2)} · Backlogs: {profile?.activeBacklogs}
                </p>
              </div>
              <div>
                <h4 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#17191D]">
                  Skills
                </h4>
                <p className="mt-1 text-[#2B2F38]">{skillsDraft}</p>
              </div>
              {(profile?.projects ?? []).length > 0 && (
                <div>
                  <h4 className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#17191D]">
                    Projects
                  </h4>
                  <div className="mt-2 space-y-2.5">
                    {profile.projects.map((p: any) => (
                      <div key={p.id}>
                        <p className="font-semibold">{p.title}</p>
                        <p className="text-xs text-[#3C414D]">{p.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "alumni" && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {alumni.map((a) => (
              <div key={a.id} className="surface-card-hover flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-champagne">
                      {a.department?.code} ’{String(a.graduationYear).slice(2)}
                    </span>
                    <StatusBadge status={a.verificationStatus} />
                  </div>
                  <h3 className="mt-3 font-serif text-2xl font-medium text-ivory">{a.fullName}</h3>
                  <p className="text-sm font-medium text-mutedwhite">
                    {a.currentDesignation} · {a.currentCompany}
                  </p>
                  <p className="mt-1 text-xs text-silver">{a.industry} · {a.location}</p>
                  <p className="mt-3 text-xs leading-relaxed text-mutedwhite/70">{a.bio}</p>
                </div>
                <button
                  onClick={() => setMentorTarget(a)}
                  className="btn-secondary mt-5 w-full"
                >
                  Request Mentorship
                </button>
              </div>
            ))}
          </div>

          {mentorTarget && (
            <form onSubmit={handleRequestMentorship} className="surface-card border-champagne/35 p-6">
              <h3 className="font-serif text-2xl font-medium text-ivory">
                Request mentorship from {mentorTarget.fullName}
              </h3>
              <div className="mt-4 space-y-3">
                <input
                  required
                  value={mentorTopic}
                  onChange={(e) => setMentorTopic(e.target.value)}
                  placeholder="Topic (e.g., System Design Interview Review)"
                  className="input-field"
                />
                <textarea
                  required
                  rows={3}
                  value={mentorMsg}
                  onChange={(e) => setMentorMsg(e.target.value)}
                  placeholder="Introduce yourself and share what you'd like guidance on..."
                  className="input-field h-auto py-2.5"
                />
                <div className="flex gap-2">
                  <button type="submit" className="btn-primary">Send Request</button>
                  <button type="button" onClick={() => setMentorTarget(null)} className="btn-secondary">Cancel</button>
                </div>
              </div>
            </form>
          )}

          <div className="surface-card p-6">
            <h3 className="font-serif text-2xl font-medium text-ivory">My Mentorship Requests</h3>
            <div className="mt-4 divide-y divide-white/[0.06]">
              {mentorships.length === 0 ? (
                <p className="py-4 text-sm text-silver">No mentorship requests sent yet.</p>
              ) : (
                mentorships.map((m) => (
                  <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                    <div>
                      <p className="text-sm font-semibold text-ivory">{m.topic}</p>
                      <p className="text-xs text-silver">
                        Mentor: {m.alumni?.user?.fullName} {m.responseNote ? `· "${m.responseNote}"` : ""}
                      </p>
                    </div>
                    <StatusBadge status={m.status} />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "notices" && (
        <div className="space-y-4">
          {notices.map((n) => (
            <div key={n.id} className="surface-card p-6">
              <div className="flex items-center justify-between">
                <span className="telemetry-chip">{n.audience}</span>
                <span className="font-mono text-[11px] text-silver">{formatDate(n.createdAt)}</span>
              </div>
              <h3 className="mt-3 font-serif text-2xl font-medium text-ivory">{n.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-mutedwhite/80">{n.body}</p>
            </div>
          ))}
        </div>
      )}

      {activeTab === "profile" && (
        <form onSubmit={handleUpdateProfile} className="surface-card max-w-2xl space-y-4 p-6">
          <h2 className="font-serif text-2xl font-medium text-ivory">Academic & Career Profile</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">CGPA (0–10)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10"
                value={cgpaDraft}
                onChange={(e) => setCgpaDraft(e.target.value)}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-field">Location</label>
              <input
                value={locationDraft}
                onChange={(e) => setLocationDraft(e.target.value)}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-field">Skills (comma-separated)</label>
            <input
              value={skillsDraft}
              onChange={(e) => setSkillsDraft(e.target.value)}
              className="input-field"
              placeholder="TypeScript, React, Node.js, PostgreSQL"
            />
          </div>
          <div>
            <label className="label-field">Professional Bio</label>
            <textarea
              rows={4}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              className="input-field h-auto py-2.5"
            />
          </div>
          <button type="submit" className="btn-primary">
            Save Profile & Recalculate Readiness
          </button>
        </form>
      )}
    </DashboardShell>
  );
}
