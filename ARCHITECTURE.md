# ALUMNEX — System Architecture

## 1. High-Level Layers

```
┌────────────────────────────────────────────────────────────────┐
│                        Next.js App Router                       │
│  Public Landing (/) · Auth (/login, /register) · 6 Dashboards   │
└───────────────────────────────┬────────────────────────────────┘
                                │
┌───────────────────────────────▼────────────────────────────────┐
│                   Edge Middleware (RBAC Guard)                  │
│  Verifies HTTP-only JWT cookie (`alumnex_session`) & role map   │
└───────────────────────────────┬────────────────────────────────┘
                                │
┌───────────────────────────────▼────────────────────────────────┐
│                   REST API Route Handlers                       │
│  Zod Validation · Ownership & Isolation Checks · Audit Logging  │
└───────────────────────────────┬────────────────────────────────┘
                                │
┌───────────────────────────────▼────────────────────────────────┐
│                  Domain Services (`src/lib/*`)                  │
│  eligibility.ts · auth.ts · audit.ts · notifications.ts         │
└───────────────────────────────┬────────────────────────────────┘
                                │
┌───────────────────────────────▼────────────────────────────────┐
│              Prisma ORM (SQLite dev / PostgreSQL 16)            │
│  30+ normalized entities · unique constraints · transactions    │
└────────────────────────────────────────────────────────────────┘
```

## 2. Role & Data Isolation Model

| Role | Scope / Isolation Boundary |
| --- | --- |
| `STUDENT` | Own profile, resumes, saved jobs, applications, mentorship requests |
| `RECRUITER` | Own `companyId` jobs, applicants, and interviews only |
| `ALUMNI` | Own mentorship requests, shared referrals, public/consent-gated directory |
| `COORDINATOR` | Own `departmentId` students, applications, and notices only |
| `TPO` | Institution-wide drives, approvals, verifications, analytics, CSV export |
| `SUPER_ADMIN` | Full platform user lifecycle, suspension, health, immutable audit logs |

## 3. Deterministic Eligibility Engine

Implemented in `src/lib/eligibility.ts`. Evaluates strictly in code (never delegated to AI):
1. Minimum CGPA threshold
2. Maximum active backlogs
3. Graduation year window
4. Allowed department list
5. Case-insensitive required skill matching
6. Optional institutional verification gate (`PENDING_VERIFICATION`)

Every evaluation persists a JSON snapshot of applied rules, failed criteria, and explanation in `EligibilityEvaluation`.

## 4. Mechanical 3D Intelligence Reactor

Implemented in `src/components/brand/EnergyCore.tsx` using Three.js:
- **Central Chamber:** Controlled GLSL plasma shader (`#7954D8` amethyst / `#A78BFA` electric violet) wrapped in a geodesic gold containment cage so geometry never blows out.
- **Machined Rings:** Counter-rotating 24-fin stator ring (`InstancedMesh`), 12-segment beveled outer titanium assembly (`ExtrudeGeometry`), and 6 radial clamp brackets with precision energy nodes.
- **Circuit Pathways:** Traveling GLSL pulse shader along 12 radial trace segments.
- **Accessibility & Performance:** Lazy-loaded via `next/dynamic`, DPR capped at `2`, full WebGL resource disposal on unmount, `prefers-reduced-motion` support, interactive click-to-expand telemetry panel, and static SVG fallback if WebGL is unavailable.
