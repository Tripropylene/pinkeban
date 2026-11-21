ALTER TABLE student_profiles ADD COLUMN needs_review INTEGER NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE student_profiles ADD COLUMN import_source TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE student_profiles ADD COLUMN import_row INTEGER;
--> statement-breakpoint
ALTER TABLE student_profiles ADD COLUMN target_languages TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
ALTER TABLE student_profiles ADD COLUMN remarks TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
CREATE TABLE master_information_import_rows (
  import_id TEXT NOT NULL,
  source_row INTEGER NOT NULL,
  payload TEXT NOT NULL,
  imported_at INTEGER NOT NULL,
  PRIMARY KEY (import_id, source_row)
);
--> statement-breakpoint
CREATE TABLE student_profile_links (
  visitor TEXT PRIMARY KEY NOT NULL,
  profile_visitor TEXT NOT NULL REFERENCES student_profiles(visitor)
);
--> statement-breakpoint
CREATE TABLE master_information_import_audit (
  import_id TEXT NOT NULL,
  visitor TEXT NOT NULL,
  source_row INTEGER NOT NULL,
  profile_visitor TEXT NOT NULL,
  applied_at INTEGER NOT NULL,
  PRIMARY KEY (import_id, visitor)
);
