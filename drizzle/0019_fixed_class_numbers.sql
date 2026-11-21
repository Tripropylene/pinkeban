ALTER TABLE groups ADD COLUMN fixed_number INTEGER;
--> statement-breakpoint
CREATE UNIQUE INDEX groups_fixed_number ON groups(language, fixed_number) WHERE fixed_number IS NOT NULL;
