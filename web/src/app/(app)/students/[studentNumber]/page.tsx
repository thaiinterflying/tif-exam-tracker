import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarClock, FilePlus2, KeyRound, Mail, Users } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { ProgressBar } from "@/components/app/progress-bar";
import { ResultBadge } from "@/components/app/result-badge";
import { StatusBadge } from "@/components/app/status-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  formatDateDisplay,
  formatMonthDisplay,
  formatTimestampBangkok,
  windowMonths,
} from "@/lib/dates";
import { requireRole } from "@/modules/auth/guards";
import { can } from "@/modules/auth/policy";
import { describeRemaining, WINDOW_STATUS_LABELS } from "@/modules/progress/calculations";
import { AttemptHistoryTable } from "@/modules/students/components/attempt-history-table";
import { StudentAdminActions } from "@/modules/students/components/student-admin-actions";
import { StudentAccountActions } from "@/modules/student-portal/components/student-account-admin";
import { findStudentAccount } from "@/modules/student-portal/portal-accounts.service";
import { isStudentPortalEnabled } from "@/modules/student-portal/portal-settings";
import { listCategories, listCourses } from "@/modules/students/students.repository";
import { getStudentProfile } from "@/modules/students/students.service";

export const dynamic = "force-dynamic";

type Params = Promise<{ studentNumber: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { studentNumber } = await params;
  return { title: `Student ${decodeURIComponent(studentNumber)}` };
}

