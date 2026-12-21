"use client";

import React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { ArrowRight, ArrowUpRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { AlumnexLogo, AlumnexEmblem } from "@/components/brand/AlumnexLogo";

const EnergyCore = dynamic(
  () => import("@/components/brand/EnergyCore").then((m) => m.EnergyCore),
  { ssr: false }
);

const CONTINUUM = [
  { id: "I", title: "Student", desc: "Verified dossier, skills matrix & Resume Studio" },
  { id: "II", title: "Graduate", desc: "Deterministic eligibility & placement drives" },
  { id: "III", title: "Professional", desc: "Structured hiring & multi-round interviews" },
  { id: "IV", title: "Alumni", desc: "Global consent-first community directory" },
  { id: "V", title: "Mentor", desc: "Sessions, referrals & institutional continuity" },
];

const WORKSPACES = [
  {
    index: "01",
    tag: "SCHOLARS",
    title: "Student Command Workspace",
    summary:
      "Career readiness telemetry, Resume Studio versioning, live eligibility checks, saved opportunities, and interactive application timelines.",
    features: [
      "Embedded 3D readiness core & placement journey tracker",
      "Search, filter, sort & expandable application timelines",
      "Three print-ready resume templates with version history",
    ],
  },
  {
    index: "02",
    tag: "EMPLOYERS",
    title: "Recruiter ATS Pipeline",
    summary:
      "Organization-isolated hiring operations with eligibility rule authoring, candidate stage transitions, interview scheduling, and funnel analytics.",
    features: [
      "Zero cross-company candidate data exposure",
      "Automated student notifications on interview & offer updates",
      "Live conversion funnel aggregated from database records",
    ],
  },
  {
    index: "03",
    tag: "GRADUATES",
    title: "Alumni Network & Mentorship",
    summary:
      "Return as a verified mentor. Accept mentorship sessions, publish referral roles, RSVP to conclaves, and protect personal contact consent.",
    features: [
      "Privacy-preserving directory with opt-in contact sharing",
      "Structured mentorship approvals & scheduling workflows",
      "Direct alumni referral pipeline into campus drives",
    ],
  },
];

const GOVERNANCE = [
  {
    idx: "04",
    title: "TPO Command Centre",
    desc: "Placement drives, recruiter approvals, alumni verification, department readiness analytics, and real CSV exports.",
  },
  {
    idx: "05",
    title: "Department Coordinator",
    desc: "Strictly department-scoped student monitoring, application oversight, and targeted notice publishing.",
  },
  {
    idx: "06",
    title: "Super Administrator",
    desc: "Institution governance, user suspension controls, system health status, and immutable audit logs.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen bg-midnight text-ivory">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-midnight/85 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-6 px-5 sm:px-8">
          <Link href="/" className="shrink-0 focus:outline-none" aria-label="ALUMNEX Home">
            <span className="hidden sm:inline-flex">
              <AlumnexLogo theme="dark" variant="horizontal" />
            </span>
            <span className="inline-flex sm:hidden">
              <AlumnexLogo theme="dark" variant="compact" />
            </span>
          </Link>

          <nav className="hidden items-center gap-9 text-sm font-medium text-mutedwhite/75 md:flex">
            <a href="#continuum" className="transition-colors hover:text-champagne">
              Continuum
            </a>
            <a href="#workspaces" className="transition-colors hover:text-champagne">
              Workspaces
            </a>
            <a href="#governance" className="transition-colors hover:text-champagne">
              Governance
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link href="/login" className="btn-ghost hidden sm:inline-flex">
              Sign In
            </Link>
            <Link href="/register" className="btn-primary px-5">
              Enter Platform
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Cinematic Hero with Signature 3D ALUMNEX Energy Core */}
      <section className="relative overflow-hidden border-b border-white/[0.08]">
        {/* Ambient radial depth */}
        <div className="pointer-events-none absolute right-[-8%] top-[-10%] h-[680px] w-[680px] rounded-full bg-core-radial blur-3xl" />
        <div className="pointer-events-none absolute inset-0 mx-auto max-w-7xl border-x border-white/[0.04]" />

        <div className="relative mx-auto grid min-h-[84vh] max-w-7xl items-center gap-8 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-12">
          <div className="relative z-10 lg:col-span-6">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="telemetry-chip"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              ALUMNEX · Intelligence Reactor Active
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08 }}
              className="mt-7 font-serif text-5xl font-medium leading-[1.02] tracking-[-0.015em] text-ivory sm:text-6xl lg:text-[74px]"
            >
              BEYOND CAMPUS.
              <br />
              <span className="text-champagne">BEYOND GRADUATION.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.16 }}
              className="mt-6 max-w-xl text-base leading-relaxed text-silver sm:text-lg"
            >
              A next-generation institutional ecosystem uniting scholars, recruiters, placement
              officers, department coordinators, and global alumni inside one precision-engineered,
              auditable platform.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.24 }}
              className="mt-9 flex flex-wrap items-center gap-4"
            >
              <Link href="/login" className="btn-primary h-12 px-7 text-sm">
                Launch Demo Workspaces
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/register" className="btn-secondary h-12 px-7 text-sm">
                Create Account
              </Link>
            </motion.div>

            <div className="mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-white/[0.08] pt-7">
              <div>
                <p className="font-serif text-3xl text-champagne">06</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-silver">
                  Isolated Roles
                </p>
              </div>
              <div>
                <p className="font-serif text-3xl text-ivory">100%</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-silver">
                  Rule-Audited
                </p>
              </div>
              <div>
                <p className="font-serif text-3xl text-ivory">30+</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-silver">
                  Data Entities
                </p>
              </div>
            </div>
          </div>

          {/* 3D ALUMNEX Energy Core Stage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.15 }}
            className="relative flex h-[380px] items-center justify-center sm:h-[480px] lg:col-span-6 lg:h-[560px]"
          >
            <EnergyCore
              size="hero"
              label="ALUMNEX Reactor · Click for Telemetry"
            />
          </motion.div>
        </div>
      </section>

      {/* Continuum Strip: Student -> Graduate -> Professional -> Alumni -> Mentor */}
      <section id="continuum" className="border-b border-white/[0.08] bg-graphite-950 py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-champagne">
                Lifecycle Architecture
              </p>
              <h2 className="mt-2 font-serif text-4xl font-medium text-ivory">
                One continuous arc from campus to global mentorship.
              </h2>
            </div>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-5">
            {CONTINUUM.map((stage, i) => (
              <motion.div
                key={stage.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.45, delay: i * 0.06 }}
                className="relative rounded-lg border border-white/[0.08] bg-obsidian p-5 transition-colors hover:border-champagne/35"
              >
                <span className="font-mono text-xs text-champagne">{stage.id}</span>
                <h3 className="mt-3 font-serif text-2xl font-medium text-ivory">{stage.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-silver">{stage.desc}</p>
                <div className="gold-hairline absolute bottom-0 left-0 right-0 h-px" />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Flagship Workspaces */}
      <section id="workspaces" className="mx-auto max-w-7xl px-5 py-24 sm:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-white/[0.08] pb-10 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-champagne">
              Enterprise Workspaces
            </p>
            <h2 className="mt-3 font-serif text-4xl font-medium leading-tight text-ivory sm:text-5xl">
              Precision tooling for every stakeholder.
            </h2>
          </div>
          <Link href="/login" className="btn-secondary">
            Explore Live Demo <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="divide-y divide-white/[0.08]">
          {WORKSPACES.map((ws) => (
            <div key={ws.index} className="group grid gap-8 py-12 lg:grid-cols-12">
              <div className="flex items-baseline gap-5 lg:col-span-5">
                <span className="font-serif text-4xl text-champagne">{ws.index}</span>
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-copper-light">
                    {ws.tag}
                  </span>
                  <h3 className="mt-1.5 font-serif text-3xl font-medium text-ivory transition-colors group-hover:text-champagne">
                    {ws.title}
                  </h3>
                </div>
              </div>
              <div className="lg:col-span-7">
                <p className="max-w-2xl text-base leading-relaxed text-mutedwhite/75">
                  {ws.summary}
                </p>
                <ul className="mt-5 space-y-2.5">
                  {ws.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-silver">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-champagne" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Institutional Governance */}
      <section id="governance" className="border-t border-white/[0.08] bg-graphite-950 py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-champagne">
              Institutional Governance
            </p>
            <h2 className="mt-3 font-serif text-4xl font-medium text-ivory sm:text-5xl">
              Strict oversight. Zero cross-role leakage.
            </h2>
          </div>

          <div className="mt-12 grid gap-5 lg:grid-cols-3">
            {GOVERNANCE.map((g) => (
              <div key={g.idx} className="surface-card-hover flex flex-col justify-between p-7">
                <div>
                  <span className="font-mono text-xs text-copper-light">{g.idx}</span>
                  <h3 className="mt-4 font-serif text-3xl font-medium text-ivory">{g.title}</h3>
                  <p className="mt-3 text-sm leading-relaxed text-silver">{g.desc}</p>
                </div>
                <div className="mt-8 border-t border-white/[0.08] pt-4 font-mono text-[10px] uppercase tracking-[0.14em] text-champagne/80">
                  Server-side RBAC enforced
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/[0.08] bg-midnight py-14">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-5 sm:px-8 md:flex-row md:items-center">
          <div>
            <AlumnexLogo theme="dark" variant="horizontal" />
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-silver">
              Beyond Campus. Beyond Graduation. All demonstration profiles, organizations,
              and placement records inside this environment are synthetic and fictional.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-7 text-sm font-medium text-silver">
            <Link href="/login" className="hover:text-champagne">Sign In</Link>
            <Link href="/register" className="hover:text-champagne">Register</Link>
            <Link href="/api/health" className="font-mono text-xs hover:text-champagne">API Health</Link>
            <span className="font-mono text-xs text-silver/60">© 2026 ALUMNEX</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
