import { prisma } from "./db";
import { logger } from "./logger";

export async function recordAuditLog(params: {
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        metadata: params.metadata ? JSON.stringify(params.metadata) : null,
        ipAddress: params.ipAddress ?? null,
      },
    });
    logger.info("audit.recorded", {
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? undefined,
      actorId: params.actorId ?? undefined,
    });
  } catch (err) {
    logger.error("audit.failed", {
      action: params.action,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
