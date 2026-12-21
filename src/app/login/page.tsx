"use client";

import React, { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, ShieldCheck } from "lucide-react";
import { AlumnexLogo } from "@/components/brand/AlumnexLogo";

const EnergyCore = dynamic(
  () => import("@/components/brand/EnergyCore").then((m) => m.EnergyCore),
  { ssr: false }
);

const DEMO_ACCOUNTS = [
  { role: "Student", email: "student@alumnex.edu", desc: "Ananya Verma · CSE 2027" },
  { role: "Recruiter", email: "recruiter@alumnex.edu", desc: "Priya Krishnan · Northstar" },
  { role: "Placement Officer", email: "tpo@alumnex.edu", desc: "Dr. Kavita Sharma · TPO" },
  { role: "Alumni", email: "alumni@alumnex.edu", desc: "Raghavendra Joshi · Staff SWE" },
  { role: "Dept. Coordinator", email: "coordinator@alumnex.edu", desc: "Prof. Rohan Iyer · CSE" },
  { role: "Super Admin", email: "admin@alumnex.edu", desc: "Vikramaditya Menon · Admin" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("student@alumnex.edu");
  const [password, setPassword] = useState("Alumnex@2026");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Sign in failed.");
        return;
      }
      router.push(data.redirectTo ?? "/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-midnight text-ivory lg:grid-cols-12">
      {/* Left holographic brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden border-r border-white/[0.08] bg-graphite-950 p-12 lg:col-span-5 lg:flex">
        <Link href="/" className="relative z-10">
          <AlumnexLogo theme="dark" variant="horizontal" />
        </Link>

        <div className="relative flex h-72 items-center justify-center">
          <EnergyCore size="compact" />
        </div>

        <div className="relative z-10">
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-champagne">
            Institutional Access
          </p>
          <h1 className="mt-3 font-serif text-4xl font-medium leading-tight text-ivory">
            One core for campus careers and lifelong mentorship.
          </h1>
          <div className="mt-5 inline-flex items-center gap-2 text-xs text-silver">
            <ShieldCheck className="h-4 w-4 text-champagne" />
            Demo password: <code className="font-mono text-champagne">Alumnex@2026</code>
          </div>
        </div>
      </div>

      {/* Right form */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12 lg:col-span-7 lg:px-20">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link href="/">
              <AlumnexLogo theme="dark" variant="compact" />
            </Link>
          </div>

          <h2 className="font-serif text-4xl font-medium text-ivory">Sign in to ALUMNEX</h2>
          <p className="mt-2 text-sm text-silver">
            Enter your credentials or select a fictional demo role below.
          </p>

          <form onSubmit={handleSubmit} className="mt-7 space-y-5">
            <div>
              <label htmlFor="email" className="label-field">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="input-field"
                placeholder="name@alumnex.edu"
              />
            </div>

            <div>
              <label htmlFor="password" className="label-field">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="••••••••"
              />
            </div>

            {error && (
              <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-200">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Sign In
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-silver">
            New to ALUMNEX?{" "}
            <Link href="/register" className="font-medium text-champagne underline underline-offset-4">
              Create an account
            </Link>
          </p>

          <div className="mt-8 border-t border-white/[0.08] pt-6">
            <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.14em] text-silver">
              Fictional Demo Accounts (Click to Autofill)
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  onClick={() => {
                    setEmail(acct.email);
                    setPassword("Alumnex@2026");
                    setError("");
                  }}
                  className="rounded-md border border-white/10 bg-obsidian px-3.5 py-2.5 text-left transition-all hover:border-champagne/45 hover:bg-graphite"
                >
                  <p className="text-xs font-semibold text-ivory">{acct.role}</p>
                  <p className="mt-0.5 truncate text-[11px] text-silver">{acct.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
