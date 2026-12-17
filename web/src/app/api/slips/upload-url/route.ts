import { NextResponse } from "next/server";

import { getCurrentUser } from "@/modules/auth/guards";
import { can } from "@/modules/auth/policy";
import { createQuarantineUpload } from "@/modules/slips/storage";
import { isStudentSubmissionEnabled } from "@/modules/student-portal/portal-settings";

export const runtime = "nodejs";

/**
 * API-018: returns a five-minute signed upload URL for one quarantine path. The browser
 * never receives a storage credential; finalisation re-reads and validates the object.
 */
export async function POST() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  // A student may upload only for own self-submission, only while the flag is on
  // (BR-059, DC-012) and only after the forced password change. Staff and administrators
  // keep the Phase 1 permission.
  const studentCanUpload =
    can(user.role, "slips:upload-own") &&
    user.studentId !== null &&
    !user.mustChangePassword &&
    (await isStudentSubmissionEnabled());

  if (!can(user.role, "slips:upload") && !studentCanUpload) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  try {
    const upload = await createQuarantineUpload(user.id);
    return NextResponse.json(upload);
  } catch {
    return NextResponse.json({ error: "UPLOAD_UNAVAILABLE" }, { status: 503 });
  }
}
