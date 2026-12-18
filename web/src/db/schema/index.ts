import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  customType,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";

const citext = customType<{ data: string }>({
  dataType() {
    return "citext";
  },
});

export const userRole = pgEnum("user_role", ["admin", "staff", "student"]);
export const studentStatus = pgEnum("student_status", ["active", "archived"]);
export const attemptResult = pgEnum("attempt_result", ["pass", "fail"]);
export const attemptStatus = pgEnum("attempt_status", [
  "awaiting_verification",
  "verified",
  "returned",
]);
export const revisionAction = pgEnum("revision_action", ["returned", "resubmitted", "reopened"]);
export const notificationType = pgEnum("notification_type", [
  "result_returned",
  "account_created",
  "password_reset",
  "account_role_changed",
  "account_deactivated",
  "system",
]);
export const notificationChannel = pgEnum("notification_channel", ["in_app", "email"]);
export const deliveryStatus = pgEnum("delivery_status", [
  "pending",
  "delivered",
  "sent",
  "failed",
  "skipped",
  "not_configured",
]);

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
};

export const trainingCourses = pgTable("training_courses", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  ...timestamps,
});

export const examCategories = pgTable("exam_categories", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  sourceReference: text("source_reference"),
  ...timestamps,
});

export const students = pgTable(
  "students",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentNumber: citext("student_number").notNull().unique(),
    fullName: text("full_name").notNull(),
    email: citext("email").notNull().unique(),
    courseCode: text("course_code")
      .notNull()
      .references(() => trainingCourses.code, { onDelete: "restrict", onUpdate: "cascade" }),
    aspeqUsername: text("aspeq_username"),
    status: studentStatus("status").notNull().default("active"),
    archivedAt: timestamp("archived_at", { withTimezone: true }),
    createdBy: uuid("created_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    updatedBy: uuid("updated_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (table) => [
    index("students_status_idx").on(table.status),
    index("students_course_idx").on(table.courseCode),
    check(
      "students_archive_check",
      sql`(${table.status} = 'archived' and ${table.archivedAt} is not null) or (${table.status} = 'active' and ${table.archivedAt} is null)`,
    ),
  ],
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    email: citext("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull().default("staff"),
    isActive: boolean("is_active").notNull().default(true),
    mustChangePassword: boolean("must_change_password").notNull().default(true),
    studentId: uuid("student_id").references(() => students.id, { onDelete: "restrict" }),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
    createdBy: uuid("created_by").references((): AnyPgColumn => users.id, {
      onDelete: "set null",
    }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("users_student_id_unique")
      .on(table.studentId)
      .where(sql`${table.studentId} is not null`),
    index("users_role_idx").on(table.role),
    index("users_active_idx").on(table.isActive),
    check(
      "users_student_role_check",
      sql`(${table.role} = 'student' and ${table.studentId} is not null) or (${table.role} <> 'student' and ${table.studentId} is null)`,
    ),
  ],
);

export const subjects = pgTable(
  "subjects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    categoryCode: text("category_code")
      .notNull()
      .references(() => examCategories.code, { onDelete: "restrict" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    isActive: boolean("is_active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    unique("subjects_category_code_key").on(table.categoryCode, table.code),
    unique("subjects_id_category_key").on(table.id, table.categoryCode),
    index("subjects_category_sort_idx").on(table.categoryCode, table.sortOrder),
  ],
);

export const studentExamTypes = pgTable(
  "student_exam_types",
  {
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "restrict" }),
    categoryCode: text("category_code")
      .notNull()
      .references(() => examCategories.code, { onDelete: "restrict" }),
    assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
    assignedBy: uuid("assigned_by").references(() => users.id, { onDelete: "set null" }),
  },
  (table) => [
    primaryKey({ columns: [table.studentId, table.categoryCode] }),
    index("student_exam_types_category_idx").on(table.categoryCode),
  ],
);

export const examAttempts = pgTable(
  "exam_attempts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    studentId: uuid("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "restrict" }),
    categoryCode: text("category_code")
      .notNull()
      .references(() => examCategories.code, { onDelete: "restrict" }),
    subjectId: uuid("subject_id").notNull(),
    examDate: date("exam_date", { mode: "string" }).notNull(),
    attemptNo: smallint("attempt_no").notNull(),
    result: attemptResult("result").notNull(),
    score: numeric("score", { precision: 5, scale: 2, mode: "number" }),
    status: attemptStatus("status").notNull().default("awaiting_verification"),
    reviewNote: text("review_note"),
    submittedBy: uuid("submitted_by").references(() => users.id, { onDelete: "set null" }),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    studentNote: text("student_note"),
    resubmittedAt: timestamp("resubmitted_at", { withTimezone: true }),
    documentVerified: boolean("document_verified").notNull().default(false),
    documentVerifiedBy: uuid("document_verified_by").references(() => users.id, {
      onDelete: "set null",
    }),
    documentVerifiedAt: timestamp("document_verified_at", { withTimezone: true }),
    documentChecks: jsonb("document_checks").$type<Record<string, boolean>>(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    deletedBy: uuid("deleted_by").references(() => users.id, { onDelete: "restrict" }),
    deletionReason: text("deletion_reason"),
    version: integer("version").notNull().default(1),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("exam_attempts_active_identity_key").on(
      table.studentId,
      table.categoryCode,
      table.subjectId,
      table.attemptNo,
    ).where(sql`${table.deletedAt} is null`),
    check("exam_attempts_deletion_metadata_check", sql`(
      (${table.deletedAt} is null and ${table.deletedBy} is null and ${table.deletionReason} is null)
      or (${table.deletedAt} is not null and ${table.deletedBy} is not null
        and ${table.deletionReason} is not null and length(btrim(${table.deletionReason})) between 1 and 1000)
    )`),
    index("exam_attempts_deleted_at_idx").on(table.deletedAt).where(sql`${table.deletedAt} is not null`),
    index("exam_attempts_deleted_by_idx").on(table.deletedBy),
    foreignKey({
      columns: [table.subjectId, table.categoryCode],
      foreignColumns: [subjects.id, subjects.categoryCode],
      name: "exam_attempts_subject_category_fkey",
    }).onDelete("restrict"),
    check("exam_attempts_attempt_no_check", sql`${table.attemptNo} between 1 and 99`),
    check(
      "exam_attempts_score_check",
      sql`${table.score} is null or (${table.score} >= 0 and ${table.score} <= 100)`,
    ),
    index("exam_attempts_student_category_date_idx").on(
      table.studentId,
      table.categoryCode,
      table.examDate,
    ),
    index("exam_attempts_status_submitted_idx").on(table.status, table.submittedAt),
    index("exam_attempts_exam_date_idx").on(table.examDate),
    index("exam_attempts_subject_idx").on(table.subjectId),
  ],
);

