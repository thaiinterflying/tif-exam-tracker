import "server-only";

import { cache } from "react";
import { eq } from "drizzle-orm";

import { systemSettings } from "@/db/schema";
import { db } from "@/lib/db";
import { env } from "@/lib/env";

export const STUDENT_PORTAL_SETTING_KEY = "feature.student_portal";
export const STUDENT_SUBMISSION_SETTING_KEY = "feature.student_submission";

/**
 * The database setting is authoritative. `STUDENT_PORTAL_ENABLED` is only the default
 * used when the setting row is absent, so an administrator can turn student access on or
 * off without a redeploy (DC-006). Read on the server for every request.
 */
export const isStudentPortalEnabled = cache(async (): Promise<boolean> => {
  const rows = await db
    .select({ value: systemSettings.value })
    .from(systemSettings)
    .where(eq(systemSettings.key, STUDENT_PORTAL_SETTING_KEY))
    .limit(1);

  const value = rows[0]?.value;
  return typeof value === "boolean" ? value : env.STUDENT_PORTAL_ENABLED;
});

/**
 * Self-submission is a separate switch from sign-in (DC-012). The database value is
 * authoritative; `STUDENT_SUBMISSION_ENABLED` only supplies the default before the first
 * administrator write. Read on the server for every request.
 */
export const isStudentSubmissionEnabled = cache(async (): Promise<boolean> => {
  const rows = await db
    .select({ value: systemSettings.value })
    .from(systemSettings)
    .where(eq(systemSettings.key, STUDENT_SUBMISSION_SETTING_KEY))
    .limit(1);

  const value = rows[0]?.value;
  return typeof value === "boolean" ? value : env.STUDENT_SUBMISSION_ENABLED;
});
