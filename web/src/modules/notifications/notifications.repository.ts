import { and, count, desc, eq, isNull, type SQL } from "drizzle-orm";

import { examAttempts, notifications, students, subjects } from "@/db/schema";
import { db } from "@/lib/db";

export const NOTIFICATION_PAGE_SIZE = 25;

export type NotificationRow = {
  id: string;
  type: string;
  channel: string;
  subject: string;
  body: string;
  deliveryStatus: string;
  readAt: Date | null;
  createdAt: Date;
  studentName: string | null;
  studentNumber: string | null;
  attemptId: string | null;
  attemptCategory: string | null;
  attemptStatus: (typeof examAttempts.$inferSelect)["status"] | null;
  attemptSubject: string | null;
};

const notificationSelect = {
  id: notifications.id,
  type: notifications.type,
  channel: notifications.channel,
  subject: notifications.subject,
  body: notifications.body,
  deliveryStatus: notifications.deliveryStatus,
  readAt: notifications.readAt,
  createdAt: notifications.createdAt,
  studentName: students.fullName,
  studentNumber: students.studentNumber,
  attemptId: notifications.attemptId,
  attemptCategory: examAttempts.categoryCode,
  attemptStatus: examAttempts.status,
  attemptSubject: subjects.code,
};

function baseQuery() {
  return db
    .select(notificationSelect)
    .from(notifications)
    .leftJoin(students, eq(students.id, notifications.studentId))
    .leftJoin(examAttempts, eq(examAttempts.id, notifications.attemptId))
    .leftJoin(subjects, eq(subjects.id, examAttempts.subjectId));
}

export async function listOwnNotifications(
  userId: string,
  unreadOnly: boolean,
  page: number,
): Promise<{ rows: NotificationRow[]; total: number }> {
  const conditions: SQL[] = [eq(notifications.recipientUserId, userId), isNull(examAttempts.deletedAt)];
  if (unreadOnly) conditions.push(isNull(notifications.readAt));
  const where = and(...conditions);

  const rows = await baseQuery()
    .where(where)
    .orderBy(desc(notifications.createdAt))
    .limit(NOTIFICATION_PAGE_SIZE)
    .offset((page - 1) * NOTIFICATION_PAGE_SIZE);

  const totals = await db.select({ value: count() }).from(notifications).leftJoin(examAttempts, eq(examAttempts.id, notifications.attemptId)).where(where);

  return { rows, total: Number(totals[0]?.value ?? 0) };
}

export async function countUnreadOwn(userId: string): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(notifications)
    .leftJoin(examAttempts, eq(examAttempts.id, notifications.attemptId))
    .where(and(eq(notifications.recipientUserId, userId), isNull(notifications.readAt), isNull(examAttempts.deletedAt)));

  return Number(rows[0]?.value ?? 0);
}

export async function listOutbox(
  unreadOnly: boolean,
  page: number,
): Promise<{ rows: NotificationRow[]; total: number }> {
  const where = and(isNull(examAttempts.deletedAt), unreadOnly ? isNull(notifications.readAt) : undefined);

  const rows = await baseQuery()
    .where(where)
    .orderBy(desc(notifications.createdAt))
    .limit(NOTIFICATION_PAGE_SIZE)
    .offset((page - 1) * NOTIFICATION_PAGE_SIZE);

  const totals = await db.select({ value: count() }).from(notifications).leftJoin(examAttempts, eq(examAttempts.id, notifications.attemptId)).where(where);

  return { rows, total: Number(totals[0]?.value ?? 0) };
}

export async function markOwnNotificationRead(
  notificationId: string,
  userId: string,
): Promise<boolean> {
  const updated = await db
    .update(notifications)
    .set({ readAt: new Date() })
    .where(and(eq(notifications.id, notificationId), eq(notifications.recipientUserId, userId)))
    .returning({ id: notifications.id });

  return updated.length > 0;
}
