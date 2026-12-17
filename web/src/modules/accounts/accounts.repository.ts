import { and, asc, count, eq, ilike, or, type SQL } from "drizzle-orm";

import { students, users } from "@/db/schema";
import { db } from "@/lib/db";

import { ACCOUNT_PAGE_SIZE, type AccountListQuery } from "./accounts.schema";

export type AccountRow = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "staff" | "student";
  isActive: boolean;
  mustChangePassword: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  linkedStudentName: string | null;
  linkedStudentNumber: string | null;
};

export async function listAccounts(query: AccountListQuery): Promise<{
  rows: AccountRow[];
  total: number;
}> {
  const conditions: SQL[] = [];

  if (query.role !== "all") conditions.push(eq(users.role, query.role));
  if (query.status === "active") conditions.push(eq(users.isActive, true));
  if (query.status === "disabled") conditions.push(eq(users.isActive, false));

  const q = query.q?.trim() ?? "";
  if (q.length >= 2) {
    const pattern = `%${q}%`;
    const search = or(ilike(users.name, pattern), ilike(users.email, pattern));
    if (search) conditions.push(search);
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      mustChangePassword: users.mustChangePassword,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
      linkedStudentName: students.fullName,
      linkedStudentNumber: students.studentNumber,
    })
    .from(users)
    .leftJoin(students, eq(students.id, users.studentId))
    .where(where)
    .orderBy(asc(users.name), asc(users.email))
    .limit(ACCOUNT_PAGE_SIZE)
    .offset((query.page - 1) * ACCOUNT_PAGE_SIZE);

  const totals = await db.select({ value: count() }).from(users).where(where);

  return { rows, total: Number(totals[0]?.value ?? 0) };
}

export async function accountCounts() {
  const rows = await db.select({ role: users.role, isActive: users.isActive }).from(users);

  const active = rows.filter((row) => row.isActive).length;
  const administrators = rows.filter((row) => row.isActive && row.role === "admin").length;
  const disabled = rows.filter((row) => !row.isActive).length;

  return { active, administrators, disabled, total: rows.length };
}

export async function findAccountById(userId: string) {
  const rows = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  return rows[0] ?? null;
}

export async function countActiveAdmins(): Promise<number> {
  const rows = await db
    .select({ value: count() })
    .from(users)
    .where(and(eq(users.role, "admin"), eq(users.isActive, true)));

  return Number(rows[0]?.value ?? 0);
}
