import { NextResponse } from "next/server";

import { correctionAttemptIdSchema } from "@/modules/attempts/attempts.schema";
import { canUploadCorrectionSlip } from "@/modules/attempts/attempts.service";
import { getCurrentUser } from "@/modules/auth/guards";
import { can } from "@/modules/auth/policy";
import { createQuarantineUpload } from "@/modules/slips/storage";
import { isStudentSubmissionEnabled } from "@/modules/student-portal/portal-settings";

export const runtime = "nodejs";

/**
 * API-018: returns a five-minute signed upload URL for one quarantine path. The browser
 * never receives a storage credential; finalisation re-reads and validates the object.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  const attemptId = new URL(request.url).searchParams.get("attemptId");

  try {
    if (!can(user.role, "slips:upload")) {
      if (!can(user.role, "slips:upload-own") || !user.studentId || user.mustChangePassword) {
        return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
      }
      if (attemptId !== null) {
        const parsed = correctionAttemptIdSchema.safeParse(attemptId);
        if (!parsed.success || !(await canUploadCorrectionSlip(parsed.data, user))) {
          return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
        }
      } else if (!(await isStudentSubmissionEnabled())) {
        return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
      }
    }
    const upload = await createQuarantineUpload(user.id);
    return NextResponse.json(upload);
  } catch {
    return NextResponse.json({ error: "UPLOAD_UNAVAILABLE" }, { status: 503 });
  }
}
