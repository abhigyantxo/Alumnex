# ALUMNEX

**Beyond Campus. Beyond Graduation.**

ALUMNEX is a full-stack University Career, Placement & Alumni Management Platform engineered with Next.js App Router, TypeScript, Tailwind CSS, Prisma ORM, Three.js (custom GLSL shaders), Zod, Recharts, and Framer Motion.

---

## Problem & Solution

Campus placement workflows are frequently fragmented across spreadsheets, email chains, and disconnected job boards — leading to eligibility disputes, stale candidate statuses, and lost alumni connections after graduation.

**ALUMNEX** consolidates the entire student-to-alumni lifecycle into one role-isolated platform:

- **Deterministic Eligibility Engine** — evaluates CGPA, active backlogs, cohort year, allowed departments, required skills, and institutional verification with immutable audit snapshots.
- **Six Isolated Role Workspaces** — Student, Recruiter, Alumni, Department Coordinator, TPO / Placement Officer, and Super Administrator.
- **Mechanical 3D Intelligence Reactor** — custom Three.js WebGL centerpiece (`src/components/brand/EnergyCore.tsx`) combining dark-titanium machined geometry, instanced stator fins, radial clamp brackets, animated GLSL circuit pathways, and a controlled amethyst-violet plasma chamber.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| Frontend | Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS |
| 3D & Motion | Three.js, Custom GLSL Shaders, Framer Motion, Recharts |
| Backend | Next.js Route Handlers (REST), Prisma ORM, Zod Validation |
| Auth & Security | HTTP-only signed JWT (`jose`), `bcryptjs` hashing, middleware & API RBAC |
| Database | SQLite (`file:./dev.db`) locally; PostgreSQL 16 ready via Docker Compose |
| Testing & CI | Vitest, GitHub Actions |

---

## Design System

| Token | Hex | Usage |
| --- | --- | --- |
| Obsidian | `#101114` | Primary canvas & background |
| Graphite | `#20232A` | Elevated surfaces & interactive panels |
| Deep Titanium | `#292B32` | Controls, structural rings, secondary buttons |
| Amethyst | `#7954D8` | Reactor plasma chamber & intelligence states |
| Electric Violet | `#A78BFA` | Active navigation indicators & telemetry highlights |
| Champagne Gold | `#D9AD62` | Primary CTAs, metallic trims & premium accents |
| Warm Ivory | `#F1EEE6` | Primary headings & high-contrast typography |
| Silver | `#858B9A` | Secondary text & metadata |

---

## Getting Started

### Prerequisites
- Node.js 20+ (tested on Node 24)
- npm 10+

### Installation & Local Setup

```bash
git clone <your-repo-url>
cd alumnex
cp .env.example .env
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Production Build

```bash
npm run typecheck
npm test
npm run build
npm run start
```

### Docker Compose (PostgreSQL 16)

```bash
docker compose up --build -d
```

---

## Fictional Demonstration Accounts

All seeded accounts are **completely fictional** and exist solely for local demonstration and evaluation.

Shared demo password: **`Alumnex@2026`**

| Role | Email | Workspace Route |
| --- | --- | --- |
| Student | `student@alumnex.edu` | `/dashboard/student` |
| Recruiter | `recruiter@alumnex.edu` | `/dashboard/recruiter` |
| Placement Officer (TPO) | `tpo@alumnex.edu` | `/dashboard/tpo` |
| Alumni | `alumni@alumnex.edu` | `/dashboard/alumni` |
| Dept. Coordinator | `coordinator@alumnex.edu` | `/dashboard/coordinator` |
| Super Administrator | `admin@alumnex.edu` | `/dashboard/admin` |

---

## Known Limitations & Future Improvements

- **Email Delivery:** Uses a structured development fallback logger when `RESEND_API_KEY` is not set.
- **Local Database Engine:** Defaults to SQLite (`file:./dev.db`) for zero-dependency local setup; switch datasource to PostgreSQL with `docker-compose.yml` for multi-instance production deployments.
- **Resume Export:** Print-ready PDF export uses browser print styling; server-side headless PDF rendering can be added in a future release.
- **E2E Suite:** Unit tests cover eligibility logic and auth cryptography via Vitest; Playwright browser tests can be expanded in CI.

See [ARCHITECTURE.md](./ARCHITECTURE.md) and [FEATURE_MATRIX.md](./FEATURE_MATRIX.md) for deep technical details.
