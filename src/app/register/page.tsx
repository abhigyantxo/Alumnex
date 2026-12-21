"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { AlumnexLogo } from "@/components/brand/AlumnexLogo";

export default function RegisterPage() {
  const router = useRouter();
  const [role, setRole] = useState<"STUDENT" | "RECRUITER" | "ALUMNI">("STUDENT");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [departmentCode, setDepartmentCode] = useState("CSE");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [cgpa, setCgpa] = useState("8.0");
  const [graduationYear, setGraduationYear] = useState("2027");
  const [companyName, setCompanyName] = useState("");
  const [designation, setDesignation] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          fullName,
          email,
          password,
          departmentCode,
          registrationNumber: registrationNumber || undefined,
          cgpa: role === "STUDENT" ? Number(cgpa) : undefined,
          graduationYear: Number(graduationYear),
          companyName: role !== "STUDENT" ? companyName : undefined,
          designation: role !== "STUDENT" ? designation : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Registration failed.");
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
    <div className="min-h-screen bg-midnight px-4 py-12 text-ivory sm:px-6 lg:px-8">
      <div className="mx-auto max-w-xl">
        <div className="mb-8 flex items-center justify-between">
          <Link href="/">
            <AlumnexLogo theme="dark" variant="horizontal" />
          </Link>
          <Link href="/login" className="btn-ghost text-xs">
            Already registered? Sign In
          </Link>
        </div>

        <div className="surface-card p-8">
          <h1 className="font-serif text-3xl font-medium text-ivory">Create your ALUMNEX account</h1>
          <p className="mt-2 text-sm text-silver">
            Select your institutional role. Recruiter and alumni profiles undergo TPO verification.
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2">
            {(["STUDENT", "RECRUITER", "ALUMNI"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`h-11 rounded-md border font-mono text-xs font-semibold uppercase tracking-wider transition-all ${
                  role === r
                    ? "border-champagne bg-champagne text-midnight shadow-gold-sm"
                    : "border-white/[0.12] bg-graphite-850 text-mutedwhite hover:border-champagne/40"
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label-field">Full Name</label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="input-field"
                  placeholder="Aarav Kulkarni"
                />
              </div>
              <div>
                <label className="label-field">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field"
                  placeholder="name@example.edu"
                />
              </div>
            </div>

            <div>
              <label className="label-field">Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input-field"
                placeholder="Choose a strong password"
              />
            </div>

            {role !== "RECRUITER" && (
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="label-field">Department</label>
                  <select
                    value={departmentCode}
                    onChange={(e) => setDepartmentCode(e.target.value)}
                    className="input-field"
                  >
                    <option value="CSE">CSE</option>
                    <option value="DS">DS & AI</option>
                    <option value="ECE">ECE</option>
                    <option value="MECH">MECH</option>
                  </select>
                </div>
                <div>
                  <label className="label-field">Grad Year</label>
                  <input
                    type="number"
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    className="input-field"
                  />
                </div>
                {role === "STUDENT" && (
                  <div>
                    <label className="label-field">CGPA</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      max="10"
                      value={cgpa}
                      onChange={(e) => setCgpa(e.target.value)}
                      className="input-field"
                    />
                  </div>
                )}
              </div>
            )}

            {role === "STUDENT" && (
              <div>
                <label className="label-field">Registration Number (Optional)</label>
                <input
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  className="input-field"
                  placeholder="AUR2023CSE099"
                />
              </div>
            )}

            {role !== "STUDENT" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-field">Organization / Company</label>
                  <input
                    required
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="input-field"
                    placeholder="Northstar Systems"
                  />
                </div>
                <div>
                  <label className="label-field">Designation</label>
                  <input
                    required
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    className="input-field"
                    placeholder="Senior Engineer"
                  />
                </div>
              </div>
            )}

            {error && (
              <div className="rounded-md border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-200">
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Create Account
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
