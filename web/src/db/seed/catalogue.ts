import type postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

const courses = [
  "PPL",
  "CPL/IR integrated with ATPL knowledge",
  "CPL/IR integrated (CPL + IR Knowledge)",
  "CPL Modular",
  "IR Modular",
  "ME Modular",
] as const;

const categories = [
  {
    code: "ATPL(A)",
    name: "Airline Transport Pilot Licence (Aeroplane)",
    sortOrder: 1,
  },
  {
    code: "CPL(A)",
    name: "Commercial Pilot Licence (Aeroplane)",
    sortOrder: 2,
  },
  {
    code: "IR(A)",
    name: "Instrument Rating (Aeroplane)",
    sortOrder: 3,
  },
  {
    code: "PPL(A)",
    name: "Private Pilot Licence (Aeroplane)",
    sortOrder: 4,
  },
  {
    code: "MER",
    name: "Multi-engine rating",
    sortOrder: 5,
  },
] as const;

const sharedAtplCpl = [
  ["010", "Air Law"],
  ["021", "Airframe / Systems / Power Plant"],
  ["022", "Aircraft General Knowledge - Instrumentation"],
  ["031", "Mass and Balance"],
  ["032", "Performance (A)"],
  ["033", "Flight Planning and Monitoring"],
  ["040", "Human Performance"],
  ["050", "Meteorology"],
  ["061", "General Navigation"],
  ["062", "Radio Navigation"],
  ["071", "Operational Procedures"],
  ["081", "Principles of Flight (A)"],
  ["090", "Communications"],
] as const;

const subjectsByCategory: Record<string, readonly (readonly [string, string])[]> = {
  "ATPL(A)": sharedAtplCpl,
  "CPL(A)": sharedAtplCpl,
  "IR(A)": sharedAtplCpl.filter(([code]) =>
    ["010", "022", "033", "040", "050", "062", "090"].includes(code),
  ),
  "PPL(A)": [
    ["010", "Air Law"],
    ["020", "Aircraft General Knowledge (A)"],
    ["030", "Flight Planning and Performance (A)"],
    ["040", "Human Performance"],
    ["050", "Meteorology"],
    ["060", "Navigation (A)"],
    ["070", "Operational Procedures (A)"],
    ["081", "Principles of Flight (A)"],
    ["090", "Communications"],
  ],
  MER: [["MER", "Multi-engine rating"]],
};

const settings: Record<string, unknown> = {
  "catalogue.version": "ASPEQ R08, November 2024",
  "catalogue.effective_date": "2024-11-01",
  "feature.student_portal": false,
  "feature.student_submission": false,
  "feature.email_delivery": false,
};

export async function seedCatalogue(sql: Sql): Promise<void> {
  await sql.begin(async (tx) => {
    for (const [index, course] of courses.entries()) {
      await tx`
        insert into training_courses (code, name, is_active, sort_order)
        values (${course}, ${course}, true, ${index + 1})
        on conflict (code) do update
          set name = excluded.name,
              is_active = true,
              sort_order = excluded.sort_order,
              updated_at = now()
      `;
    }

    for (const category of categories) {
      await tx`
        insert into exam_categories (code, name, is_active, sort_order, source_reference)
        values (${category.code}, ${category.name}, true, ${category.sortOrder}, 'ASPEQ R08, November 2024')
        on conflict (code) do update
          set name = excluded.name,
              is_active = true,
              sort_order = excluded.sort_order,
              source_reference = excluded.source_reference,
              updated_at = now()
      `;
    }

    for (const [categoryCode, subjects] of Object.entries(subjectsByCategory)) {
      for (const [index, [code, name]] of subjects.entries()) {
        await tx`
          insert into subjects (category_code, code, name, sort_order, is_active)
          values (${categoryCode}, ${code}, ${name}, ${index + 1}, true)
          on conflict (category_code, code) do update
            set name = excluded.name,
                sort_order = excluded.sort_order,
                is_active = true,
                updated_at = now()
        `;
      }
    }

    for (const [key, value] of Object.entries(settings)) {
      await tx`
        insert into system_settings (key, value)
        values (${key}, ${JSON.stringify(value)}::jsonb)
        on conflict (key) do update
          set value = excluded.value,
              updated_at = now()
      `;
    }
  });
}