export default async function StudentProfilePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const user = await requireRole("admin", "staff");
  const { studentNumber: rawNumber } = await params;
  const query = await searchParams;
  const studentNumber = decodeURIComponent(rawNumber);

  const profile = await getStudentProfile(studentNumber);
  if (!profile) notFound();

  const [courses, categories, portalEnabled, portalAccount] = await Promise.all([
    listCourses(),
    listCategories(),
    isStudentPortalEnabled(),
    findStudentAccount(profile.student.id),
  ]);
  const { student, examTypes, sections, attempts } = profile;
  const created = typeof query.created === "string";
  const submitted = typeof query.submitted === "string";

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
          title={student.fullName}
          description={`${student.studentNumber} · ${student.courseName}`}
          actions={
            <>
              {can(user.role, "students:update") ? (
                <StudentAdminActions
                  studentNumber={student.studentNumber}
                  studentName={student.fullName}
                  archived={student.status === "archived"}
                  defaults={{
                    studentNumber: student.studentNumber,
                    fullName: student.fullName,
                    email: student.email,
                    courseCode: student.courseCode,
                    aspeqUsername: student.aspeqUsername ?? undefined,
                    examTypeCodes: examTypes.map((type) => type.code),
                  }}
                  courses={courses}
                  categories={categories}
                />
              ) : null}
              {can(user.role, "attempts:create") && student.status === "active" ? (
                <Button asChild>
                  <Link href={`/results/new?student=${encodeURIComponent(student.studentNumber)}`}>
                    <FilePlus2 aria-hidden="true" />
                    Submit result
                  </Link>
                </Button>
              ) : null}
            </>
          }
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <StatusBadge status={student.status} />
          {examTypes.map((type) => (
            <Badge key={type.code} variant="outline">
              {type.code}
            </Badge>
          ))}
          {examTypes.length === 0 ? (
            <span className="text-muted-foreground text-sm">No exam type assigned</span>
          ) : null}
        </div>
      </div>

      {created ? (
        <div
          role="status"
          className="border-success-border bg-success-surface text-success rounded-md border px-4 py-3 text-sm"
        >
          Student profile created.
        </div>
      ) : null}

      {submitted ? (
        <div
          role="status"
          className="border-success-border bg-success-surface text-success rounded-md border px-4 py-3 text-sm"
        >
          Result submitted for verification. It counts as progress only after approval.
        </div>
      ) : null}

      {student.status === "archived" ? (
        <div className="border-warning-border bg-warning-surface text-warning rounded-md border px-4 py-3 text-sm">
          This student is archived. The record and its history remain readable. Restore the
          student to include them in active lists.
        </div>
      ) : null}

      <section aria-label="Student summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="border-border bg-card rounded-lg border p-4">
          <p className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
            <Users aria-hidden="true" className="size-3.5" />
            Course
          </p>
          <p className="mt-1 text-sm font-medium">{student.courseName}</p>
        </div>
        <div className="border-border bg-card rounded-lg border p-4">
          <p className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
            <Mail aria-hidden="true" className="size-3.5" />
            Email
          </p>
          <p className="mt-1 truncate text-sm font-medium">{student.email}</p>
        </div>
        <div className="border-border bg-card rounded-lg border p-4">
          <p className="text-muted-foreground text-xs font-medium">Exam types</p>
          <p className="mt-1 text-sm font-medium">
            {examTypes.length > 0 ? examTypes.map((type) => type.code).join(", ") : "None assigned"}
          </p>
        </div>
        <div className="border-border bg-card rounded-lg border p-4">
          <p className="text-muted-foreground flex items-center gap-2 text-xs font-medium">
            <CalendarClock aria-hidden="true" className="size-3.5" />
            Recorded attempts
          </p>
          <p className="mt-1 text-sm font-medium">{attempts.length}</p>
        </div>
      </section>

      {user.role === "admin" ? (
        <section
          aria-labelledby="portal-access-heading"
          className="border-border bg-card rounded-lg border p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <h2
                id="portal-access-heading"
                className="flex items-center gap-2 text-base font-semibold"
              >
                <KeyRound aria-hidden="true" className="size-4" />
                Portal access
              </h2>
              <p className="text-muted-foreground mt-1 text-sm">
                {portalAccount
                  ? "This student can sign in and read their own progress. They cannot verify results, export data or see another student."
                  : "Create a student login so this student can read their own progress."}
              </p>
              {!portalEnabled ? (
                <p className="text-warning mt-2 text-xs">
                  Student sign-in is disabled globally. The account can be prepared now and will
                  work when the administrator enables student sign-in in Accounts.
                </p>
              ) : null}
              {student.status === "archived" ? (
                <p className="text-warning mt-2 text-xs">
                  This student is archived. Restore the student to create or reactivate portal
                  access.
                </p>
              ) : null}
            </div>
            <StudentAccountActions
              studentNumber={student.studentNumber}
              studentName={student.fullName}
              studentEmail={student.email}
              account={
                portalAccount
                  ? {
                      id: portalAccount.id,
                      email: portalAccount.email,
                      isActive: portalAccount.isActive,
                      mustChangePassword: portalAccount.mustChangePassword,
                      lastLoginAt: portalAccount.lastLoginAt
                        ? formatTimestampBangkok(portalAccount.lastLoginAt)
                        : null,
                    }
                  : null
              }
              studentActive={student.status === "active"}
            />
          </div>

          {portalAccount ? (
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-4">
              <div>
                <dt className="text-muted-foreground text-xs">Login email</dt>
                <dd className="mt-1 truncate font-medium">{portalAccount.email}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Status</dt>
                <dd className="mt-1">
                  <Badge
                    variant="outline"
                    className={
                      portalAccount.isActive
                        ? "border-success-border bg-success-surface text-success"
                        : "border-border bg-surface-sunken text-muted-foreground"
                    }
                  >
                    {portalAccount.isActive ? "Active" : "Disabled"}
                  </Badge>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Last sign-in</dt>
                <dd className="mt-1 font-medium">
                  {portalAccount.lastLoginAt
                    ? formatTimestampBangkok(portalAccount.lastLoginAt)
                    : "Never"}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-xs">Password</dt>
                <dd className="mt-1 font-medium">
                  {portalAccount.mustChangePassword ? "Change pending" : "Set by the student"}
                </dd>
              </div>
            </dl>
          ) : null}
        </section>
      ) : null}

      {sections.length === 0 ? (
        <div className="border-border bg-card rounded-lg border">
          <EmptyState
            icon={FilePlus2}
            title="No exam types assigned"
            description="Assign at least one exam type to begin tracking progress for this student."
          />
        </div>
      ) : (
        sections.map((section) => (
          <section key={section.code} aria-labelledby={`category-${section.code}`} className="grid gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id={`category-${section.code}`} className="text-lg font-semibold">
                  {section.code} — {section.name}
                </h2>
                <p className="text-muted-foreground text-sm">
                  {section.assigned ? "Assigned exam type" : "Not currently assigned"}
                </p>
              </div>
              <Badge variant="outline">{WINDOW_STATUS_LABELS[section.progress.windowStatus]}</Badge>
            </div>

            <div className="border-border bg-card grid gap-4 rounded-lg border p-4 sm:p-5">
              <ProgressBar
                label="Verified passes"
                value={section.verifiedPasses}
                total={section.totalSubjects}
              />

              <dl className="grid gap-3 text-sm sm:grid-cols-3">
                <div>
                  <dt className="text-muted-foreground text-xs">First exam</dt>
                  <dd className="font-medium">
                    {section.firstExamDate ? formatDateDisplay(section.firstExamDate) : "Not started"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Deadline</dt>
                  <dd className="font-medium">
                    {section.code === "MER"
                      ? "Rule pending"
                      : section.deadline
                        ? formatDateDisplay(section.deadline)
                        : "Not started"}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground text-xs">Time remaining</dt>
                  <dd className="font-medium">
                    {section.code === "MER"
                      ? "Not applicable"
                      : describeRemaining(section.progress.daysRemaining)}
                  </dd>
                </div>
              </dl>

              {section.provisional ? (
                <p className="border-warning-border bg-warning-surface text-warning rounded-md border px-3 py-2 text-xs">
                  Provisional start: the earliest attempt is not verified yet. The deadline
                  will not move once it is verified.
                </p>
              ) : null}

              {section.code === "MER" ? (
                <p className="text-muted-foreground text-xs">
                  MER has no automatic completion window or published pass threshold.
                </p>
              ) : null}

              {section.subjects.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  No active subjects exist for this category.
                </p>
              ) : (
                <div
                  role="region"
                  aria-label={`${section.code} attempt grid, scrollable`}
                  tabIndex={0}
                  className="overflow-x-auto rounded-md border"
                >
                  <table className="w-full border-collapse text-sm">
                    <caption className="sr-only">
                      {section.code} attempts by subject and attempt number
                    </caption>
                    <thead className="bg-surface-subtle">
                      <tr className="border-border border-b text-left">
                        <th scope="col" className="sticky left-0 z-10 bg-surface-subtle px-3 py-2 font-medium">
                          Subject
                        </th>
                        {[1, 2, 3, 4].map((attemptNo) => (
                          <th key={attemptNo} scope="col" className="px-3 py-2 font-medium">
                            Attempt {attemptNo}
                          </th>
                        ))}
                        <th scope="col" className="px-3 py-2 font-medium">
                          Later attempts
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {section.subjects.map((subject) => {
                        const overflow = subject.attempts.filter(
                          (attempt) => attempt.attemptNo > 4,
                        ).length;
                        return (
                          <tr key={subject.id} className="border-border border-b last:border-b-0">
                            <th scope="row" className="sticky left-0 z-10 bg-card px-3 py-2 text-left font-medium">
                              <span className="block">{subject.code}</span>
                              <span className="text-muted-foreground block text-xs font-normal">
                                {subject.name}
                              </span>
                            </th>
                            {[1, 2, 3, 4].map((attemptNo) => {
                              const attempt = subject.attempts.find(
                                (item) => item.attemptNo === attemptNo,
                              );
                              return (
                                <td key={attemptNo} className="px-3 py-2 align-top">
                                  {attempt ? (
                                    <span className="inline-flex flex-col gap-0.5 text-xs">
                                      <span className="font-medium">
                                        {attempt.result === "pass" ? "Pass" : "Fail"}
                                        {attempt.score !== null ? ` · ${attempt.score}%` : ""}
                                      </span>
                                      <span className="text-muted-foreground">
                                        {formatDateDisplay(attempt.examDate)}
                                      </span>
                                      <span className="text-muted-foreground">
                                        {attempt.status === "verified"
                                          ? "Verified"
                                          : attempt.status === "returned"
                                            ? "Returned"
                                            : "Awaiting"}
                                      </span>
                                    </span>
                                  ) : (
                                    <span className="text-muted-foreground">–</span>
                                  )}
                                </td>
                              );
                            })}
                            {overflow > 0 ? (
                              <td className="text-muted-foreground px-3 py-2 text-xs">
                                +{overflow} later attempt{overflow === 1 ? "" : "s"} in history
                              </td>
                            ) : (
                              <td className="text-muted-foreground px-3 py-2 text-xs">–</td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="text-muted-foreground text-xs">
                Verified passes in window: {section.verifiedPassesInWindow} /{" "}
                {section.totalSubjects}. Lifetime and in-window progress can differ.
              </p>

              {section.firstExamDate ? (
                <div className="grid gap-2">
                  <h3 className="text-sm font-medium">Month track</h3>
                  <div
                    role="region"
                    aria-label={`${section.code} month track, scrollable`}
                    tabIndex={0}
                    className="overflow-x-auto"
                  >
                    <ol className="flex min-w-max gap-1">
                      {windowMonths(section.firstExamDate).map((month) => {
                        const entry = section.months.find((item) => item.month === month);
                        return (
                          <li
                            key={month}
                            aria-label={`${formatMonthDisplay(month)}, ${entry?.count ?? 0} attempt${entry?.count === 1 ? "" : "s"}`}
                            className={
                              entry
                                ? "border-accent-line bg-accent-soft min-w-16 rounded border px-2 py-1.5 text-center"
                                : "border-border bg-surface-subtle min-w-16 rounded border px-2 py-1.5 text-center"
                            }
                          >
                            <span className="block text-[10px] leading-tight">
                              {formatMonthDisplay(month).slice(0, 3)} {month.slice(0, 4)}
                            </span>
                            <span className="mt-0.5 block text-xs font-semibold tabular-nums">
                              {entry?.count ?? 0}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                </div>
              ) : null}

              {section.months.length > 0 ? (
                <details className="border-border rounded-md border">
                  <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
                    Timeline · {section.attempts.length} attempt
                    {section.attempts.length === 1 ? "" : "s"}
                  </summary>
                  <ol className="border-border grid gap-0 border-t">
                    {[...section.attempts]
                      .sort((a, b) => b.examDate.localeCompare(a.examDate))
                      .map((attempt) => (
                        <li
                          key={attempt.id}
                          className="border-border flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2 text-sm last:border-b-0"
                        >
                          <span>
                            <time dateTime={attempt.examDate}>
                              {formatDateDisplay(attempt.examDate)}
                            </time>{" "}
                            <span className="text-muted-foreground">
                              {attempt.subjectCode} · attempt {attempt.attemptNo}
                            </span>
                          </span>
                          <span className="flex items-center gap-2">
                            <ResultBadge result={attempt.result} score={attempt.score} />
                            <StatusBadge status={attempt.status} />
                          </span>
                        </li>
                      ))}
                  </ol>
                </details>
              ) : null}
            </div>
          </section>
        ))
      )}

      <section aria-labelledby="history-heading" className="grid gap-3">
        <div>
          <h2 id="history-heading" className="text-lg font-semibold">
            Attempt history
          </h2>
          <p className="text-muted-foreground text-sm">
            Every recorded attempt, newest exam date first. Timestamps are shown in Asia/Bangkok.
          </p>
        </div>
        <AttemptHistoryTable
          rows={attempts.map((attempt) => ({
            id: attempt.id,
            categoryCode: attempt.categoryCode,
            subjectCode: attempt.subjectCode,
            subjectName: attempt.subjectName,
            examDate: attempt.examDate,
            attemptNo: attempt.attemptNo,
            result: attempt.result,
            score: attempt.score,
            status: attempt.status,
            reviewerName: attempt.reviewerName,
            slipId: attempt.slipId,
            slipFilename: attempt.slipFilename,
            reviewNote: attempt.reviewNote,
            submittedAt: attempt.submittedAt,
            reviewedAt: attempt.reviewedAt,
          }))}
        />
      </section>
    </div>
  );
}
