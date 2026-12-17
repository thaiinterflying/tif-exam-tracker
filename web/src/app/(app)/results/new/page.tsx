import type { Metadata } from "next";

import { PageHeader } from "@/components/app/page-header";
import { requireRole } from "@/modules/auth/guards";
import { ResultForm } from "@/modules/attempts/components/result-form";
import { listActiveStudentsForSelect } from "@/modules/students/students.repository";

export const metadata: Metadata = { title: "Submit result" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function NewResultPage({ searchParams }: { searchParams: SearchParams }) {
  await requireRole("admin", "staff");
  const params = await searchParams;
  const studentParam = typeof params.student === "string" ? params.student : undefined;
  const students = await listActiveStudentsForSelect();

  return (
    <div className="grid gap-6">
      <PageHeader
        title="Submit result"
        description="Record one exam attempt and attach the official Result Slip. The record goes to the verification queue."
      />

      {students.length === 0 ? (
        <div className="border-border bg-card rounded-lg border px-6 py-10 text-center">
          <p className="text-sm font-medium">No active students exist yet.</p>
          <p className="text-muted-foreground mt-1 text-sm">
            Create a student profile before recording an attempt.
          </p>
        </div>
      ) : (
        <div className="border-border bg-card rounded-lg border p-4 sm:p-6">
          <ResultForm students={students} initialStudentNumber={studentParam} />
        </div>
      )}
    </div>
  );
}
