"use client";

import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Briefcase,
  Users,
  Calendar,
  Plus,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { DashboardShell, type NavItem } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/ui/Badge";
import { formatCurrencyRange, formatDate, formatDateTime } from "@/lib/utils";

const NAV: NavItem[] = [
  { id: "overview", label: "Hiring Funnel", icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: "jobs", label: "Job Postings", icon: <Briefcase className="h-4 w-4" /> },
  { id: "candidates", label: "Candidates (ATS)", icon: <Users className="h-4 w-4" /> },
  { id: "interviews", label: "Interviews", icon: <Calendar className="h-4 w-4" /> },
];

export default function RecruiterDashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [user, setUser] = useState<any>(null);
  const [jobs, setJobs] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Create job form
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("Bengaluru, India");
  const [salaryMin, setSalaryMin] = useState("16");
  const [salaryMax, setSalaryMax] = useState("22");
  const [minCgpa, setMinCgpa] = useState("7.0");
  const [requiredSkills, setRequiredSkills] = useState("TypeScript, React, SQL");
  const [description, setDescription] = useState("");

  // Interview scheduling
  const [scheduleAppId, setScheduleAppId] = useState<string | null>(null);
  const [roundName, setRoundName] = useState("Technical Interview Round 1");
  const [interviewerName, setInterviewerName] = useState("Engineering Panel");
  const [scheduledAt, setScheduledAt] = useState("2026-12-30T10:00");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    const [meRes, jRes, aRes, iRes] = await Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/jobs"),
      fetch("/api/applications"),
      fetch("/api/interviews"),
    ]);
    if (meRes.ok) setUser((await meRes.json()).user);
    if (jRes.ok) setJobs((await jRes.json()).jobs ?? []);
    if (aRes.ok) setApplications((await aRes.json()).applications ?? []);
    if (iRes.ok) setInterviews((await iRes.json()).interviews ?? []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        type: "FULL_TIME",
        workMode: "HYBRID",
        location,
        salaryMin: Number(salaryMin),
        salaryMax: Number(salaryMax),
        salaryUnit: "LPA",
        minCgpa: Number(minCgpa),
        maxActiveBacklogs: 0,
        requiredSkills,
        description,
        responsibilities: "Own production services, collaborate in code reviews, deliver resilient features.",
        deadline: "2027-03-31",
        openings: 4,
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      notify(d.error ?? "Failed to create job.");
      return;
    }
    notify("Job posting published.");
    setTitle("");
    setDescription("");
    loadAll();
  };

  const handleToggleJobStatus = async (jobId: string, nextStatus: string) => {
    const res = await fetch(`/api/jobs/${jobId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      notify(`Job status updated to ${nextStatus}.`);
      loadAll();
    }
  };

  const handleStageChange = async (appId: string, status: string) => {
    const res = await fetch(`/api/applications/${appId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Candidate moved to ${status}.`);
      loadAll();
    }
  };

  const handleScheduleInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduleAppId) return;
    const res = await fetch("/api/interviews", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicationId: scheduleAppId,
        roundName,
        interviewerName,
        scheduledAt,
        durationMin: 45,
      }),
    });
    if (res.ok) {
      notify("Interview scheduled and candidate notified.");
      setScheduleAppId(null);
      loadAll();
    }
  };

  const funnelData = [
    { stage: "Applied", count: applications.length },
    {
      stage: "Shortlisted",
      count: applications.filter((a) => ["SHORTLISTED", "INTERVIEW", "SELECTED"].includes(a.status)).length,
    },
    {
      stage: "Interview",
      count: applications.filter((a) => ["INTERVIEW", "SELECTED"].includes(a.status)).length,
    },
    { stage: "Offers", count: applications.filter((a) => a.status === "SELECTED").length },
  ];

  return (
    <DashboardShell
      role="RECRUITER"
      userName={user?.fullName ?? "Recruiter"}
      userEmail={user?.email ?? ""}
      subtitle="Organization-Isolated ATS"
      navItems={NAV}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {toast && (
        <div className="mb-5 rounded-md border border-champagne/35 bg-titanium/80 px-4 py-3 text-sm font-medium text-ivory">
          {toast}
        </div>
      )}

      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Active Roles", value: jobs.filter((j) => j.status === "PUBLISHED").length },
              { label: "Applications", value: applications.length },
              { label: "Interviews Scheduled", value: interviews.length },
              { label: "Offers Extended", value: applications.filter((a) => a.status === "SELECTED").length },
            ].map((s) => (
              <div key={s.label} className="surface-card p-5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-silver">{s.label}</p>
                <p className="mt-2 font-serif text-3xl font-semibold">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="surface-card p-6">
            <h2 className="font-serif text-2xl font-medium">Conversion Funnel</h2>
            <p className="mt-1 text-xs text-silver">Aggregated live from organization applications</p>
            <div className="mt-6 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={funnelData}>
                  <XAxis dataKey="stage" stroke="#858B9A" fontSize={12} />
                  <YAxis allowDecimals={false} stroke="#858B9A" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#7954D8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === "jobs" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreateJob} className="surface-card space-y-4 p-6 lg:col-span-5">
            <h2 className="font-serif text-2xl font-medium">Publish New Role</h2>
            <div>
              <label className="label-field">Role Title</label>
              <input required value={title} onChange={(e) => setTitle(e.target.value)} className="input-field" placeholder="Senior Software Engineer" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-field">Min LPA</label>
                <input type="number" value={salaryMin} onChange={(e) => setSalaryMin(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="label-field">Max LPA</label>
                <input type="number" value={salaryMax} onChange={(e) => setSalaryMax(e.target.value)} className="input-field" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label-field">Location</label>
                <input required value={location} onChange={(e) => setLocation(e.target.value)} className="input-field" />
              </div>
              <div>
                <label className="label-field">Min CGPA</label>
                <input type="number" step="0.1" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} className="input-field" />
              </div>
            </div>
            <div>
              <label className="label-field">Required Skills</label>
              <input value={requiredSkills} onChange={(e) => setRequiredSkills(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-field">Description</label>
              <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} className="input-field h-auto py-2.5" />
            </div>
            <button type="submit" className="btn-primary w-full">
              <Plus className="h-4 w-4" />
              Publish Opportunity
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            {jobs.map((job) => (
              <div key={job.id} className="surface-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-xl font-medium">{job.title}</h3>
                      <StatusBadge status={job.status} />
                    </div>
                    <p className="mt-1 text-xs text-silver">
                      {job.location} · {formatCurrencyRange(job.salaryMin, job.salaryMax, job.currency, job.salaryUnit)} · {job.applicationCount} applicants
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      handleToggleJobStatus(job.id, job.status === "PUBLISHED" ? "CLOSED" : "PUBLISHED")
                    }
                    className="btn-secondary text-xs"
                  >
                    {job.status === "PUBLISHED" ? "Close Role" : "Reopen"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "candidates" && (
        <div className="space-y-4">
          <div className="surface-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-graphite-850 font-mono text-[11px] uppercase tracking-wider text-silver">
                <tr>
                  <th className="px-5 py-3.5">Candidate</th>
                  <th className="px-5 py-3.5">Role</th>
                  <th className="px-5 py-3.5">CGPA</th>
                  <th className="px-5 py-3.5">Stage</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {applications.map((app) => (
                  <tr key={app.id} className="hover:bg-white/[0.03]">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-ivory">{app.student?.user?.fullName}</p>
                      <p className="text-xs text-silver">{app.student?.department?.code} · {app.student?.registrationNumber}</p>
                    </td>
                    <td className="px-5 py-4 text-mutedwhite/80">{app.job?.title}</td>
                    <td className="px-5 py-4 font-mono">{app.student?.cgpa?.toFixed(2)}</td>
                    <td className="px-5 py-4">
                      <select
                        value={app.status}
                        onChange={(e) => handleStageChange(app.id, e.target.value)}
                        className="h-9 rounded-md border border-white/15 bg-graphite-850 px-2 text-xs font-medium text-ivory"
                      >
                        {["APPLIED", "UNDER_REVIEW", "SHORTLISTED", "ASSESSMENT", "INTERVIEW", "SELECTED", "REJECTED"].map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => setScheduleAppId(app.id)}
                        className="btn-secondary h-9 px-3 text-xs"
                      >
                        Schedule Interview
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {scheduleAppId && (
            <form onSubmit={handleScheduleInterview} className="surface-card space-y-4 p-6">
              <h3 className="font-serif text-xl font-medium">Schedule Candidate Interview</h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <input value={roundName} onChange={(e) => setRoundName(e.target.value)} className="input-field" placeholder="Round Name" required />
                <input value={interviewerName} onChange={(e) => setInterviewerName(e.target.value)} className="input-field" placeholder="Interviewer" required />
                <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className="input-field" required />
              </div>
              <div className="flex gap-2">
                <button type="submit" className="btn-primary">Confirm & Notify</button>
                <button type="button" onClick={() => setScheduleAppId(null)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          )}
        </div>
      )}

      {activeTab === "interviews" && (
        <div className="space-y-3">
          {interviews.length === 0 ? (
            <div className="surface-card p-10 text-center text-sm text-silver">
              No interviews scheduled yet.
            </div>
          ) : (
            interviews.map((iv) => (
              <div key={iv.id} className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-serif text-xl font-medium">{iv.roundName}</p>
                  <p className="text-sm text-mutedwhite/80">
                    {iv.application?.student?.user?.fullName} — {iv.application?.job?.title}
                  </p>
                  <p className="text-xs text-silver">
                    Interviewer: {iv.interviewerName} · {formatDateTime(iv.scheduledAt)} ({iv.durationMin}m)
                  </p>
                </div>
                <StatusBadge status={iv.status} />
              </div>
            ))
          )}
        </div>
      )}
    </DashboardShell>
  );
}
