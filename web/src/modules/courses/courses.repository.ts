import { asc, count, eq } from "drizzle-orm";

import { students, trainingCourses } from "@/db/schema";
import { db } from "@/lib/db";

export type CourseRow = {
  code: string;
  name: string;
  isActive: boolean;
  sortOrder: number;
  studentCount: number;
  updatedAt: Date;
};

export async function listCoursesWithUsage(): Promise<CourseRow[]> {
  const rows = await db
    .select({
      code: trainingCourses.code,
      name: trainingCourses.name,
      isActive: trainingCourses.isActive,
      sortOrder: trainingCourses.sortOrder,
      studentCount: count(students.id),
      updatedAt: trainingCourses.updatedAt,
    })
    .from(trainingCourses)
    .leftJoin(students, eq(students.courseCode, trainingCourses.code))
    .groupBy(
      trainingCourses.code,
      trainingCourses.name,
      trainingCourses.isActive,
      trainingCourses.sortOrder,
      trainingCourses.updatedAt,
    )
    .orderBy(asc(trainingCourses.sortOrder), asc(trainingCourses.name), asc(trainingCourses.code))
    .limit(500);

  return rows.map((row) => ({
    ...row,
    studentCount: Number(row.studentCount),
  }));
}
