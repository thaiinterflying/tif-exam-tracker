import { NextResponse } from "next/server";
import { z } from "zod";

import { createRequestId } from "@/lib/request-id";
import { getCurrentUser } from "@/modules/auth/guards";
import { can } from "@/modules/auth/policy";
import { writeAuditDirect } from "@/modules/audit/audit.service";
import { buildComplianceCsv } from "@/modules/reporting/reporting.service";

export const runtime = "nodejs";

const stateSchema = z.enum([
  "all",
  "at_risk",
  "overdue",
  "due_30",
  "due_90",
  "in_progress",
  "not_started",
  "mer_pending",
  "completed",
]);

const querySchema = z.object({
  category: z.string().trim().max(16).optional(),
  state: stateSchema.default("all"),
});

export async function GET(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ error: "UNAUTHENTICATED" }, { status: 401 });
  }

  if (!can(user.role, "reports:export")) {
    return NextResponse.json({ error: "FORBIDDEN" }, { status: 403 });
  }

  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    category: url.searchParams.get("category") ?? undefined,
    state: url.searchParams.get("state") ?? "all",
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const { csv, filename, rowCount } = await buildComplianceCsv(parsed.data);

  await writeAuditDirect({
    requestId: createRequestId(),
    actorUserId: user.id,
    actorRole: user.role,
    action: "report.exported",
    entityType: "report",
    entityId: "compliance",
    summary: `Exported the deadline compliance report, ${rowCount} rows`,
    after: { ...parsed.data, rowCount },
  });

  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}
