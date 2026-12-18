import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, FilePlus2, FileSearch, RotateCcw } from "lucide-react";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { ProgressBar } from "@/components/app/progress-bar";
import { ResultBadge } from "@/components/app/result-badge";
import { StatusBadge } from "@/components/app/status-badge";
import { TableShell } from "@/components/app/table-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { daysRemaining, formatDateDisplay, todayInBangkok } from "@/lib/dates";
import { requireStudent } from "@/modules/auth/guards";
import { describeRemaining, WINDOW_STATUS_LABELS } from "@/modules/progress/calculations";
import { getStudentProfileById } from "@/modules/students/students.service";
import {
  isStudentPortalEnabled,
  isStudentSubmissionEnabled,
} from "@/modules/student-portal/portal-settings";

export const metadata: Metadata = { title: "My progress" };
export const dynamic = "force-dynamic";

const MAX_ATTEMPTS_PER_CATEGORY = 100;

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function MyProgressPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireStudent("/my/progress");

  if (!(await isStudentPortalEnabled())) {
    notFound();
  }

  const params = await searchParams;
  const submitted = params.submitted === "1";
  const resubmitted = params.resubmitted === "1";
  const submissionEnabled = await isStudentSubmissionEnabled();

  if (!user.studentId) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader
          title="My progress"
          description="Your account is not linked to a student record."
        />
        <div className="mt-6 rounded-lg border border-border bg-card p-6 text-sm">
          <p className="font-medium">Contact the training office.</p>
          <p className="mt-1 text-muted-foreground">
            The administrator must link your account to your student record before your progress can
            be shown.
          </p>
        </div>
      </div>
    );
  }

  const profile = await getStudentProfileById(user.studentId);
  if (!profile || profile.student.status === "archived") {
    notFound();
  }

  const today = todayInBangkok();
  const returned = profile.attempts.filter((attempt) => attempt.status === "returned");
  const verifiedPasses = profile.sections.reduce(
    (total, section) => total + section.verifiedPasses,
    0,
  );

  const nearest = [...profile.sections]
    .filter((section) => section.deadline !== null)
    .sort((left, right) => (left.deadline ?? "").localeCompare(right.deadline ?? ""))[0];

  const nearestDays = nearest?.deadline ? daysRemaining(nearest.deadline, today) : null;

  return (
    <div className="grid gap-6">
      <PageHeader
        title="My progress"
        description={`${profile.student.studentNumber} · ${profile.student.courseName}`}
        actions={
          submissionEnabled ? (
            <Button asChild>
              <Link href="/my/results/new">
                <FilePlus2 aria-hidden="true" />
                Submit result
              </Link>
            </Button>
          ) : undefined
        }
      />

      {submitted || resubmitted ? (
        <div
          role="status"
          className="rounded-md border border-success-border bg-success-surface px-4 py-3 text-sm text-success"
        >
          {resubmitted
            ? "Corrected result submitted for verification."
            : "Result submitted for verification."}{" "}
          It counts as progress only after the training office approves it.
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {profile.examTypes.length > 0 ? (
          profile.examTypes.map((type) => (
            <Badge key={type.code} variant="outline">
              {type.code}
            </Badge>
          ))
        ) : (
          <span className="text-sm text-muted-foreground">No exam type assigned yet.</span>
        )}
      </div>

      {returned.length > 0 ? (
        <section
          aria-labelledby="returned-heading"
          className="rounded-lg border border-warning-border bg-warning-surface p-4 text-warning sm:p-5"
        >
          <h2 id="returned-heading" className="flex items-center gap-2 text-base font-semibold">
            <RotateCcw aria-hidden="true" className="size-4" />
            Returned for correction ({returned.length})
          </h2>
          <ul className="mt-3 grid gap-2 text-sm">
            {returned.map((attempt) => (
              <li key={attempt.id}>
                <span className="font-medium">
                  {attempt.subjectCode} · {attempt.subjectName}
                </span>
                <span className="text-warning/90">
                  {" "}
                  — {formatDateDisplay(attempt.examDate)}, attempt {attempt.attemptNo}
                </span>
                {attempt.reviewNote ? (
                  <span className="mt-1 block text-xs">Reason: {attempt.reviewNote}</span>
                ) : null}
                <Button className="mt-2" variant="outline" size="sm" asChild>
                  <Link href={`/my/results/${attempt.id}/correct`}>Correct returned result</Link>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-label="Progress summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Exam types</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{profile.examTypes.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Verified passes</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{verifiedPasses}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <CalendarClock aria-hidden="true" className="size-3.5" />
            Nearest deadline
          </p>
          <p className="mt-1 text-sm font-medium">
            {nearest?.deadline ? formatDateDisplay(nearest.deadline) : "Not started"}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{describeRemaining(nearestDays)}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Returned submissions</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums">{returned.length}</p>
        </div>
      </section>

      {profile.sections.length === 0 ? (
        <div className="rounded-lg border border-border bg-card">
          <EmptyState
            icon={FileSearch}
            title="No subjects assigned yet"
            description="Your exam type and subject list will appear here once the training office assigns them."
          />
        </div>
      ) : (
        profile.sections.map((section) => (
          <section
            key={section.code}
            aria-labelledby={`my-category-${section.code}`}
            className="grid gap-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id={`my-category-${section.code}`} className="text-lg font-semibold">
                  {section.code} — {section.name}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {section.assigned ? "Assigned exam type" : "Previous results only"}
                </p>
              </div>
              <Badge variant="outline">{WINDOW_STATUS_LABELS[section.progress.windowStatus]}</Badge>
            </div>

            <div className="grid gap-4 rounded-lg border border-border bg-card p-4 sm:p-5">
              <ProgressBar
                label="Verified passes"
                value={section.verifiedPasses}
                total={section.totalSubjects}
              />

              <dl className="grid gap-3 text-sm sm:grid-cols-4">
                <div>
                  <dt className="text-xs text-muted-foreground">First exam</dt>
                  <dd className="mt-1 font-medium">
                    {section.firstExamDate
                      ? formatDateDisplay(section.firstExamDate)
                      : "Not started"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Completion deadline</dt>
                  <dd className="mt-1 font-medium">
                    {section.deadline ? formatDateDisplay(section.deadline) : "Not applicable"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Time remaining</dt>
                  <dd className="mt-1 font-medium">
                    {section.deadline
                      ? describeRemaining(daysRemaining(section.deadline, today))
                      : "Not applicable"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Recorded attempts</dt>
                  <dd className="mt-1 font-medium tabular-nums">{section.attempts.length}</dd>
                </div>
              </dl>

              {section.attempts.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No attempts have been recorded for this exam type yet.
                </p>
              ) : (
                <TableShell caption={`${section.code} attempt history`}>
                  <thead className="bg-surface-subtle">
                    <tr className="border-b border-border text-left">
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        Exam date
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        Subject
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        Attempt
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        Result
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        Status
                      </th>
                      <th scope="col" className="px-3 py-2.5 font-medium">
                        Note
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {section.attempts.slice(0, MAX_ATTEMPTS_PER_CATEGORY).map((attempt) => (
                      <tr key={attempt.id} className="border-b border-border last:border-b-0">
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          {formatDateDisplay(attempt.examDate)}
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="font-medium">{attempt.subjectCode}</span>
                          <span className="block text-xs text-muted-foreground">
                            {attempt.subjectName}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 tabular-nums">{attempt.attemptNo}</td>
                        <td className="px-3 py-2.5">
                          <ResultBadge result={attempt.result} score={attempt.score} />
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge status={attempt.status} />
                        </td>
                        <td className="max-w-[260px] px-3 py-2.5 text-xs text-muted-foreground">
                          {attempt.reviewNote ?? "–"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </TableShell>
              )}
            </div>
          </section>
        ))
      )}

      <p className="text-xs text-muted-foreground">
        Only verified passes count towards progress. Result validity is assessed separately by the
        training office.
      </p>
    </div>
  );
}
