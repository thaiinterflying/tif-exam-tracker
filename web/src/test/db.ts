import { sql } from "@/lib/db";

/** Truncates every application table and restarts identities. Test-only. */
export async function resetDatabase(): Promise<void> {
  await sql`
    TRUNCATE TABLE
      audit_log,
      attempt_revisions,
      result_slips,
      exam_attempts,
      notifications,
      student_exam_types,
      students,
      users,
      rate_limit_events,
      subjects,
      exam_categories,
      training_courses,
      system_settings
    RESTART IDENTITY CASCADE
  `;
}

export async function closeDatabase(): Promise<void> {
  await sql.end({ timeout: 5 });
}
