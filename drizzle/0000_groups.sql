CREATE TABLE groups (
  id TEXT PRIMARY KEY NOT NULL,
  creator TEXT,
  kind TEXT NOT NULL CHECK (kind IN ('student','official')),
  language TEXT NOT NULL,
  level TEXT NOT NULL,
  schedule TEXT NOT NULL,
  capacity INTEGER NOT NULL CHECK (capacity IN (5,10)),
  created_at INTEGER NOT NULL,
  CHECK ((kind = 'official' AND creator IS NULL AND capacity = 10)
    OR (kind = 'student' AND creator IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE seats (
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  visitor TEXT NOT NULL,
  nickname TEXT NOT NULL,
  PRIMARY KEY (group_id, visitor)
);