export const resultSlips = pgTable(
  "result_slips",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "restrict" }),
    revisionNo: integer("revision_no").notNull().default(1),
    storageKey: text("storage_key").notNull().unique(),
    originalFilename: text("original_filename").notNull(),
    mimeType: text("mime_type").notNull(),
    sizeBytes: bigint("size_bytes", { mode: "number" }).notNull(),
    checksumSha256: text("checksum_sha256").notNull(),
    uploadedBy: uuid("uploaded_by").references(() => users.id, { onDelete: "set null" }),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
    isCurrent: boolean("is_current").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("result_slips_attempt_revision_key").on(table.attemptId, table.revisionNo),
    uniqueIndex("result_slips_one_current_key")
      .on(table.attemptId)
      .where(sql`${table.isCurrent}`),
    check(
      "result_slips_size_check",
      sql`${table.sizeBytes} > 0 and ${table.sizeBytes} <= 10485760`,
    ),
    index("result_slips_attempt_idx").on(table.attemptId, table.revisionNo),
  ],
);

export const attemptRevisions = pgTable(
  "attempt_revisions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    attemptId: uuid("attempt_id")
      .notNull()
      .references(() => examAttempts.id, { onDelete: "restrict" }),
    revisionNo: integer("revision_no").notNull(),
    snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
    previousSlipId: uuid("previous_slip_id").references(() => resultSlips.id, {
      onDelete: "set null",
    }),
    action: revisionAction("action").notNull(),
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    actorRole: text("actor_role").notNull(),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    unique("attempt_revisions_attempt_revision_key").on(table.attemptId, table.revisionNo),
    index("attempt_revisions_attempt_created_idx").on(table.attemptId, table.createdAt),
  ],
);

export const auditLog = pgTable(
  "audit_log",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    requestId: text("request_id").notNull(),
    actorUserId: uuid("actor_user_id"),
    actorEmail: text("actor_email"),
    actorRole: text("actor_role"),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    summary: text("summary").notNull(),
    before: jsonb("before").$type<Record<string, unknown>>(),
    after: jsonb("after").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_log_created_idx").on(table.createdAt),
    index("audit_log_actor_idx").on(table.actorUserId),
    index("audit_log_entity_idx").on(table.entityType, table.entityId),
    index("audit_log_action_idx").on(table.action),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    type: notificationType("type").notNull(),
    channel: notificationChannel("channel").notNull().default("in_app"),
    recipientUserId: uuid("recipient_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    studentId: uuid("student_id").references(() => students.id, { onDelete: "restrict" }),
    attemptId: uuid("attempt_id").references(() => examAttempts.id, { onDelete: "restrict" }),
    toEmail: citext("to_email"),
    subject: text("subject").notNull(),
    body: text("body").notNull(),
    deliveryStatus: deliveryStatus("delivery_status").notNull().default("pending"),
    error: text("error"),
    readAt: timestamp("read_at", { withTimezone: true }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("notifications_recipient_read_idx").on(table.recipientUserId, table.readAt),
    index("notifications_student_created_idx").on(table.studentId, table.createdAt),
    index("notifications_attempt_idx").on(table.attemptId),
    index("notifications_delivery_idx").on(table.deliveryStatus),
    check(
      "notifications_recipient_check",
      sql`${table.recipientUserId} is not null or ${table.studentId} is not null or ${table.toEmail} is not null`,
    ),
  ],
);

export const systemSettings = pgTable("system_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedBy: uuid("updated_by").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const rateLimitEvents = pgTable(
  "rate_limit_events",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    bucket: text("bucket").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("rate_limit_events_bucket_time_idx").on(table.bucket, table.occurredAt)],
);
