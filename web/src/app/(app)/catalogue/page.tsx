import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { TableShell } from "@/components/app/table-shell";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { requireUser } from "@/modules/auth/guards";
import { listCategoriesWithSubjects } from "@/modules/attempts/attempts.repository";
import { getCatalogueVersion } from "@/modules/reporting/reporting.service";

export const metadata: Metadata = { title: "Exam catalogue" };
export const dynamic = "force-dynamic";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function CataloguePage({ searchParams }: { searchParams: SearchParams }) {
  const user = await requireUser("/catalogue");
  const params = await searchParams;
  const requested = typeof params.category === "string" ? params.category : "";
  const [categories, version] = await Promise.all([
    listCategoriesWithSubjects(),
    getCatalogueVersion(),
  ]);

  const selected =
    categories.find((category) => category.code === requested) ?? categories[0] ?? null;

  return (
    <div className="grid gap-5">
      <PageHeader
        title="Exam catalogue"
        description={`Approved CAAT knowledge-exam subjects. Source: ${version}.`}
        actions={
          user.role === "admin" ? (
            <Button variant="outline" asChild>
              <Link href="/settings/courses">Manage courses</Link>
            </Button>
          ) : undefined
        }
      />

      {categories.length === 0 ? (
        <div className="border-border bg-card rounded-lg border">
          <EmptyState
            icon={BookOpen}
            title="The catalogue has not been seeded"
            description="An administrator must run the reviewed catalogue seed migration."
          />
        </div>
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Exam categories"
            className="border-border flex gap-1 overflow-x-auto border-b"
          >
            {categories.map((category) => {
              const active = selected?.code === category.code;
              return (
                <Link
                  key={category.code}
                  href={`/catalogue?category=${encodeURIComponent(category.code)}`}
                  role="tab"
                  aria-selected={active}
                  className={cn(
                    "-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm font-medium",
                    active
                      ? "border-accent-line text-foreground"
                      : "text-muted-foreground hover:text-foreground border-transparent",
                  )}
                >
                  {category.code}
                  <span className="text-muted-foreground ml-1.5 text-xs">
                    ({category.subjects.length})
                  </span>
                </Link>
              );
            })}
          </div>

          {selected ? (
            <section aria-labelledby="category-heading" className="grid gap-3">
              <div>
                <h2 id="category-heading" className="text-lg font-semibold">
                  {selected.code} — {selected.name}
                </h2>
                <p className="text-muted-foreground text-sm">
                  {selected.subjects.length} active{" "}
                  {selected.subjects.length === 1 ? "subject" : "subjects"} in the current
                  catalogue.
                </p>
              </div>

              {selected.code === "MER" ? (
                <div className="border-border bg-surface-subtle rounded-lg border p-4 text-sm">
                  <p>
                    <span className="font-medium">Duration:</span> 60 minutes.
                  </p>
                  <p className="mt-1">
                    <span className="font-medium">Question count and pass requirement:</span> not
                    published. No automatic completion window applies to MER.
                  </p>
                </div>
              ) : null}

              {selected.subjects.length === 0 ? (
                <div className="border-border bg-card rounded-lg border">
                  <EmptyState
                    icon={BookOpen}
                    title="No active subjects in this category"
                    description="This is a catalogue configuration defect. Report it to an administrator."
                  />
                </div>
              ) : (
                <>
                  <div className="hidden sm:block">
                    <TableShell caption={`${selected.code} subjects`}>
                      <thead className="bg-surface-subtle">
                        <tr className="border-border border-b text-left">
                          <th scope="col" className="w-40 px-4 py-3 font-medium">Code</th>
                          <th scope="col" className="px-4 py-3 font-medium">Subject</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selected.subjects.map((subject) => (
                          <tr key={subject.id} className="border-border border-b last:border-b-0">
                            <td className="px-4 py-2.5 font-mono text-sm">{subject.code}</td>
                            <td className="px-4 py-2.5">{subject.name}</td>
                          </tr>
                        ))}
                      </tbody>
                    </TableShell>
                  </div>

                  <ul className="border-border divide-border divide-y rounded-lg border sm:hidden">
                    {selected.subjects.map((subject) => (
                      <li key={subject.id} className="px-4 py-3">
                        <p className="font-mono text-xs">{subject.code}</p>
                        <p className="mt-0.5 text-sm">{subject.name}</p>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          ) : null}
        </>
      )}

      <p className="text-muted-foreground text-xs">
        Catalogue changes require a reviewed seed migration. Catalogue version: {version}.
      </p>
    </div>
  );
}
