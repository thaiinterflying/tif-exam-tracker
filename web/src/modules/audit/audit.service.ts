import { createHash } from "node:crypto";

import { and, count, desc, eq, gte, ilike, lte, type SQL } from "drizzle-orm";

import { auditLog, users } from "@/db/schema";
import { db } from "@/lib/db";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type AuditInput = {
  requestId: string;
  actorUserId?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
};

/**
 * Writes an audit row inside the caller's transaction (BR-039). The actor email is stored
 * hashed where it is only used for correlation; the display value is never required for
 * the audit page, which reads the user table.
 */
export async function writeAudit(tx: Transaction, input: AuditInput): Promise<void> {
  await tx.insert(auditLog).values({
    requestId: input.requestId,
    actorUserId: input.actorUserId ?? null,
    actorEmail: input.actorEmail ?? null,
    actorRole: input.actorRole ?? null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    summary: input.summary,
    before: input.before ?? null,
    after: input.after ?? null,
  });
}

/** Audit write that is not part of a mutation transaction (for audited exports). */
export async function writeAuditDirect(input: AuditInput): Promise<void> {
  await db.insert(auditLog).values({
    requestId: input.requestId,
    actorUserId: input.actorUserId ?? null,
    actorEmail: input.actorEmail ?? null,
    actorRole: input.actorRole ?? null,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    summary: input.summary,
    before: input.before ?? null,
    after: input.after ?? null,
  });
}

/** Opaque, non-reversible correlation value for a log field (BR-056). */
export function hashForAudit(value: string): string {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex").slice(0, 32);
}

export type AuditQuery = {
  page: number;
  pageSize: number;
  actorUserId?: string;
  entityType?: string;
  entityId?: string;
  action?: string;
  query?: string;
  from?: string;
  to?: string;
};

export async function listAuditEntries(query: AuditQuery) {
  const conditions: SQL[] = [];

  if (query.actorUserId) conditions.push(eq(auditLog.actorUserId, query.actorUserId));
  if (query.entityType) conditions.push(eq(auditLog.entityType, query.entityType));
  if (query.entityId) conditions.push(eq(auditLog.entityId, query.entityId));
  if (query.action) conditions.push(eq(auditLog.action, query.action));
  if (query.from) conditions.push(gte(auditLog.createdAt, new Date(`${query.from}T00:00:00+07:00`)));
  if (query.to) conditions.push(lte(auditLog.createdAt, new Date(`${query.to}T23:59:59.999+07:00`)));
  if (query.query && query.query.trim().length >= 2) {
    conditions.push(ilike(auditLog.summary, `%${query.query.trim()}%`));
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const offset = (query.page - 1) * query.pageSize;

  const rows = await db
    .select({
      id: auditLog.id,
      requestId: auditLog.requestId,
      actorUserId: auditLog.actorUserId,
      actorRole: auditLog.actorRole,
      action: auditLog.action,
      entityType: auditLog.entityType,
      entityId: auditLog.entityId,
      summary: auditLog.summary,
      before: auditLog.before,
      after: auditLog.after,
      createdAt: auditLog.createdAt,
      actorName: users.name,
    })
    .from(auditLog)
    .leftJoin(users, eq(users.id, auditLog.actorUserId))
    .where(where)
    .orderBy(desc(auditLog.createdAt), desc(auditLog.id))
    .limit(query.pageSize)
    .offset(offset);

  const totalRows = await db.select({ value: count() }).from(auditLog).where(where);

  return { rows, total: Number(totalRows[0]?.value ?? 0) };
}
