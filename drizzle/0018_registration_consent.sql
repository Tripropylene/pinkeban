ALTER TABLE student_profiles ADD COLUMN family_name TEXT;
--> statement-breakpoint
ALTER TABLE student_profiles ADD COLUMN given_name TEXT;
--> statement-breakpoint
ALTER TABLE student_profiles ADD COLUMN whatsapp_country_code TEXT;
--> statement-breakpoint
ALTER TABLE student_profiles ADD COLUMN whatsapp_national_number TEXT;
--> statement-breakpoint
CREATE TABLE enrollment_consents (
  token TEXT PRIMARY KEY NOT NULL,
  visitor TEXT NOT NULL,
  purpose TEXT NOT NULL,
  group_id TEXT,
  version TEXT NOT NULL,
  issued_at INTEGER NOT NULL,
  confirmed_at INTEGER,
  used_at INTEGER
);
--> statement-breakpoint
CREATE INDEX enrollment_consents_visitor ON enrollment_consents(visitor, issued_at);
