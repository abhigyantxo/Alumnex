# ALUMNEX — Backup, Disaster Recovery & Rollback Guide

## Recovery Objectives (Recommended Targets)

| Tier | RPO (Max Data Loss) | RTO (Max Downtime) |
| --- | --- | --- |
| Local / Development | Manual snapshot | < 5 min |
| Production (Managed PostgreSQL) | ≤ 15 min (WAL/PITR) or 24 hr daily dump | ≤ 30 min |

## 1. PostgreSQL Backup (Production)

```bash
# Encrypted compressed logical dump (store off-site, NEVER commit to Git)
pg_dump --format=custom --no-owner --no-privileges "$DATABASE_URL" -f "alumnex-$(date +%Y%m%d-%H%M).dump"
```

## 2. PostgreSQL Restore & Integrity Test

```bash
# Restore into an isolated staging database first to verify integrity
pg_restore --clean --if-exists --no-owner -d "$STAGING_DATABASE_URL" alumnex-YYYYMMDD-HHMM.dump
psql "$STAGING_DATABASE_URL" -c "SELECT count(*) FROM \"User\"; SELECT count(*) FROM \"Application\";"
```

## 3. Local SQLite Snapshot (Dev Only)

```bash
cp prisma/dev.db prisma/dev.db.bak-$(date +%Y%m%d)
```

## 4. Application Rollback Procedure

1. Identify the last known-good Git commit or container image tag.
2. Redeploy that immutable artifact via your hosting provider or Docker Compose (`docker compose up -d --no-build`).
3. Verify `GET /api/health` returns HTTP `200` with `{"status":"ok","database":"connected"}`.
4. Review `AuditLog` entries for any affected privileged operations during the incident window.

> **Honest Verification Note:** Automated cloud backups and remote PITR restoration are **not** active until connected to a managed PostgreSQL provider.
