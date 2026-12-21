"use client";

import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Building2,
  Users,
  GraduationCap,
  Download,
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
import { formatDate } from "@/lib/utils";

const NAV: NavItem[] = [
  { id: "overview", label: "Command Centre", icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: "recruiters", label: "Recruiter Approvals", icon: <Building2 className="h-4 w-4" /> },
  { id: "alumni", label: "Alumni Verification", icon: <Users className="h-4 w-4" /> },
  { id: "drives", label: "Placement Drives", icon: <Calendar className="h-4 w-4" /> },
  { id: "students", label: "Students & Export", icon: <GraduationCap className="h-4 w-4" /> },
];

export default function TPODashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [user, setUser] = useState<any>(null);
  const [data, setData] = useState<any>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [driveTitle, setDriveTitle] = useState("");
  const [academicYear, setAcademicYear] = useState("2026-27");
  const [driveDesc, setDriveDesc] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    const [meRes, ovRes] = await Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/tpo/overview"),
    ]);
    if (meRes.ok) setUser((await meRes.json()).user);
    if (ovRes.ok) setData(await ovRes.json());
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleRecruiterAction = async (recruiterId: string, status: string) => {
    const res = await fetch("/api/tpo/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "RECRUITER_STATUS", recruiterId, status }),
    });
    if (res.ok) {
      notify(`Recruiter marked ${status}.`);
      loadAll();
    }
  };

  const handleAlumniAction = async (alumniId: string, status: string) => {
    const res = await fetch("/api/tpo/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "ALUMNI_STATUS", alumniId, status }),
    });
    if (res.ok) {
      notify(`Alumni marked ${status}.`);
      loadAll();
    }
  };

  const handleCreateDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/tpo/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "CREATE_DRIVE",
        title: driveTitle,
        academicYear,
        description: driveDesc,
        startDate: "2027-01-10",
        endDate: "2027-04-30",
        minCgpa: 6.5,
        maxBacklogs: 0,
      }),
    });
    if (res.ok) {
      notify("Placement drive created.");
      setDriveTitle("");
      setDriveDesc("");
      loadAll();
    }
  };

  const metrics = data?.metrics ?? {};

  return (
    <DashboardShell
      role="TPO"
      userName={user?.fullName ?? "Placement Officer"}
      userEmail={user?.email ?? ""}
      subtitle="Institutional Placement Control"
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
              { label: "Total Students", value: metrics.totalStudents ?? 0 },
              { label: "Active Recruiters", value: metrics.activeRecruiters ?? 0 },
              { label: "Verified Alumni", value: metrics.verifiedAlumni ?? 0 },
              { label: "Offers Made", value: metrics.offersCount ?? 0 },
            ].map((s) => (
              <div key={s.label} className="surface-card p-5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-silver">{s.label}</p>
                <p className="mt-2 font-serif text-3xl font-semibold">{s.value}</p>
              </div>
            ))}
          </div>

          <div className="surface-card p-6">
            <h2 className="font-serif text-2xl font-medium">Department Readiness & Strength</h2>
            <div className="mt-6 h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.departmentStats ?? []}>
                  <XAxis dataKey="code" stroke="#858B9A" fontSize={12} />
                  <YAxis stroke="#858B9A" fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="avgReadiness" name="Avg Readiness %" fill="#7954D8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === "recruiters" && (
        <div className="space-y-3">
          {(data?.recruiters ?? []).map((r: any) => (
            <div key={r.id} className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex items-center gap-2.5">
                  <p className="font-serif text-xl font-medium">{r.company?.name}</p>
                  <StatusBadge status={r.verificationStatus} />
                </div>
                <p className="text-sm text-mutedwhite/75">
                  {r.user?.fullName} ({r.designation}) · {r.user?.email}
                </p>
              </div>
              <div className="flex gap-2">
                {r.verificationStatus !== "APPROVED" && (
                  <button onClick={() => handleRecruiterAction(r.id, "APPROVED")} className="btn-primary">
                    Approve
                  </button>
                )}
                {r.verificationStatus !== "SUSPENDED" && (
                  <button onClick={() => handleRecruiterAction(r.id, "SUSPENDED")} className="btn-secondary">
                    Suspend
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === "alumni" && (
        <div className="space-y-3">
          {(data?.alumni ?? []).map((a: any) => (
            <div key={a.id} className="surface-card flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="flex items-center gap-2.5">
                  <p className="font-serif text-xl font-medium">{a.user?.fullName}</p>
                  <StatusBadge status={a.verificationStatus} />
                </div>
                <p className="text-sm text-mutedwhite/75">
                  {a.currentDesignation} at {a.currentCompany} · {a.department?.code} ’{String(a.graduationYear).slice(2)}
                </p>
              </div>
              {a.verificationStatus !== "VERIFIED" && (
                <div className="flex gap-2">
                  <button onClick={() => handleAlumniAction(a.id, "VERIFIED")} className="btn-primary">
                    Verify
                  </button>
                  <button onClick={() => handleAlumniAction(a.id, "REJECTED")} className="btn-secondary">
                    Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {activeTab === "drives" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form onSubmit={handleCreateDrive} className="surface-card space-y-4 p-6 lg:col-span-5">
            <h2 className="font-serif text-2xl font-medium">Create Placement Drive</h2>
            <div>
              <label className="label-field">Drive Title</label>
              <input required value={driveTitle} onChange={(e) => setDriveTitle(e.target.value)} className="input-field" placeholder="Spring Hiring Drive 2027" />
            </div>
            <div>
              <label className="label-field">Academic Year</label>
              <input required value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-field">Description</label>
              <textarea required rows={3} value={driveDesc} onChange={(e) => setDriveDesc(e.target.value)} className="input-field h-auto py-2.5" />
            </div>
            <button type="submit" className="btn-primary w-full">
              <Plus className="h-4 w-4" />
              Launch Drive
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            {(data?.drives ?? []).map((dr: any) => (
              <div key={dr.id} className="surface-card p-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-xl font-medium">{dr.title}</h3>
                  <StatusBadge status={dr.status} />
                </div>
                <p className="mt-1 text-xs text-silver">
                  {dr.academicYear} · {formatDate(dr.startDate)} – {formatDate(dr.endDate)} · Min CGPA {dr.minCgpa}
                </p>
                <p className="mt-2 text-sm text-mutedwhite/75">{dr.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "students" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <a href="/api/tpo/export" className="btn-primary">
              <Download className="h-4 w-4" />
              Export Students CSV
            </a>
          </div>
          <div className="surface-card overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-white/[0.08] bg-graphite-850 font-mono text-[11px] uppercase tracking-wider text-silver">
                <tr>
                  <th className="px-5 py-3.5">Student</th>
                  <th className="px-5 py-3.5">Dept</th>
                  <th className="px-5 py-3.5">CGPA</th>
                  <th className="px-5 py-3.5">Readiness</th>
                  <th className="px-5 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {(data?.students ?? []).map((s: any) => (
                  <tr key={s.id}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold">{s.user?.fullName}</p>
                      <p className="font-mono text-xs text-silver">{s.registrationNumber}</p>
                    </td>
                    <td className="px-5 py-3.5">{s.department?.code}</td>
                    <td className="px-5 py-3.5 font-mono">{s.cgpa?.toFixed(2)}</td>
                    <td className="px-5 py-3.5 font-mono">{s.readinessScore}%</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={s.placementStatus} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
