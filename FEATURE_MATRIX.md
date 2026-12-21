# ALUMNEX — Feature Matrix

Status legend:
- `NOT_STARTED`
- `IN_PROGRESS`
- `IMPLEMENTED`
- `TESTED`

| Module | Feature | Status | Notes |
| --- | --- | --- | --- |
| Brand & UI | Warm Ivory / Obsidian / Champagne Design System | IMPLEMENTED | Tailwind tokens, editorial serif + mono + sans |
| Brand & UI | Cinematic Homepage & Architectural Canvas | IMPLEMENTED | Framer Motion + reduced-motion-safe canvas |
| Auth & RBAC | JWT Sessions (`jose`), bcrypt Hashing, Middleware Guards | TESTED | Verified via Vitest unit tests |
| Auth & RBAC | 6 Isolated Roles (`STUDENT`, `RECRUITER`, `TPO`, `ALUMNI`, `COORDINATOR`, `SUPER_ADMIN`) | IMPLEMENTED | Server-side API & middleware guards |
| Database | Normalized 30+ Entity Prisma Schema + Synthetic Seed | IMPLEMENTED | SQLite dev database locally; Docker Compose PostgreSQL ready |
| Eligibility | Deterministic Rule Engine & Evaluation Audit Records | TESTED | Verified via Vitest unit tests |
| Student Portal | Opportunity Explorer, Filters, Save & Apply (Duplicate Prevention) | IMPLEMENTED | Live DB queries + `studentId_jobId` unique constraint |
| Student Portal | Application Tracker & Status Timeline + Withdraw | IMPLEMENTED | Persists `ApplicationStatusHistory` |
| Student Portal | Resume Studio (3 Templates, Live Preview, Versioning, Print PDF) | IMPLEMENTED | Browser print-to-PDF supported |
| Student Portal | Profile Editor & Readiness Score Calculation | IMPLEMENTED | Dynamic score recalculation on update |
| Recruiter ATS | Job Management (Create, Publish, Close) | IMPLEMENTED | Org-isolated via `companyId` |
| Recruiter ATS | Candidate Pipeline, Stage Updates & Interview Scheduler | IMPLEMENTED | Triggers persistent student notifications |
| Recruiter ATS | Conversion Funnel Chart (Recharts) | IMPLEMENTED | Live DB aggregation |
| Alumni Network | Consent-Based Directory & Mentorship Requests | IMPLEMENTED | Email hidden unless `showContact` is true |
| Alumni Network | Share Referrals & Community Event RSVPs | IMPLEMENTED | Unique event registration constraint |
| TPO Command | Overview KPIs & Department Readiness Chart | IMPLEMENTED | Live DB aggregation |
| TPO Command | Recruiter Approvals, Alumni Verification, Drives, CSV Export | IMPLEMENTED | `/api/tpo/export` streams real CSV |
| Coordinator | Strictly Department-Scoped Students, Applications & Notices | IMPLEMENTED | Scoped via session `departmentId` |
| Super Admin | User Activation/Suspension & Immutable Audit Logs | IMPLEMENTED | Every privileged action writes `AuditLog` |
| Messaging | Permission-Controlled Direct Conversations | IMPLEMENTED | `/api/messages` backed by Prisma |
| Notifications | Persistent Notification Centre + Unread Count + Mark All Read | IMPLEMENTED | Resend hook with structured dev logger fallback |
| DevOps | Dockerfile, Docker Compose (`postgres:16-alpine`), GitHub Actions CI | IMPLEMENTED | Local host lacks Docker/psql binaries |
| Testing | Vitest Unit Tests (Eligibility & Auth Security) | TESTED | Run via `npm test` |
| Testing | Playwright E2E Browser Automation | NOT_STARTED | Optional follow-up when browser binaries are installed |
