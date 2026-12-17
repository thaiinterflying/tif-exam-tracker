import { config } from "dotenv";

config({ path: ".env.local" });
config();

import postgres from "postgres";

const sql = postgres(process.env.DIRECT_URL!, { max: 1 });

const expectedIndexes = [
  "students_status_idx",
  "students_course_idx",
  "users_role_idx",
  "users_active_idx",
  "subjects_category_sort_idx",
  "student_exam_types_category_idx",
  "exam_attempts_student_category_date_idx",
  "exam_attempts_status_submitted_idx",
  "exam_attempts_exam_date_idx",
  "exam_attempts_subject_idx",
  "result_slips_attempt_idx",
  "attempt_revisions_attempt_created_idx",
  "audit_log_created_idx",
  "audit_log_actor_idx",
  "audit_log_entity_idx",
  "audit_log_action_idx",
  "notifications_recipient_read_idx",
  "notifications_student_created_idx",
  "notifications_attempt_idx",
  "notifications_delivery_idx",
  "rate_limit_events_bucket_time_idx",
];

const indexes = await sql<{ indexname: string }[]>`
  select indexname from pg_indexes where schemaname = 'public'
`;
const present = new Set(indexes.map((row) => row.indexname));
const missing = expectedIndexes.filter((name) => !present.has(name));
console.log(`indexes present: ${expectedIndexes.length - missing.length}/${expectedIndexes.length}`);
if (missing.length > 0) console.log("missing:", missing.join(", "));

const plans: [string, string][] = [
  [
    "attempts by student",
    `explain (analyze, buffers, format text)
     select * from exam_attempts
     where student_id = (select id from students limit 1)
       and category_code = 'CPL(A)'
     order by exam_date`,
  ],
  [
    "verification queue",
    `explain (analyze, buffers, format text)
     select * from exam_attempts
     where status = 'awaiting_verification'
     order by submitted_at
     limit 25`,
  ],
  [
    "audit newest",
    `explain (analyze, buffers, format text)
     select * from audit_log order by created_at desc limit 50`,
  ],
];

for (const [label, query] of plans) {
  const rows = await sql.unsafe<{ "QUERY PLAN": string }[]>(query);
  console.log(`\n[${label}]`);
  console.log(rows.map((row) => row["QUERY PLAN"]).join("\n"));
}

await sql.end({ timeout: 5 });
