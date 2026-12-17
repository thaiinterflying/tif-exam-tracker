import { NextResponse } from "next/server";
import { z } from "zod";

import { isValidMonthKey } from "@/lib/dates";
import { createRequestId } from "@/lib/request-id";
import { getCurrentUser } from "@/modules/auth/guards";
import { can } from "@/modules/auth/policy";
import { writeAuditDirect } from "@/modules/audit/audit.service";
import { buildMonthlyCsv } from "@/modules/reporting/reporting.service";

export const runtime = "nodejs";

const querySchema = z.object({
  month: z.string().refine(isValidMonthKey).optional(),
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
    month: url.searchParams.get("month") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "VALIDATION_ERROR" }, { status: 400 });
  }

  const month = parsed.data.month ?? null;
  const { csv, filename, rowCount } = await buildMonthlyCsv(month);

  await writeAuditDirect({
    requestId: createRequestId(),
    actorUserId: user.id,
    actorRole: user.role,
    action: "report.exported",
    entityType: "report",
    entityId: "monthly",
    summary: `Exported the monthly report (${month ?? "all months"}), ${rowCount} rows`,
    after: { month: month ?? "all", rowCount },
  });

  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}
