# ALUMNEX — Security Policy & Audit Summary

## Threat Model Overview

| Threat Actor / Vector | Mitigation Implemented |
| --- | --- |
| Brute-force login attempts | Sliding-window rate limiting on `POST /api/auth/login` (`12 req / min / IP`, HTTP `429` + `Retry-After`) |
| Cross-role / IDOR access | Server-side JWT verification (`jose`), Edge middleware route map, Prisma scoping by `userId`, `companyId`, and `departmentId` |
| Unauthorized interview enumeration | Fixed `GET /api/interviews` to reject non-authorized roles (`403`) and restrict `COORDINATOR` to their department |
| Cross-company interview tampering | Fixed `PATCH /api/interviews` to verify `recruiter.companyId === interview.application.job.companyId` |
| CSV formula injection (CWE-1236) | `safeCsvCell()` prefixes leading `=`, `+`, `-`, `@`, `\t`, `\r` in `/api/tpo/export` |
| Clickjacking, MIME sniffing, XSS | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `HSTS`, and `CSP` configured in `next.config.mjs` |
| Accidental secret exposure | `.gitignore` blocks `.env*` and `prisma/*.db`; CI enforces tracked-file secret check; `.env.example` holds placeholder names only |
| Supply-chain drift | `.github/dependabot.yml` enables weekly npm & GitHub Actions dependency updates; `npm audit` runs in CI |

## Production Environment Requirements

1. **Always set a strong random `AUTH_SECRET`** (32+ bytes via `openssl rand -base64 32`) in production hosting. Never reuse the development default.
2. **Use PostgreSQL 16+ over TLS** (`sslmode=require`) with a least-privilege database user.
3. **Replace in-memory rate limiter** (`src/lib/security.ts`) with Redis / Upstash when deploying multiple server instances.
4. **Keep `.env` out of Git history.** Note: this workspace is not yet initialized as a Git repository, so no public Git history exists yet to leak secrets.

## Known External Dependencies (Not Configured Locally)

- **Email Delivery:** Requires `RESEND_API_KEY` (falls back to structured server logs in local development).
- **External Object Storage / Malware Scanning:** Resume Studio currently stores structured JSON versions in Prisma; binary file uploads should use private S3/R2 buckets with signed download URLs.
- **Managed PostgreSQL / Hosting:** `docker` and `psql` are not installed on the local development host.

## Reporting a Vulnerability

Do not open public issues for security vulnerabilities. Report privately to the repository maintainer with steps to reproduce and affected endpoints.
