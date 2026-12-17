import { NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { createRequestId } from "@/lib/request-id";
import { getCurrentUser } from "@/modules/auth/guards";
import { setStudentSubmissionEnabled } from "@/modules/student-portal/portal-accounts.service";
import { studentSubmissionToggleSchema } from "@/modules/student-portal/portal.schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectTo(request: Request, status: string): NextResponse {
  return NextResponse.redirect(
    new URL(`/settings/accounts?submission=${status}`, request.url),
    303,
  );
}

/**
 * POST-only student self-submission switch (API-027, DC-012). A Route Handler is used for
 * the same redirect-reliability reason as the sign-in switch (API-026).
 */
export async function POST(request: Request): Promise<NextResponse> {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(
      new URL("/sign-in?callbackUrl=%2Fsettings%2Faccounts", request.url),
      303,
    );
  }

  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).host !== new URL(request.url).host) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const form = await request.formData();
  const parsed = studentSubmissionToggleSchema.safeParse({
    enabled: form.get("enabled"),
  });
  if (!parsed.success) {
    return redirectTo(request, "error");
  }

  const enabled = parsed.data.enabled === "true";

  try {
    await setStudentSubmissionEnabled(enabled, user, createRequestId());
  } catch (error) {
    logger.error("student_submission.toggle_failed", {
      actorId: user.id,
      action: "student_submission.toggle",
      errorCode: error instanceof Error ? error.name : "UnknownError",
    });
    return redirectTo(request, "error");
  }

  return redirectTo(request, enabled ? "enabled" : "disabled");
}
