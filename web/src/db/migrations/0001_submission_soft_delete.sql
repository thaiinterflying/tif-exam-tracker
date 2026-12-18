ALTER TABLE "exam_attempts" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD COLUMN "deleted_by" uuid;--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD COLUMN "deletion_reason" text;--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_deleted_by_users_id_fk" FOREIGN KEY ("deleted_by") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "exam_attempts_active_identity_key" ON "exam_attempts" USING btree ("student_id","category_code","subject_id","attempt_no") WHERE "exam_attempts"."deleted_at" is null;--> statement-breakpoint
ALTER TABLE "exam_attempts" DROP CONSTRAINT "exam_attempts_identity_key";--> statement-breakpoint
CREATE INDEX "exam_attempts_deleted_at_idx" ON "exam_attempts" USING btree ("deleted_at") WHERE "exam_attempts"."deleted_at" is not null;--> statement-breakpoint
CREATE INDEX "exam_attempts_deleted_by_idx" ON "exam_attempts" USING btree ("deleted_by");--> statement-breakpoint
ALTER TABLE "exam_attempts" ADD CONSTRAINT "exam_attempts_deletion_metadata_check" CHECK ((
      ("exam_attempts"."deleted_at" is null and "exam_attempts"."deleted_by" is null and "exam_attempts"."deletion_reason" is null)
      or ("exam_attempts"."deleted_at" is not null and "exam_attempts"."deleted_by" is not null
        and "exam_attempts"."deletion_reason" is not null and length(btrim("exam_attempts"."deletion_reason")) between 1 and 1000)
    ));
