"use client";

import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Calendar,
  Plus,
} from "lucide-react";
import { DashboardShell, type NavItem } from "@/components/dashboard/DashboardShell";
import { StatusBadge } from "@/components/ui/Badge";
import { formatDateTime } from "@/lib/utils";

const NAV: NavItem[] = [
  { id: "overview", label: "Alumni Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: "mentorship", label: "Mentorship Requests", icon: <Users className="h-4 w-4" /> },
  { id: "referrals", label: "Share Referral", icon: <Briefcase className="h-4 w-4" /> },
  { id: "events", label: "Community Events", icon: <Calendar className="h-4 w-4" /> },
];

export default function AlumniDashboardPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [user, setUser] = useState<any>(null);
  const [mentorships, setMentorships] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Referral job form
  const [refTitle, setRefTitle] = useState("");
  const [refLocation, setRefLocation] = useState("Bengaluru / Remote");
  const [refSkills, setRefSkills] = useState("TypeScript, React");
  const [refDesc, setRefDesc] = useState("");

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const loadAll = async () => {
    const [meRes, mRes, eRes] = await Promise.all([
      fetch("/api/auth/me"),
      fetch("/api/mentorship"),
      fetch("/api/events"),
    ]);
    if (meRes.ok) setUser((await meRes.json()).user);
    if (mRes.ok) setMentorships((await mRes.json()).requests ?? []);
    if (eRes.ok) setEvents((await eRes.json()).events ?? []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleMentorshipAction = async (id: string, status: "ACCEPTED" | "DECLINED") => {
    const res = await fetch("/api/mentorship", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id,
        status,
        responseNote: status === "ACCEPTED" ? "Happy to connect and guide you!" : "Unavailable this week.",
      }),
    });
    if (res.ok) {
      notify(`Mentorship request ${status.toLowerCase()}.`);
      loadAll();
    }
  };

  const handleShareReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `Alumni Referral: ${refTitle}`,
        type: "REFERRAL",
        workMode: "HYBRID",
        location: refLocation,
        salaryMin: 12,
        salaryMax: 18,
        salaryUnit: "LPA",
        minCgpa: 6.5,
        maxActiveBacklogs: 0,
        requiredSkills: refSkills,
        description: refDesc,
        responsibilities: "Collaborate with engineering mentors and contribute to core product delivery.",
        deadline: "2027-03-15",
        openings: 2,
        isReferral: true,
      }),
    });
    if (res.ok) {
      notify("Referral opportunity shared with eligible students.");
      setRefTitle("");
      setRefDesc("");
    }
  };

  const handleRegisterEvent = async (eventId: string) => {
    const res = await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "REGISTER", eventId }),
    });
    if (res.ok) {
      notify("Successfully registered for event.");
      loadAll();
    }
  };

  return (
    <DashboardShell
      role="ALUMNI"
      userName={user?.fullName ?? "Alumni"}
      userEmail={user?.email ?? ""}
      subtitle="Verified Mentorship & Referral Network"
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
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="surface-card p-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-silver">Pending Requests</p>
            <p className="mt-2 font-serif text-4xl font-semibold">
              {mentorships.filter((m) => m.status === "PENDING").length}
            </p>
          </div>
          <div className="surface-card p-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-silver">Active Mentees</p>
            <p className="mt-2 font-serif text-4xl font-semibold">
              {mentorships.filter((m) => m.status === "ACCEPTED").length}
            </p>
          </div>
          <div className="surface-card p-6">
            <p className="font-mono text-[11px] uppercase tracking-wider text-silver">Upcoming Events</p>
            <p className="mt-2 font-serif text-4xl font-semibold">{events.length}</p>
          </div>
        </div>
      )}

      {activeTab === "mentorship" && (
        <div className="space-y-4">
          {mentorships.length === 0 ? (
            <div className="surface-card p-10 text-center text-sm text-silver">
              No mentorship requests yet.
            </div>
          ) : (
            mentorships.map((m) => (
              <div key={m.id} className="surface-card p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h3 className="font-serif text-2xl font-medium">{m.topic}</h3>
                      <StatusBadge status={m.status} />
                    </div>
                    <p className="mt-1 text-sm text-silver">
                      From {m.student?.user?.fullName} · {m.student?.department?.code}
                    </p>
                    <p className="mt-3 max-w-2xl text-sm text-mutedwhite/80">{m.message}</p>
                  </div>
                  {m.status === "PENDING" && (
                    <div className="flex gap-2">
                      <button onClick={() => handleMentorshipAction(m.id, "ACCEPTED")} className="btn-primary">
                        Accept
                      </button>
                      <button onClick={() => handleMentorshipAction(m.id, "DECLINED")} className="btn-secondary">
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === "referrals" && (
        <form onSubmit={handleShareReferral} className="surface-card max-w-2xl space-y-4 p-6">
          <h2 className="font-serif text-2xl font-medium">Share an Alumni Referral Opportunity</h2>
          <div>
            <label className="label-field">Position Title</label>
            <input required value={refTitle} onChange={(e) => setRefTitle(e.target.value)} className="input-field" placeholder="Backend Engineer Intern" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label-field">Location</label>
              <input value={refLocation} onChange={(e) => setRefLocation(e.target.value)} className="input-field" />
            </div>
            <div>
              <label className="label-field">Required Skills</label>
              <input value={refSkills} onChange={(e) => setRefSkills(e.target.value)} className="input-field" />
            </div>
          </div>
          <div>
            <label className="label-field">Role Summary & Referral Notes</label>
            <textarea required rows={4} value={refDesc} onChange={(e) => setRefDesc(e.target.value)} className="input-field h-auto py-2.5" />
          </div>
          <button type="submit" className="btn-primary">
            <Plus className="h-4 w-4" />
            Publish Referral
          </button>
        </form>
      )}

      {activeTab === "events" && (
        <div className="grid gap-4 md:grid-cols-2">
          {events.map((ev) => (
            <div key={ev.id} className="surface-card flex flex-col justify-between p-6">
              <div>
                <div className="flex items-center justify-between">
                  <StatusBadge status={ev.category} />
                  <span className="font-mono text-xs text-silver">{ev.registrationCount} / {ev.capacity} registered</span>
                </div>
                <h3 className="mt-3 font-serif text-2xl font-medium">{ev.title}</h3>
                <p className="mt-1 text-xs text-silver">{formatDateTime(ev.eventDate)} · {ev.location}</p>
                <p className="mt-3 text-sm text-mutedwhite/75">{ev.description}</p>
              </div>
              <button
                disabled={ev.isRegistered}
                onClick={() => handleRegisterEvent(ev.id)}
                className={ev.isRegistered ? "btn-secondary mt-5 w-full" : "btn-primary mt-5 w-full"}
              >
                {ev.isRegistered ? "Registered" : "RSVP Now"}
              </button>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
