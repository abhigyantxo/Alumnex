"use client";

import React, { useEffect, useState } from "react";
import { LayoutDashboard, Users, ScrollText, ShieldCheck } from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/utils";

const NAV: NavItem[] = [
  { id: "overview", label: "System Health", icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: "users", label: "User Management", icon: <Users className="h-4 w-4" /> },
  { id: "audit", label: "Audit Logs", icon: <ScrollText className="h-4 w-4" /> },
];

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [user, setUser] = useState<any>(null);
  const [data, setData] = useState<any>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadAll = async () => {
    const [meRes, ovRes] = await Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/admin/overview"),
    ]);
    if (meRes.ok) setUser((await meRes.json()).user);
    if (ovRes.ok) setData(await ovRes.json());
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleActive = async (targetId: string, nextActive: boolean) => {
    const res = await fetch("/api/admin/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: targetId, isActive: nextActive }),
    });
    if (res.ok) {
      setToast(`User account ${nextActive ? "activated" : "suspended"} and audited.`);
      setTimeout(() => setToast(null), 4000);
      loadAll();
    }
  };

  const sys = data?.system ?? {};

  return (
    <DashboardShell
      role="SUPER_ADMIN"
      userName={user?.fullName ?? "Super Admin"}
      userEmail={user?.email ?? ""}
      subtitle="Platform Governance & Audit"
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
          <div className="surface-card-dark flex items-center justify-between p-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-champagne">
                Institution Configuration
              </p>
              <h2 className="mt-1 font-serif text-3xl font-medium">
                {data?.institution?.name ?? "ALUMNEX Institution"}
              </h2>
              <p className="mt-1 text-sm text-ivory/65">
                {data?.institution?.location} · Domain: {data?.institution?.domain}
              </p>
            </div>
            <div className="inline-flex items-center gap-2 rounded-md border border-champagne/35 bg-titanium px-4 py-2 font-mono text-xs text-champagne">
              <ShieldCheck className="h-4 w-4 text-champagne" />
              {sys.status ?? "HEALTHY"}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Total Jobs", value: sys.totalJobs ?? 0 },
              { label: "Total Applications", value: sys.totalApplications ?? 0 },
              { label: "Mentorship Requests", value: sys.totalMentorships ?? 0 },
              { label: "Notifications Sent", value: sys.totalNotifications ?? 0 },
            ].map((s) => (
              <div key={s.label} className="surface-card p-5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-silver">{s.label}</p>
                <p className="mt-2 font-serif text-3xl font-semibold">{s.value}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "users" && (
        <div className="surface-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.08] bg-graphite-850 font-mono text-[11px] uppercase tracking-wider text-silver">
              <tr>
                <th className="px-5 py-3.5">User</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {(data?.users ?? []).map((u: any) => (
                <tr key={u.id}>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold">{u.fullName}</p>
                    <p className="text-xs text-silver">{u.email}</p>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs">{u.role}</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={u.isActive ? "ACTIVE" : "SUSPENDED"} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    {u.role !== "SUPER_ADMIN" && (
                      <button
                        onClick={() => toggleActive(u.id, !u.isActive)}
                        className="btn-secondary h-9 px-3 text-xs"
                      >
                        {u.isActive ? "Suspend" : "Activate"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "audit" && (
        <div className="surface-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.08] bg-graphite-850 font-mono text-[11px] uppercase tracking-wider text-silver">
              <tr>
                <th className="px-5 py-3.5">Action</th>
                <th className="px-5 py-3.5">Actor</th>
                <th className="px-5 py-3.5">Entity</th>
                <th className="px-5 py-3.5">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {(data?.auditLogs ?? []).map((log: any) => (
                <tr key={log.id}>
                  <td className="px-5 py-3 font-mono text-xs font-medium">{log.action}</td>
                  <td className="px-5 py-3 text-xs">{log.actor?.fullName ?? "System"}</td>
                  <td className="px-5 py-3 font-mono text-xs text-silver">{log.entityType}</td>
                  <td className="px-5 py-3 font-mono text-xs text-silver">{formatDateTime(log.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardShell>
  );
}
