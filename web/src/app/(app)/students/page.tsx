import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, Users } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { StatusBadge } from "@/components/app/status-badge";
import { TableShell } from "@/components/app/table-shell";
import { Button } from "@/components/ui/button";
import { completionDeadline, formatDateDisplay } from "@/lib/dates";
import { requireRole } from "@/modules/auth/guards";
import { can } from "@/modules/auth/policy";
import { StudentsToolbar } from "@/modules/students/components/students-toolbar";
import {
  listCategories,
  listCourses,
  listStudents,
} from "@/modules/students/students.repository";
import { studentListQuerySchema } from "@/modules/students/students.schema";

export const metadata: Metadata = { title: "Students" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" ? value : undefined;
}

export default async function StudentsPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireRole("admin", "staff");
  const raw = await searchParams;

  const parsed = studentListQuerySchema.safeParse({
    q: first(raw.q),
    course: first(raw.course),
    examType: first(raw.examType),
    status: first(raw.status),
    sort: first(raw.sort),
    dir: first(raw.dir),
    page: first(raw.page),
  });

  const query = parsed.success ? parsed.data : studentListQuerySchema.parse({});
  const [result, courses, categories] = await Promise.all([
    listStudents(query),
    listCourses(),
    listCategories(),
  ]);

  const start = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const end = Math.min(result.page * result.pageSize, result.total);
  const totalPages = Math.max(1, Math.ceil(result.total / result.pageSize));

  const baseParams = new URLSearchParams();
  if (query.q) baseParams.set("q", query.q);
  if (query.course) baseParams.set("course", query.course);
  if (query.examType) baseParams.set("examType", query.examType);
  if (query.status !== "active") baseParams.set("status", query.status);
  if (query.sort !== "full_name") baseParams.set("sort", query.sort);
  if (query.dir !== "asc") baseParams.set("dir", query.dir);

  function pageHref(page: number): string {
    const params = new URLSearchParams(baseParams);
    if (page > 1) params.set("page", String(page));
    return `/students${params.size > 0 ? `?${params.toString()}` : ""}`;
  }

  function sortHref(field: string): string {
    const params = new URLSearchParams(baseParams);
    params.delete("sort");
    params.delete("dir");
    if (field !== "full_name") params.set("sort", field);
    params.set("dir", query.sort === field && query.dir === "asc" ? "desc" : "asc");
    return `/students?${params.toString()}`;
  }

  function ariaSort(field: string): "ascending" | "descending" | "none" {
    if (query.sort !== field) return "none";
    return query.dir === "asc" ? "ascending" : "descending";
  }

  const rows = result.rows.map((row) => {
    const progress = row.categories.map((category) => {
      const deadline = category.firstExamDate
        ? completionDeadline(category.firstExamDate)
        : null;
      return { ...category, deadline };
    });
    const nearest = progress
      .map((category) => category.deadline)
      .filter((value): value is string => value !== null)
      .sort()[0];

    return { ...row, progress, nearestDeadline: nearest ?? null };
  });

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Students"
        description="Find a student, review verified progress and open the full record."
        actions={
          can(user.role, "students:create") ? (
            <Button asChild>
              <Link href="/students/new">
                <Plus aria-hidden="true" />
                Create student
              </Link>
            </Button>
          ) : null
        }
      />

      <StudentsToolbar
        courses={courses}
        categories={categories}
        initial={{
          q: query.q ?? "",
          course: query.course ?? "",
          examType: query.examType ?? "",
          status: query.status,
          sort: query.sort,
          dir: query.dir,
        }}
      />

      <p aria-live="polite" className="text-muted-foreground text-sm">
        {result.total === 0
          ? "0 students"
          : `Showing ${start}–${end} of ${result.total} students.`}
      </p>

      {rows.length === 0 ? (
        <div className="border-border bg-card rounded-lg border">
          <EmptyState
            icon={Users}
            title={query.q || query.course || query.examType ? "No students match these filters" : "No students yet"}
            description={
              query.q || query.course || query.examType || query.status !== "active"
                ? "Clear the filters to see the full list."
                : "Create the first student profile to begin tracking exam progress."
            }
            action={
              can(user.role, "students:create") ? (
                <Button asChild>
                  <Link href="/students/new">
                    <Plus aria-hidden="true" />
                    Create student
                  </Link>
                </Button>
              ) : undefined
            }
          />
        </div>
      ) : (
        <>
          <div className="hidden md:block">
            <TableShell caption="Students">
              <thead className="bg-surface-subtle">
                <tr className="border-border border-b text-left">
                  <th scope="col" aria-sort={ariaSort("full_name")} className="px-4 py-3 font-medium">
                    <Link href={sortHref("full_name")} className="underline-offset-4 hover:underline">
                      Student
                    </Link>
                  </th>
                  <th scope="col" aria-sort={ariaSort("course_code")} className="px-4 py-3 font-medium">
                    <Link href={sortHref("course_code")} className="underline-offset-4 hover:underline">
                      Course
                    </Link>
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Exam types
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Verified progress
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Nearest deadline
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id} className="border-border hover:bg-muted/40 border-b last:border-b-0">
                    <td className="px-4 py-3">
                      <Link
                        href={`/students/${encodeURIComponent(row.studentNumber)}`}
                        className="font-medium underline-offset-4 hover:underline"
                      >
                        {row.fullName}
                      </Link>
                      <span className="text-muted-foreground block font-mono text-xs">
                        {row.studentNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3">{row.courseName}</td>
                    <td className="px-4 py-3">
                      {row.examTypes.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {row.examTypes.map((type) => (
                            <span
                              key={type.code}
                              className="border-border bg-surface-subtle rounded border px-1.5 py-0.5 text-xs font-medium"
                            >
                              {type.code}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">No exam type</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {row.progress.length === 0 ? (
                        <span className="text-muted-foreground text-sm">Not started</span>
                      ) : (
                        <div className="grid gap-1">
                          {row.progress.map((category) => (
                            <span key={category.categoryCode} className="text-xs">
                              <span className="font-medium">
                                {category.verifiedPasses} / {category.totalSubjects}
                              </span>{" "}
                              <span className="text-muted-foreground">{category.categoryCode}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {row.nearestDeadline ? (
                        formatDateDisplay(row.nearestDeadline)
                      ) : (
                        <span className="text-muted-foreground text-sm">Not started</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={row.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/students/${encodeURIComponent(row.studentNumber)}`}>View</Link>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </TableShell>
          </div>

          <ul className="grid gap-3 md:hidden">
            {rows.map((row) => (
              <li key={row.id} className="border-border bg-card rounded-lg border p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium">{row.fullName}</p>
                    <p className="text-muted-foreground font-mono text-xs">{row.studentNumber}</p>
                  </div>
                  <StatusBadge status={row.status} />
                </div>
                <p className="text-muted-foreground mt-2 text-sm">{row.courseName}</p>
                <p className="mt-1 text-xs">
                  {row.examTypes.map((type) => type.code).join(", ") || "No exam type"}
                </p>
                <p className="mt-1 text-xs">
                  {row.progress.length > 0
                    ? row.progress
                        .map(
                          (category) =>
                            `${category.categoryCode} ${category.verifiedPasses}/${category.totalSubjects}`,
                        )
                        .join(" · ")
                    : "Not started"}
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  Nearest deadline:{" "}
                  {row.nearestDeadline ? formatDateDisplay(row.nearestDeadline) : "Not started"}
                </p>
                <Button variant="outline" className="mt-3 w-full" asChild>
                  <Link href={`/students/${encodeURIComponent(row.studentNumber)}`}>
                    View profile
                  </Link>
                </Button>
              </li>
            ))}
          </ul>

          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="flex items-center justify-between gap-3">
              <Button variant="outline" size="sm" asChild={result.page > 1} disabled={result.page <= 1}>
                {result.page > 1 ? (
                  <Link href={pageHref(result.page - 1)} rel="prev">
                    <ChevronLeft aria-hidden="true" />
                    Previous
                  </Link>
                ) : (
                  <span>
                    <ChevronLeft aria-hidden="true" />
                    Previous
                  </span>
                )}
              </Button>
              <p className="text-muted-foreground text-sm">
                Page {result.page} of {totalPages}
              </p>
              <Button
                variant="outline"
                size="sm"
                asChild={result.page < totalPages}
                disabled={result.page >= totalPages}
              >
                {result.page < totalPages ? (
                  <Link href={pageHref(result.page + 1)} rel="next">
                    Next
                    <ChevronRight aria-hidden="true" />
                  </Link>
                ) : (
                  <span>
                    Next
                    <ChevronRight aria-hidden="true" />
                  </span>
                )}
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
