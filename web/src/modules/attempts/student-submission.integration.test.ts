import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { auditLog, systemSettings } from "@/db/schema";
import { db } from "@/lib/db";
import type { SessionUser } from "@/modules/auth/guards";
import { setStudentSubmissionEnabled } from "@/modules/student-portal/portal-accounts.service";
import { STUDENT_SUBMISSION_SETTING_KEY } from "@/modules/student-portal/portal-settings";
import { closeDatabase, resetDatabase } from "@/test/db";
import {
  createStudentFixture,
  createStudentUserFixture,
  createUserFixture,
  seedLookups,
  subjectId,
} from "@/test/fixtures";

import { createOwnAttempt, resolveOwnStudent } from "./attempts.service";

beforeEach(async () => {
  await resetDatabase();
  await seedLookups();
});

afterAll(async () => {
  await closeDatabase();
});

describe("student self-submission integration (REQ-046, BR-059)", () => {
  it("resolves only the student linked to the signed-in account", async () => {
    const other = await createStudentFixture(["CPL(A)"]);
    const linked = await createStudentFixture(["CPL(A)"]);
    const actor = await createStudentUserFixture(linked.id);

    const student = await resolveOwnStudent(actor);

    expect(student.studentNumber).toBe(linked.studentNumber);
    expect(student.studentNumber).not.toBe(other.studentNumber);
  });

  it("rejects a staff account and a student account without a link", async () => {
    const staff = await createUserFixture("staff");
    await expect(resolveOwnStudent(staff)).rejects.toMatchObject({ code: "FORBIDDEN" });

    const unlinked: SessionUser = {
      id: crypto.randomUUID(),
      email: "unlinked@tif.ac.th",
      name: "Unlinked Student",
      role: "student",
      mustChangePassword: false,
      isActive: true,
      studentId: null,
    };

    await expect(resolveOwnStudent(unlinked)).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("rejects a student who must change the temporary password", async () => {
    const linked = await createStudentFixture(["CPL(A)"]);
    const actor = await createStudentUserFixture(linked.id);
    const locked: SessionUser = { ...actor, mustChangePassword: true };

    await expect(
      createOwnAttempt(
        {
          categoryCode: "CPL(A)",
          subjectId: await subjectId(),
          examDate: "2026-10-20",
          attemptNo: 1,
          result: "pass",
          uploadPath: `quarantine/${locked.id}/${crypto.randomUUID()}`,
          uploadFilename: "slip.png",
          uploadMimeType: "image/png",
          uploadSize: 1024,
        },
        locked,
        "req-forced-password",
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("persists the self-submission switch and writes an audit row", async () => {
    const admin = await createUserFixture("admin");

    await setStudentSubmissionEnabled(true, admin, "req-submission-toggle");

    const setting = await db
      .select()
      .from(systemSettings)
      .where(eq(systemSettings.key, STUDENT_SUBMISSION_SETTING_KEY));
    expect(setting[0]?.value).toBe(true);

    const audit = await db
      .select()
      .from(auditLog)
      .where(eq(auditLog.action, "settings.student_submission_changed"));
    expect(audit).toHaveLength(1);
    expect(audit[0]?.actorRole).toBe("admin");
    expect(audit[0]?.after).toMatchObject({ enabled: true });
  });
});
