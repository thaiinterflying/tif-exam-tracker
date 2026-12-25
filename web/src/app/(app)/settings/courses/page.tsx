import type { Metadata } from "next";
import { Check, Library } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { TableShell } from "@/components/app/table-shell";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/modules/auth/guards";
import { CourseRowActions, CreateCourseDialog } from "@/modules/courses/components/courses-admin";
import { listCoursesWithUsage } from "@/modules/courses/courses.repository";

export const metadata: Metadata = { title: "Courses" };
export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  await requireRole("admin");
  const courses = await listCoursesWithUsage();
  const maxSortOrder = courses.reduce((max, course) => Math.max(max, course.sortOrder), 0);
  const nextSortOrder = maxSortOrder + 1;
  const activeCount = courses.filter((course) => course.isActive).length;

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Courses"
        description="Manage training courses available when registering or editing students."
        actions={<CreateCourseDialog nextSortOrder={nextSortOrder} />}
      />

      <p aria-live="polite" className="text-muted-foreground text-sm">
        {courses.length} {courses.length === 1 ? "course" : "courses"} total ({activeCount}{" "}
        active).
      </p>

      {courses.length === 0 ? (
        <div className="border-border bg-card rounded-lg border">
          <EmptyState
            icon={Library}
            title="No courses yet"
            description="Add a training course before registering students."
          />
        </div>
      ) : (
        <TableShell caption="Training courses">
          <thead className="bg-surface-subtle">
            <tr className="border-border border-b text-left">
              <th scope="col" className="w-20 px-3 py-3 font-medium">
                Order
              </th>
              <th scope="col" className="px-3 py-3 font-medium">
                Course name and code
              </th>
              <th scope="col" className="w-28 px-3 py-3 font-medium">
                Status
              </th>
              <th scope="col" className="w-28 px-3 py-3 text-right font-medium">
                Students
              </th>
              <th scope="col" className="w-44 px-3 py-3 text-right font-medium">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {courses.map((course) => (
              <tr key={course.code} className="border-border border-b last:border-b-0">
                <td className="text-muted-foreground px-3 py-3 font-mono text-sm tabular-nums">
                  {course.sortOrder}
                </td>
                <td className="px-3 py-3">
                  <span className="font-medium">{course.name}</span>
                  <span className="text-muted-foreground block font-mono text-xs">
                    {course.code}
                  </span>
                </td>
                <td className="px-3 py-3">
                  {course.isActive ? (
                    <Badge
                      variant="outline"
                      className="border-success-border bg-success-surface text-success"
                    >
                      <Check aria-hidden="true" />
                      Active
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="border-border bg-surface-sunken text-muted-foreground"
                    >
                      Inactive
                    </Badge>
                  )}
                </td>
                <td className="px-3 py-3 text-right font-mono text-sm tabular-nums">
                  {course.studentCount}
                </td>
                <td className="px-3 py-3">
                  <CourseRowActions course={course} />
                </td>
              </tr>
            ))}
          </tbody>
        </TableShell>
      )}

      <p className="text-muted-foreground text-xs">
        Courses assigned to existing students cannot be deleted. Deactivate them instead to hide
        them from new student forms without affecting history. Renaming a course code updates
        assigned students automatically.
      </p>
    </div>
  );
}
