"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { LookupCategory, LookupCourse } from "@/modules/students/students.repository";

type Filters = {
  q: string;
  course: string;
  examType: string;
  status: string;
  sort: string;
  dir: string;
};

export function StudentsToolbar({
  courses,
  categories,
  initial,
}: {
  courses: LookupCourse[];
  categories: LookupCategory[];
  initial: Filters;
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initial.q);
  const [isPending, startTransition] = useTransition();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  function navigate(next: Partial<Filters>): void {
    const merged = { ...initial, q: query, ...next };
    const params = new URLSearchParams();

    if (merged.q.trim().length >= 2) params.set("q", merged.q.trim());
    if (merged.course) params.set("course", merged.course);
    if (merged.examType) params.set("examType", merged.examType);
    if (merged.status && merged.status !== "active") params.set("status", merged.status);
    if (merged.sort && merged.sort !== "full_name") params.set("sort", merged.sort);
    if (merged.dir && merged.dir !== "asc") params.set("dir", merged.dir);

    startTransition(() => {
      router.replace(`/students${params.size > 0 ? `?${params.toString()}` : ""}`);
    });
  }

  useEffect(() => {
    if (!mounted) return;
    if (query === initial.q) return;

    const timeout = setTimeout(() => {
      navigate({ q: query });
    }, 300);

    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, mounted]);

  const hasFilters =
    initial.q.length > 0 ||
    initial.course.length > 0 ||
    initial.examType.length > 0 ||
    initial.status !== "active";

  return (
    <div className="border-border bg-card rounded-lg border p-4">
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_repeat(3,minmax(0,180px))_auto]">
        <div className="grid gap-1.5">
          <Label htmlFor="student-search">Search</Label>
          <div className="relative">
            <Search
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            />
            <Input
              id="student-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Name, student number, email or course"
              className="pl-9"
              autoComplete="off"
            />
          </div>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="course-filter">Course</Label>
          <select
            id="course-filter"
            value={initial.course}
            onChange={(event) => navigate({ course: event.target.value })}
            className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring h-10 w-full min-w-0 truncate rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
          >
            <option value="">All courses</option>
            {courses.map((course) => (
              <option key={course.code} value={course.code}>
                {course.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="exam-type-filter">Exam type</Label>
          <select
            id="exam-type-filter"
            value={initial.examType}
            onChange={(event) => navigate({ examType: event.target.value })}
            className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring h-10 w-full min-w-0 truncate rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
          >
            <option value="">All exam types</option>
            {categories.map((category) => (
              <option key={category.code} value={category.code}>
                {category.code} — {category.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-1.5">
          <Label htmlFor="status-filter">Status</Label>
          <select
            id="status-filter"
            value={initial.status}
            onChange={(event) => navigate({ status: event.target.value })}
            className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring h-10 w-full min-w-0 truncate rounded-md border px-3 text-sm focus-visible:ring-2 focus-visible:outline-none"
          >
            <option value="active">Active</option>
            <option value="archived">Archived</option>
            <option value="all">All statuses</option>
          </select>
        </div>

        <div className="flex items-end">
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setQuery("");
              startTransition(() => router.replace("/students"));
            }}
            disabled={!hasFilters && query.length === 0}
          >
            <X aria-hidden="true" />
            Clear
          </Button>
        </div>
      </div>

      <p aria-live="polite" className="text-muted-foreground mt-2 min-h-4 text-xs">
        {isPending ? "Updating results..." : ""}
      </p>
    </div>
  );
}
