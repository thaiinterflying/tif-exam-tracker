import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/modules/auth/guards";
import { StudentForm } from "@/modules/students/components/student-form";
import { createStudentAction } from "@/modules/students/students.actions";
import { listCategories, listCourses } from "@/modules/students/students.repository";

export const metadata: Metadata = { title: "Create student" };
export const dynamic = "force-dynamic";

export default async function CreateStudentPage() {
  await requireRole("admin");
  const [courses, categories] = await Promise.all([listCourses(), listCategories()]);

  return (
    <div className="grid gap-6">
      <div>
        <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
          <Link href="/students">
            <ArrowLeft aria-hidden="true" />
            Students
          </Link>
        </Button>
        <PageHeader
          title="Create student"
          description="The student number and email identify this record. Each assigned exam type starts its own completion window at the first recorded attempt."
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="border-border bg-card rounded-lg border p-4 sm:p-6">
          <StudentForm
            mode="create"
            action={createStudentAction}
            courses={courses}
            categories={categories}
            onCancel={undefined}
            redirectToProfileOnSuccess
          />
        </div>

        <aside className="border-border bg-surface-subtle h-fit rounded-lg border p-5 text-sm">
          <h2 className="font-semibold">Before you save</h2>
          <ul className="text-muted-foreground mt-3 grid list-disc gap-2 pl-4">
            <li>Student numbers and emails must be unique. Duplicates are rejected.</li>
            <li>
              Assign every exam type the student will sit. Removing a type later does not
              delete its attempt history.
            </li>
            <li>The 18-month window begins at the month of the first recorded attempt.</li>
            <li>
              The ASPEQ username is optional and is used only to match the official record.
            </li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
